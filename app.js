import {firebaseConfig} from "./firebase-config.js";
import {TZ,clone,id,dateKey,shiftDay,weekStart,weekDays,formatDay,defaultProfile,defaultPlan,makeDay,result,hasActivity,streak,xp,levelFor,normalizeGoal,normalizeStep,goalMinimum,replanDay,summarizeRows} from "./model.js?v=6";
import {avatarChoices,defaultAvatarPrefs,validPrefs,validAvatar,drawAvatar,photoAvatar} from "./avatar.js?v=2";

const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt=n=>Math.round(n).toLocaleString("en-US");
const configured=!!(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.authDomain);
// Remove only the legacy Health Quest guest cache and nutrition API key.
try{localStorage.removeItem("healthquest-v1");localStorage.removeItem("hq_usda_key")}catch{}
let profile=defaultProfile(),days={},today=dateKey(),week=weekStart(today),auth=null,db=null,F=null,user=null,ready=false,room=null,scores=[],lastScores=[],roomAvatars={},unsub=[],roomUnsub=[],roomObserved="",cloudReady=false,authResolved=false;
let accountEpoch=0;
let toastTimer,reminderDismiss="",lastReminder="",activeDialog="";
const dialog=$("modal"),body=$("modalBody");
function toast(s){$("toast").textContent=s;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3600)}
let rewardTimer,recentReward=null;
function clearReward(){
 clearTimeout(rewardTimer);recentReward=null;
 $("gameFeedback").hidden=true;
 $("gameFeedbackTitle").textContent="";$("gameFeedbackDetail").textContent="";
}
function rewardFeedback(before,after,xpBefore,goalComplete=false,bonusClaim=false){
 if(!signedIn())return;
 const delta=after.total-before.total,oldLevel=levelFor(xpBefore),newLevel=levelFor(xpBefore+delta);
 const questComplete=!before.complete&&after.complete,levelUp=newLevel>oldLevel;
 if(!delta&&!goalComplete&&!questComplete&&!bonusClaim)return;
 const now=Date.now(),recent=recentReward&&now-recentReward.at<1250&&recentReward.delta>0&&delta>=0?recentReward:null;
 const accumulated=(recent?.delta||0)+delta;
 const level=Math.max(levelUp?newLevel:0,recent?.level||0);
 const quest=questComplete||!!recent?.quest,bonus=bonusClaim||!!recent?.bonus,goal=goalComplete||!!recent?.goal;
 recentReward={at:now,delta:accumulated,level,quest,bonus,goal};
 const title=level?"LEVEL UP • "+level:quest?"Daily quest complete!":bonus?"Bonus claimed!":goal?"Workout complete!":delta<0?"Progress adjusted":"XP earned";
 const amount=accumulated>0?"+"+fmt(accumulated)+" XP":accumulated<0?"−"+fmt(-accumulated)+" XP":"Progress saved";
 const detail=amount+(level&&quest?" · Daily quest complete":level&&bonus?" · Bonus claimed":"");
 const box=$("gameFeedback");
 $("gameFeedbackTitle").textContent=title;$("gameFeedbackDetail").textContent=detail;
 box.className="game-feedback"+(level||quest||bonus?" major":goal?" complete":delta<0?" adjust":"");
 box.hidden=false;
 clearTimeout(rewardTimer);rewardTimer=setTimeout(clearReward,level||quest||bonus?3600:2000);
}
// Render a small, capped workout progress meter without modifying stored progress.
function workoutMeter(g,amount){
 if(g.unit==="check")return "";
 const pc=Math.max(0,Math.min(100,Math.round(100*amount/g.target)));
 return '<span class="goal-mini-track" aria-hidden="true"><i style="width:'+pc+'%"></i></span>';
}
function error(e){console.warn(e);$("errorText").textContent=e?.message||String(e);$("errorBanner").hidden=false}
$("dismissError").onclick=()=>$("errorBanner").hidden=true;
function show(title,html,key=""){activeDialog=key;$("modalTitle").textContent=title;body.innerHTML=html;if(!dialog.open)dialog.showModal()}
function close(){dialog.close();activeDialog=""}
$("closeModal").onclick=close;dialog.addEventListener("close",()=>{if(!dialog.open)activeDialog=""});dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
const current=()=>days[today]||makeDay(profile);
function signedIn(){return !!(user?.emailVerified&&cloudReady&&ready)}
function writable(){if(!signedIn()){toast("Sign in with a verified account first.");account();return false}return true}
async function saveProfile(next){if(!writable())return false;const previous=profile,epoch=accountEpoch,uid=user.uid;profile=clone(next);render();try{await F.setDoc(F.doc(db,"users",uid),next);if(epoch!==accountEpoch)return false;if(next.room&&next.room===previous.room&&next.avatar!==previous.avatar)await publishAvatar(next.room);return epoch===accountEpoch}catch(e){if(epoch===accountEpoch){profile=previous;render();error(e)}return false}}
async function saveDay(next,{publish=true}={}){if(!writable())return false;const date=today,previous=days[date],epoch=accountEpoch,uid=user.uid;days[date]=clone(next);render();try{await F.setDoc(F.doc(db,"users",uid,"days",date),next);if(epoch!==accountEpoch)return false;if(publish)await publishScore(date,next);return epoch===accountEpoch}catch(e){if(epoch===accountEpoch){if(previous)days[date]=previous;else delete days[date];render();error(e)}return false}}
function avatarMarkup(image,name="?"){const src=validAvatar(image);return src?'<img alt="" src="'+esc(src)+'">':'<span>'+esc(String(name||"?").trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||"").join("")||"?")+'</span>'}
function updateClock(){const now=dateKey();if(now!==today){today=now;const w=weekStart(today);if(w!==week){week=w;subscribeRoom(true)}render()}checkReminder()}
// Display clear unit names; stored codes remain compatible with older accounts.
const unitNames={reps:"Repetitions",sets:"Sets",min:"Minutes",sec:"Seconds",check:"Check off"};
function unitText(unit,amount){const singular={reps:"rep",sets:"set",min:"minute",sec:"second",check:"activity"},plural={reps:"reps",sets:"sets",min:"minutes",sec:"seconds",check:"activities"};return (Number(amount)===1?singular:plural)[unit]||unit}
const defaultInterval=unit=>unit==="min"||unit==="sec"?5:1;
function workoutSummary(g,amount){
 if(g.unit==="check")return amount>=g.target?"Complete":"To do";
 const minimum=goalMinimum(g);
 const main=esc(amount)+" / "+esc(g.target)+" "+esc(unitText(g.unit,g.target));
 const checkpoint=minimum<g.target?' <span class="minimum-note '+(amount>=minimum?'met':'')+'"> · Minimum: '+esc(minimum)+(amount>=minimum?' ✓':'')+'</span>':'';
 const reps=g.unit==="sets"&&Number.isInteger(g.repsPerSet)&&g.repsPerSet>0?'<span class="set-note">'+esc(g.repsPerSet)+' reps per set · '+esc(fmt(amount*g.repsPerSet))+' / '+esc(fmt(g.target*g.repsPerSet))+' reps</span>':'';
 return main+checkpoint+reps;
}
function render(){const visible=signedIn();
 $("publicLanding").hidden=visible;$("memberHero").hidden=!visible;$("memberFooter").hidden=!visible;$("signInGate").hidden=visible;$("heroMain").hidden=!visible;$("dashboard").hidden=!visible;$("achievements").hidden=!visible;$("settingsBtn").hidden=!visible;$("remindBtn").hidden=!visible;$("accountBtn").hidden=!visible;$("syncBadge").hidden=!visible;$("memberNav").hidden=!visible;$("myAvatarBtn").hidden=!visible;$("partnerDaily").hidden=!visible||!room;
 $("syncBadge").textContent=visible?"Cloud account":!configured?"Setup needed":!authResolved?"Connecting…":user&&!user.emailVerified?"Verify email":user?"Loading account":"Sign-in required";
 $("accountBtn").textContent=user?(user.emailVerified?"Account":"Verify email"):"Sign in";
 $("heroTitle").textContent=visible?"Your daily quest":"Health Quest";
 $("gateNote").textContent=!configured?"Connect Firebase to enable secure accounts.":!authResolved?"Connecting securely…":user&&!user.emailVerified?"Verify your email, then sign in again to begin.":user?"Loading your personal dashboard…":"Sign in or create an account to begin your quest.";
 $("gateSignIn").textContent=user?(user.emailVerified?"Account options":"Verify email"):"Sign in / Create account";
 $("todayDate").textContent=formatDay(today,{weekday:"long",month:"long",day:"numeric"});
 if(!visible){clearReward();$("greeting").textContent="Small steps. Stronger together.";$("reminderBanner").hidden=true;
 for(const key of ["workoutList","workoutFoot","rankList","weekDots","myAvatarBtn","partnerAvatar","healthNumber","partnerNumber","myName","partnerName","healthCaption","partnerCaption","levelNumber","xpLabel","weeklyPoints","challengeName","streak","milestone","milestoneSub","bonusStatus","bonusLabel","xpNext","bonusHint"])$(key).textContent="";
 for(const key of ["healthFill","partnerFill","xpFill","weekFill","milestoneFill"])$(key).style.width="0%";
 $("healthTrack").setAttribute("aria-valuenow","0");return}
 const d=current(),r=result(d),allxp=xp(days),level=levelFor(allxp),s=streak(days,today),dayList=weekDays(today);const myWeek=dayList.reduce((a,k)=>a+result(days[k]).total,0);
 $("todayDate").textContent=formatDay(today,{weekday:"long",month:"long",day:"numeric"});
 $("greeting").textContent=(profile.name==="You"?"Small steps. Stronger together.":"Good to see you, "+profile.name+".");
 $("myName").textContent=profile.name;$("myAvatarBtn").innerHTML=avatarMarkup(profile.avatar,profile.name);$("healthNumber").innerHTML=fmt(r.base)+"<span>%</span>";
 $("bonusLabel").textContent="+"+r.bonus+" bonus";$("bonusLabel").hidden=!r.bonus;$("healthFill").style.width=r.base+"%";$("healthTrack").setAttribute("aria-valuenow",r.base);
 $("healthCaption").textContent=r.complete?(r.bonus?"Daily quest + bonus complete!":"Daily quest complete!"):(r.done+" of "+d.plan.length+" quests complete");
 $("memberHero").classList.toggle("quest-complete",r.complete);
 $("levelNumber").textContent=level;$("xpLabel").textContent=fmt(allxp)+" XP";$("xpFill").style.width=(allxp%100)+"%";$("xpNext").textContent=fmt(100-allxp%100)+" XP to level "+(level+1);
 $("workoutList").innerHTML=d.plan.map(g=>{const amount=d.progress[g.id]||0,done=amount>=g.target;return '<div class="workout-row '+(done?'done':'')+'"><button class="check" data-goal="'+esc(g.id)+'" data-action="check" aria-label="'+esc((done?"Uncheck ":"Complete ")+g.name)+'" aria-pressed="'+done+'">'+(done?"✓":"")+'</button><div class="workout-info"><strong title="'+esc(g.name)+'">'+esc(g.name)+'</strong><small>'+workoutSummary(g,amount)+workoutMeter(g,amount)+'</small></div>'+(g.unit==="check"?"":'<div class="stepper"><button data-goal="'+esc(g.id)+'" data-action="minus" aria-label="Remove '+esc(g.step)+' from '+esc(g.name)+'" '+(!amount?'disabled':'')+'>−</button><button type="button" class="interval-btn" data-goal="'+esc(g.id)+'" data-action="interval" aria-label="Change '+esc(g.name)+' interval, currently '+esc(g.step)+' '+esc(unitText(g.unit,g.step))+'" title="Change amount per tap">'+esc(g.step)+'<span aria-hidden="true" class="interval-caret">▾</span></button><button data-goal="'+esc(g.id)+'" data-action="plus" aria-label="Add '+esc(g.step)+' to '+esc(g.name)+'">+</button></div>')+'</div>'}).join("");
 $("workoutFoot").innerHTML='<span class="subtle">'+(d.rest?"Recovery day":profile.level+" plan")+'</span><button class="text-btn" id="restToggle" '+(d.started?"disabled":"")+'>'+ (d.rest?"Use regular plan":"Plan a rest day")+'</button>';
 $("restToggle").onclick=()=>{if(!d.started)saveDay({...makeDay(profile,!d.rest),foods:d.foods},{publish:true})};
 $("weeklyPoints").textContent=fmt(myWeek)+" / 700";$("weekFill").style.width=Math.min(100,myWeek/7)+"%";
 $("weekRange").textContent=formatDay(dayList[0])+" – "+formatDay(dayList[6])+" • ET";
 $("weekDots").innerHTML=dayList.map((day,i)=>'<div class="day-dot '+(result(days[day]).complete?"completed":result(days[day]).total?"partial":"")+(day===today?" today":"")+'"><i></i>'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]+'</div>').join("");
 $("challengeName").textContent=room?.challenge||"Consistency challenge";
 const rows=summarizeRows(scores.filter(x=>dayList.includes(x.date))),partnerRows=rows.filter(x=>x.uid!==user?.uid),p=partnerRows[0],pr=p?.days[today];
 $("partnerName").textContent=p?.name||"Your teammate";$("partnerAvatar").innerHTML=avatarMarkup(p?roomAvatars[p.uid]:"",p?.name||"?");$("partnerNumber").innerHTML=pr?fmt(pr.points)+"<span>/100</span>":"—";$("partnerFill").style.width=Math.min(100,pr?.points||0)+"%";$("partnerCaption").textContent=pr?(pr.points>100?"Daily quest + bonus complete":pr.points===100?"Daily quest complete":"Working on today's goals"):(room?"Waiting for today's check-in":"Invite someone to compete.");
 if(room){$("rankList").innerHTML=rows.length?rows.map((row,i)=>'<div class="rank '+(i===0?'lead':'')+'"><span>'+(i===0?"♛":i+1)+'</span><div class="rank-avatar">'+avatarMarkup(row.uid===user?.uid?profile.avatar:roomAvatars[row.uid],row.name)+'</div><span class="rank-name">'+esc(row.name)+(row.uid===user?.uid?" (you)":"")+'</span><strong>'+fmt(row.total)+' pts</strong></div>').join(""):'<p class="subtle">No scores yet. Your first update will appear here.</p>';$("competitionAction").textContent="Competition & results"}else{$("rankList").innerHTML='<div class="rank"><span>•</span><div class="rank-avatar">'+avatarMarkup(profile.avatar,profile.name)+'</div><span class="rank-name">'+esc(profile.name)+'</span><strong>'+fmt(myWeek)+' pts</strong></div><p class="subtle">Start a private room to compete together.</p>';$("competitionAction").textContent="Invite a competitor"}
 $("streak").textContent=s+" "+(s===1?"day":"days");
 const completed=Object.values(days).filter(x=>result(x).complete).length;const next=[1,3,7,14,30,60,100,200,365].find(n=>n>completed);
 $("milestone").textContent=next===1?"First quest":next?next+" completed days":"365-day champion";$("milestoneSub").textContent=next?(completed+" / "+next+" days complete"):"Milestone achieved";$("milestoneFill").style.width=(next?Math.round(100*completed/next):100)+"%";
 $("bonusStatus").textContent=r.bonus?"+20 XP claimed":r.complete?"+20 XP ready":"+20 XP";$("bonusHint").textContent=r.bonus?"Bonus completed":r.complete?"Tap to claim your reward":"After daily completion";$("bonusBtn").classList.toggle("reward-ready",r.complete&&!r.bonus);$("bonusBtn").classList.toggle("reward-earned",!!r.bonus);
 checkReminder();
}
$("workoutList").addEventListener("click",async e=>{
 const b=e.target.closest("button[data-goal]");if(!b||!writable())return;
 const d=clone(current()),g=d.plan.find(x=>x.id===b.dataset.goal);if(!g)return;
 if(b.dataset.action==="interval"){intervalEditor(g);return}
 let n=d.progress[g.id]||0;const previousAmount=n,before=result(d),xpBefore=xp(days);
 if(b.dataset.action==="check")n=n>=g.target?0:g.target;
 else if(b.dataset.action==="minus")n=Math.max(0,n-g.step);
 else if(b.dataset.action==="plus")n=Math.min(100000,n+g.step);
 else return;
 if(n===previousAmount)return;
 d.progress[g.id]=n;d.started=true;
 const after=result(d);if(!after.complete)d.bonus=false;
 const final=result(d);
 if(await saveDay(d))rewardFeedback(before,final,xpBefore,previousAmount<g.target&&n>=g.target);
});
// A single transaction saves the account plan and today's checklist together.
async function saveGoalPlans(plan,restPlan){
 if(!signedIn())throw new Error("Sign in with a verified account to save your goals.");
 const epoch=accountEpoch,uid=user.uid,date=dateKey();
 const profileRef=F.doc(db,"users",uid),dayRef=F.doc(db,"users",uid,"days",date);
 const saved=await F.runTransaction(db,async tx=>{
  const pSnap=await tx.get(profileRef),dSnap=await tx.get(dayRef);
  if(!pSnap.exists())throw new Error("Your account could not be loaded. Sign in again.");
  const latest={...defaultProfile(),...pSnap.data()};
  // Logging amounts live on the checklist. Keep a concurrent interval edit
  // when saving goals, unless the exercise's measurement unit has changed.
  const keepSteps=(goals,previous)=>goals.map(g=>{
   const old=previous.find(p=>p.id===g.id&&p.unit===g.unit);
   return old&&Number.isInteger(old.step)&&old.step>=1&&old.step<=10000?{...g,step:old.step}:g;
  });
  const nextPlan=keepSteps(plan,latest.plan),nextRest=keepSteps(restPlan,latest.restPlan);
  const next={...latest,plan:nextPlan,restPlan:nextRest};
  const day=replanDay(next,dSnap.exists()?dSnap.data():null);
  tx.update(profileRef,{plan:nextPlan,restPlan:nextRest});
  tx.set(dayRef,day);
  return {plan:nextPlan,restPlan:nextRest,day};
 });
 if(epoch!==accountEpoch||user?.uid!==uid)return false;
 profile={...profile,plan:saved.plan,restPlan:saved.restPlan};
 days[date]=saved.day;render();
 // Room syncing is separate from the private save.
 void publishScore(date,saved.day);
 return true;
}
// Edit the interval for one workout without touching any logged progress or score.
async function saveGoalInterval(goal,amount){
 if(!signedIn())throw new Error("Sign in with a verified account to save your interval.");
 const step=normalizeStep(amount),epoch=accountEpoch,uid=user.uid,date=dateKey();
 const profileRef=F.doc(db,"users",uid),dayRef=F.doc(db,"users",uid,"days",date);
 const same=g=>g.id===goal.id&&g.unit===goal.unit&&g.name.trim().toLowerCase()===goal.name.trim().toLowerCase();
 const saved=await F.runTransaction(db,async tx=>{
  const pSnap=await tx.get(profileRef),dSnap=await tx.get(dayRef);
  if(!pSnap.exists())throw new Error("Your account could not be loaded. Sign in again.");
  const latest={...defaultProfile(),...pSnap.data()};
  const day=dSnap.exists()?dSnap.data():makeDay(latest);
  if(!day.plan.some(same))throw new Error("This workout has changed. Close the editor and try again.");
  const key=day.rest?"restPlan":"plan",persisted=latest[key].some(same);
  const nextPlan=latest[key].map(g=>same(g)?{...g,step}:g);
  const nextDay={...day,plan:day.plan.map(g=>same(g)?{...g,step}:g)};
  if(persisted)tx.update(profileRef,{[key]:nextPlan});
  tx.set(dayRef,nextDay);
  return {key,nextPlan,nextDay,persisted};
 });
 if(epoch!==accountEpoch||user?.uid!==uid)return null;
 if(saved.persisted)profile={...profile,[saved.key]:saved.nextPlan};
 days[date]=saved.nextDay;render();
 return saved;
}
let savingInterval=false;
function intervalEditor(goal){
 if(!writable()||goal.unit==="check")return;
 if(savingInterval)return toast("Your interval is saving. Please wait.");
 const unit=unitText(goal.unit,2),options=[1,2,5,10,15,20,25,30,50,100];
 show("Amount per tap",'<form id="intervalForm" class="stack" novalidate><p class="form-title">'+esc(goal.name)+'</p><p class="form-note">Choose how many '+esc(unit)+' to add or subtract each time you tap + or −.</p><div class="interval-options" role="group" aria-label="Quick interval choices">'+options.map(n=>'<button type="button" class="interval-option '+(Number(goal.step)===n?'selected':'')+'" data-interval="'+n+'" aria-pressed="'+(Number(goal.step)===n)+'">'+n+'</button>').join("")+'</div><label>Custom amount ('+esc(unit)+')<input id="intervalAmount" type="number" min="1" max="10000" step="1" inputmode="numeric" value="'+esc(goal.step)+'"></label><p class="inline-message" id="intervalMessage" role="status" aria-live="polite" hidden></p><button id="saveInterval" class="button primary" type="submit">Save amount</button></form>',"interval");
 const form=$("intervalForm"),input=$("intervalAmount"),button=$("saveInterval"),message=$("intervalMessage"),choices=form.querySelectorAll("[data-interval]");
 const update=()=>{choices.forEach(el=>{const selected=Number(input.value)===Number(el.dataset.interval);el.classList.toggle("selected",selected);el.setAttribute("aria-pressed",String(selected))});message.hidden=true};
 choices.forEach(el=>el.onclick=()=>{input.value=el.dataset.interval;update()});
 input.oninput=update;
 form.onsubmit=async e=>{
  e.preventDefault();if(savingInterval)return;
  try{
   const amount=normalizeStep(input.value);
   savingInterval=true;form.querySelectorAll("button,input").forEach(el=>el.disabled=true);
   button.textContent="Saving…";message.textContent="Saving to your account…";message.hidden=false;
   const saved=await saveGoalInterval(goal,amount);
   if(saved){
    if(form.isConnected&&activeDialog==="interval")close();
    toast(saved.persisted?"Interval saved: + / − "+amount+" "+unit+".":"Interval saved for today. Edit your regular plan to apply it to future days.");
   }
  }catch(err){
   console.warn(err);
   if(form.isConnected){message.textContent=err?.code?"Could not save your interval. Check your connection and try again.":err.message||"Could not save your interval.";message.hidden=false}
  }finally{
   savingInterval=false;
   if(form.isConnected){form.querySelectorAll("button,input").forEach(el=>el.disabled=false);button.textContent="Save amount"}
  }
 };
}
let savingGoals=false;
function goalEditor(){
 if(!writable())return;
 if(savingGoals)return toast("Your goals are saving. Please wait.");
 const prepare=goals=>clone(goals).map(g=>({...g,minimum:goalMinimum(g)===g.target?"":g.minimum,repsPerSet:g.repsPerSet??""}));
 let draft=prepare(profile.plan),rest=prepare(profile.restPlan),activePlan=current().rest?"rest":"plan";
 const listFor=type=>type==="plan"?draft:rest;
 const readDraft=()=>body.querySelectorAll("[data-field]").forEach(el=>{
  const goal=listFor(el.dataset.set)[Number(el.dataset.index)];
  if(goal)goal[el.dataset.field]=el.value;
 });
 function draw(initialMessage=""){
  const goals=listFor(activePlan);
  const rows=goals.map((g,i)=>{
   const attrs=' data-set="'+activePlan+'" data-index="'+i+'" data-field="';
   const number=(field,label,placeholder="",extra="")=>'<label class="goal-number-field"><span data-goal-label="'+field+'">'+label+'</span><input type="number" min="1" max="10000" step="1" inputmode="numeric"'+attrs+field+'" value="'+esc(g[field]??"")+'" placeholder="'+esc(placeholder)+'" '+extra+'></label>';
   return '<div class="editor-row compact-goal"><div class="goal-editor-top"><label>Exercise name<input maxlength="70" required'+attrs+'name" value="'+esc(g.name)+'" placeholder="e.g. Push-ups"></label><button type="button" class="icon-btn delete-goal" data-index="'+i+'" aria-label="Remove '+esc(g.name||"exercise")+'">×</button></div><div class="goal-fields"><label class="goal-unit-field">Track by<select'+attrs+'unit">'+Object.entries(unitNames).map(([key,label])=>'<option value="'+key+'" '+(g.unit===key?'selected':'')+'>'+label+'</option>').join("")+'</select></label>'+number("repsPerSet","Reps per set","e.g. 5")+number("target","Daily target","",'required')+number("minimum","Minimum (optional)","Same as target")+'</div><p class="goal-set-total form-note" aria-live="polite" hidden></p></div>';
  }).join("");
  show("Edit workouts",'<form id="goalForm" class="stack compact-goal-form" novalidate><div class="goal-plan-switch" role="group" aria-label="Workout plan"><button type="button" data-plan="plan" aria-pressed="'+(activePlan==="plan")+'" class="'+(activePlan==="plan"?"selected":"")+'">Regular</button><button type="button" data-plan="rest" aria-pressed="'+(activePlan==="rest")+'" class="'+(activePlan==="rest"?"selected":"")+'">Recovery day</button></div><p class="form-note goal-intro">Set your daily goals here. Change + / − amounts directly on your checklist.</p><div class="goal-rows">'+(rows||'<p class="form-note">Add a workout to this plan.</p>')+'</div><button type="button" class="button outline add-workout" id="newGoal">+ Add '+(activePlan==="rest"?"recovery activity":"workout")+'</button><div class="goal-save-bar"><p class="inline-message" id="goalSaveMessage" role="status" aria-live="polite" '+(initialMessage?"":"hidden")+'>'+esc(initialMessage)+'</p><button id="saveGoals" type="submit" class="button primary">Save workouts</button><p class="goal-save-note">Applies today and going forward.</p></div></form>',"goals");
  const form=$("goalForm"),save=$("saveGoals"),message=$("goalSaveMessage");
  const showMessage=s=>{message.textContent=s;message.hidden=false};
  const updateRow=(el)=>{
   const row=el.closest(".compact-goal"),unit=el.value,check=unit==="check",sets=unit==="sets";
   for(const field of ["target","minimum","repsPerSet"]){
    const input=row.querySelector('[data-field="'+field+'"]'),visible=field==="repsPerSet"?sets:!check;
    input.disabled=!visible;input.closest("label").hidden=!visible;
   }
   const measure=unitText(unit,2);
   row.querySelector('[data-goal-label="target"]').textContent="Daily target ("+measure+")";
   row.querySelector('[data-goal-label="minimum"]').textContent="Minimum (optional)";
   row.classList.toggle("with-sets",sets);
   const reps=Number(row.querySelector('[data-field="repsPerSet"]').value),target=Number(row.querySelector('[data-field="target"]').value),total=row.querySelector(".goal-set-total");
   total.hidden=!(sets&&Number.isInteger(reps)&&reps>0&&Number.isInteger(target)&&target>0);
   total.textContent=total.hidden?"":fmt(target)+" × "+fmt(reps)+" = "+fmt(target*reps)+" reps per day";
  };
  body.querySelectorAll('select[data-field="unit"]').forEach(el=>{
   updateRow(el);
   el.onchange=()=>{
    const goal=listFor(el.dataset.set)[Number(el.dataset.index)],prior=goal.unit;
    readDraft();
    if(prior!==goal.unit)goal.step=defaultInterval(goal.unit);
    updateRow(el);
   };
  });
  body.querySelectorAll('[data-field="target"],[data-field="repsPerSet"]').forEach(input=>input.oninput=()=>updateRow(input.closest(".compact-goal").querySelector('select[data-field="unit"]')));
  body.querySelectorAll("[data-plan]").forEach(el=>el.onclick=()=>{
   if(activePlan===el.dataset.plan)return;
   readDraft();activePlan=el.dataset.plan;draw();dialog.scrollTop=0;
  });
  body.querySelectorAll(".delete-goal").forEach(el=>el.onclick=()=>{readDraft();listFor(activePlan).splice(Number(el.dataset.index),1);draw()});
  $("newGoal").onclick=()=>{
   readDraft();
   const list=listFor(activePlan),limit=activePlan==="rest"?6:12;
   if(list.length>=limit)return toast("Up to "+limit+" workouts in this plan.");
   list.push({id:id(),name:"",target:1,minimum:"",unit:activePlan==="rest"?"check":"reps",step:1,repsPerSet:""});
   draw();
   const added=body.querySelectorAll('[data-field="name"]');
   if(added.length){added[added.length-1].focus();added[added.length-1].scrollIntoView({block:"center",behavior:"smooth"})}
  };
  form.onsubmit=async e=>{
   e.preventDefault();if(savingGoals)return;
   let validating="plan";
   try{
    readDraft();
    const clean=type=>{
     validating=type;
     const list=listFor(type);
     if(!list.length)throw new Error("Keep at least one "+(type==="rest"?"recovery activity.":"regular workout."));
     return list.map(g=>normalizeGoal(g.name,g.target,g.unit,g.step??defaultInterval(g.unit),g.id,g.minimum,g.repsPerSet));
    };
    const plan=clean("plan"),restPlan=clean("rest");
    validating=null;savingGoals=true;
    form.querySelectorAll("button,input,select").forEach(el=>el.disabled=true);
    save.textContent="Saving…";showMessage("Saving to your account…");
    if(await saveGoalPlans(plan,restPlan)){
     if(form.isConnected&&activeDialog==="goals")close();
     toast("Workouts saved.");
    }
   }catch(err){
    console.warn(err);
    const msg=err?.code?"Could not save to Firebase. Check your connection and try again.":err.message||"Could not save workouts.";
    if(form.isConnected){
     if(validating&&validating!==activePlan){activePlan=validating;draw(msg);return}
     showMessage(msg);
    }
   }finally{
    savingGoals=false;
    if(form.isConnected){form.querySelectorAll("button,input,select").forEach(el=>el.disabled=false);body.querySelectorAll('select[data-field="unit"]').forEach(updateRow);save.textContent="Save workouts"}
   }
  };
 }
 draw();
}
$("editGoals").onclick=goalEditor;
function settings(){if(!writable())return;show("Your settings",'<form id="settingsForm" class="stack"><label>Display name<input id="displayName" required maxlength="40" value="'+esc(profile.name)+'"></label><label>Fitness level<select id="fitnessLevel">'+["Returning","Beginner","Intermediate","Advanced","Custom"].map(x=>'<option '+(profile.level===x?'selected':'')+'>'+x+'</option>').join("")+'</select></label><p class="form-note">Level is descriptive. Customize your own goals rather than forcing a fixed number of repetitions.</p><label>Optional daily bonus activity<input id="bonusActivity" maxlength="80" required value="'+esc(profile.bonus)+'"></label><p class="form-note">Choose recovery, mobility or another comfortable planned activity. Extra reps beyond a goal never increase points.</p><button id="editPlanSettings" type="button" class="button outline">Edit regular and recovery plans</button><button id="editAvatarSettings" type="button" class="button outline">Customize avatar</button><button type="submit" class="button primary">Save settings</button></form>',"settings");
 $("editPlanSettings").onclick=goalEditor;$("editAvatarSettings").onclick=avatarEditor;$("settingsForm").onsubmit=async e=>{e.preventDefault();const d=current(),next={...profile,name:$("displayName").value.trim(),level:$("fitnessLevel").value,bonus:$("bonusActivity").value.trim()};if(!next.name||!next.bonus)return toast("Enter a name and bonus activity.");if(await saveProfile(next)){if(!d.started){const nd={...clone(d),bonusLabel:next.bonus};await saveDay(nd,{publish:false})}if(room)await publishScore(today,current());close();toast("Settings saved.")}}}
function avatarEditor(){if(!writable())return;let prefs=validPrefs(profile.avatarPrefs),image=validAvatar(profile.avatar);
 show("Create your avatar",'<div class="avatar-builder"><div class="avatar-frame avatar-preview" id="avatarPreview">'+avatarMarkup(image,profile.name)+'</div><div><p class="form-title">Your look, your style</p><p class="form-note">Create a portrait or use a photo. Your avatar is saved to your account and visible in your private competition.</p></div></div><div class="form-grid">'+Object.entries(avatarChoices).map(([key,options])=>'<label>'+esc(({skin:"Skin tone",hair:"Hairstyle",hairColor:"Hair color",top:"Shirt",backdrop:"Background",facialHair:"Facial hair",accessory:"Accessory"})[key])+'<select data-avatar="'+key+'">'+options.map(([label,value])=>'<option value="'+esc(value)+'" '+(prefs[key]===value?"selected":"")+'>'+esc(label)+'</option>').join("")+'</select></label>').join("")+'</div><button id="buildAvatar" type="button" class="button outline">Create portrait from choices</button><label>Or upload your own photo<input id="avatarUpload" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label><p class="form-note">Photos are cropped to a small square. No original full-size image is uploaded.</p><button id="useInitials" type="button" class="text-btn">Use initials instead</button><button id="saveAvatar" class="button primary">Save avatar</button>',"avatar");
 const preview=()=>{$("avatarPreview").innerHTML=avatarMarkup(image,profile.name)};
 const create=()=>{try{image=drawAvatar(prefs);preview()}catch(e){toast(e.message)}};
 body.querySelectorAll("[data-avatar]").forEach(el=>el.onchange=()=>{prefs[el.dataset.avatar]=el.value;create()});
 $("buildAvatar").onclick=create;$("useInitials").onclick=()=>{image="";preview()};
 $("avatarUpload").onchange=async e=>{const input=e.target,epoch=accountEpoch;try{const next=await photoAvatar(input.files[0]);if(activeDialog==="avatar"&&input.isConnected&&epoch===accountEpoch){image=next;preview()}}catch(e){toast(e.message)}};
 $("saveAvatar").onclick=async()=>{if(await saveProfile({...profile,avatar:image,avatarPrefs:prefs})){close();toast("Avatar saved.")}};if(!image)create();
}
$("progressNav").onclick=()=>{$("streakBtn").click()};$("myAvatarBtn").onclick=avatarEditor;$("avatarEditText").onclick=avatarEditor;
$("settingsBtn").onclick=settings;
$("bonusBtn").onclick=()=>{if(!writable())return;const d=current(),r=result(d);show("Daily bonus",'<p class="form-title">+20 points • '+esc(d.bonusLabel||profile.bonus)+'</p><p class="form-note">After completing your regular or recovery-day plan, you may record one additional comfortable planned activity. Never push through pain or exercise just to earn a bonus. Extra volume does not earn more points.</p><button id="claimBonus" class="button '+(d.bonus?'outline':'primary')+'" '+(!r.complete?'disabled':'')+'>'+(d.bonus?'Undo bonus':r.complete?'Mark bonus complete':'Complete daily plan first')+'</button>',"bonus");$("claimBonus").onclick=async()=>{const nd=clone(current()),before=result(nd),xpBefore=xp(days);if(!before.complete)return;nd.bonus=!nd.bonus;if(await saveDay(nd)){close();rewardFeedback(before,result(nd),xpBefore,false,nd.bonus)}}}
$("streakBtn").onclick=()=>{if(!writable())return;const ds=Object.keys(days).sort().reverse().slice(0,14);show("Your consistency",'<p class="form-title">'+streak(days,today)+'-day current streak</p><p class="form-note">A day counts when your personalized plan is complete, including a planned recovery day. Missing a day ends the streak; your earned XP remains.</p>'+ (ds.length?'<table class="detail-table">'+ds.map(k=>'<tr><td>'+formatDay(k,{month:"short",day:"numeric",weekday:"short"})+'</td><td>'+result(days[k]).total+' points'+(result(days[k]).complete?' ✓':'')+'</td></tr>').join("")+'</table>':'<p class="subtle">Your daily history will appear here.</p>'),"streak")}
$("milestoneBtn").onclick=()=>{if(!writable())return;const n=Object.values(days).filter(d=>result(d).complete).length;show("Milestones",'<p class="form-title">'+n+' completed '+(n===1?'day':'days')+' • Level '+levelFor(xp(days))+'</p><div class="badge-row">'+[1,3,7,14,30,60,100,200,365].map(k=>'<span class="chip">'+(n>=k?'✓ ':'○ ')+k+' '+(k===1?'day':'days')+'</span>').join("")+'</div><p class="form-note">Earn 100 XP for a complete daily plan. An optional bonus adds 20 XP. Every 100 XP raises your level by one.</p>',"milestone")}
$("howBtn").onclick=()=>show("How points work",'<ul class="list-simple"><li>Each person chooses their own achievable goals. Every goal is weighted equally; completing all earns 100 daily points.</li><li>Partial progress earns proportional points. Unchecking removes those points. Missed goals earn zero; no debt or punishments.</li><li>One optional planned activity adds up to 20 points after all daily goals are complete. Extra reps do not score.</li><li>Goal edits update today and future days; previous days are unchanged. Minimums are optional checkpoints; the daily target determines points. Planned recovery days compete on equal terms.</li><li>Weekly winner: highest total from Monday through Sunday, Eastern Time. Ties are shared wins. Maximum 840 points/week.</li><li>Scores are self-reported. The bar shows habit progress, not physical health.</li></ul>',"how");
function checkReminder(){const now=new Date(),time=now.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:TZ}),due=signedIn()&&profile.reminderOn&&time>=profile.reminder&&!result(current()).complete&&reminderDismiss!==today;$("reminderBanner").hidden=!due;if(due&&lastReminder!==today){lastReminder=today;if(globalThis.Notification?.permission==="granted"){try{new Notification("Health Quest",{body:"Time for your daily quest. Choose a comfortable activity."})}catch{}}}}
$("dismissReminder").onclick=()=>{reminderDismiss=today;checkReminder()};
function reminders(){if(!writable())return;show("Daily reminders",'<form id="reminderForm" class="stack"><label><input type="checkbox" id="remOn" '+(profile.reminderOn?"checked":"")+' style="vertical-align:middle"> Daily in-app reminder</label><label>Reminder time (Eastern Time)<input type="time" id="remTime" required value="'+esc(profile.reminder)+'"></label><p class="form-note">In-app/browser reminders require this page to be open. Import a recurring calendar event for reminders when the website is closed.</p><button type="button" class="button outline" id="notifyPermit">Enable browser notifications</button><button type="button" id="calendarDownload" class="button outline">Download calendar reminder (.ics)</button><button class="button primary" type="submit">Save reminder</button></form>',"reminder");
 $("notifyPermit").onclick=async()=>{if(!globalThis.Notification)return toast("Browser notifications are not supported here. Use the calendar.");try{toast("Notifications: "+await Notification.requestPermission())}catch{toast("Use a calendar reminder on this device.")}};
 $("calendarDownload").onclick=()=>{const time=$("remTime").value||"18:00",day=today.replaceAll("-",""),stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");const data=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Health Quest//Daily Reminder//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:"+id()+"@healthquest","DTSTAMP:"+stamp,"DTSTART;TZID=America/New_York:"+day+"T"+time.replace(":","")+"00","DURATION:PT10M","RRULE:FREQ=DAILY","SUMMARY:Health Quest daily check-in","BEGIN:VALARM","TRIGGER:-PT0M","ACTION:DISPLAY","DESCRIPTION:Health Quest daily check-in","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");const url=URL.createObjectURL(new Blob([data],{type:"text/calendar"}));const a=document.createElement("a");a.href=url;a.download="HealthQuest-Reminder.ics";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)};
 $("reminderForm").onsubmit=async e=>{e.preventDefault();if(await saveProfile({...profile,reminderOn:$("remOn").checked,reminder:$("remTime").value})){reminderDismiss="";close();toast("Reminder saved.")}}}
$("remindBtn").onclick=reminders;
function clearSubs(){unsub.forEach(f=>f());unsub=[];clearRoomSubs()}
function clearRoomSubs(){roomUnsub.forEach(f=>f());roomUnsub=[];roomObserved="";room=null;scores=[];lastScores=[];roomAvatars={}}
async function setupFirebase(){if(!configured){authResolved=true;render();return}try{
 const version="11.10.0",base="https://www.gstatic.com/firebasejs/"+version+"/";
 const [a,au,fs]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);F={...a,...au,...fs};const app=F.initializeApp(firebaseConfig);auth=F.getAuth(app);db=F.initializeFirestore(app,{localCache:F.memoryLocalCache()});
 F.onAuthStateChanged(auth,async u=>{user=u;authResolved=true;await attachUser(u);if(!u&&new URLSearchParams(location.search).has("signin")){const status=new URLSearchParams(location.search).get("signin");history.replaceState(null,"",location.pathname+location.hash);account(status==="verified"?"Email verified! Please sign in.":status==="reset"?"Password updated. Sign in with your new password.":"Sign in to your account.")}});
 }catch(e){error("Firebase connection could not start. Check your web app configuration and network. Sign-in is required.");console.warn(e)}}
async function attachUser(u){const epoch=++accountEpoch;clearSubs();cloudReady=false;ready=false;
 if(!u?.emailVerified){profile=defaultProfile();days={};reminderDismiss="";lastReminder="";if(!u&&dialog.open&&(activeDialog!=="account"||$("signOut"))){close();body.innerHTML=""}render();return}
 profile=defaultProfile();days={};render();
 const pRef=F.doc(db,"users",u.uid);
 try{const snap=await F.getDoc(pRef);if(epoch!==accountEpoch)return;
 if(!snap.exists()){const p={...defaultProfile(),name:(u.displayName||u.email?.split("@")[0]||"You").slice(0,40)};await F.setDoc(pRef,p);if(epoch!==accountEpoch)return;profile=p}else profile={...defaultProfile(),...snap.data()};
 const dRef=F.collection(db,"users",u.uid,"days");const ds=await F.getDocs(dRef);if(epoch!==accountEpoch)return;
 days=Object.fromEntries(ds.docs.map(x=>[x.id,x.data()]));cloudReady=true;ready=true;render();subscribeRoom();
 unsub.push(F.onSnapshot(pRef,s=>{if(epoch!==accountEpoch||!s.exists())return;const before=profile.room;profile={...defaultProfile(),...s.data()};render();if(before!==profile.room)subscribeRoom()},error));
 unsub.push(F.onSnapshot(dRef,s=>{if(epoch!==accountEpoch)return;days=Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));render()},error));
 }catch(e){if(epoch!==accountEpoch)return;profile=defaultProfile();days={};error("Account data could not load. Verify Firebase rules and network. Sign out and sign in again.");console.warn(e);ready=false;render()}}
const actionSettings=()=>({url:new URL("./?signin=return",location.href).href,handleCodeInApp:false});
async function requestVerification(u){await F.sendEmailVerification(u,actionSettings())}
function account(message="",prefill=""){if(typeof message!=="string")message="";
 if(!configured){show("Firebase setup required",'<p class="form-note">Add your Firebase web configuration to <code>firebase-config.js</code> and publish the included Firestore rules. Health Quest requires a verified account; there is no guest storage.</p>',"account");return}
 if(!auth){show("Firebase is connecting",'<p class="form-note">Check your internet connection and Firebase web configuration, then reload.</p>',"account");return}
 if(user){show(user.emailVerified?"Your account":"Verify your email",'<p class="form-title">'+esc(user.email)+'</p><p class="form-note">'+(user.emailVerified?"Your workouts, avatar and preferences are saved to your account. Your display name, avatar and scores are shared in your private competition.":"Open your verification email. Once verified, return to the sign-in screen and sign in.")+'</p>'+(!user.emailVerified?'<button class="button primary" id="refreshVerify">Back to sign in</button><button class="button outline" id="resendVerify">Resend verification email</button>':'')+'<button class="button outline" id="signOut">Sign out</button>',"account");
 if(!user.emailVerified){$("refreshVerify").onclick=async()=>{const email=user.email;await logoutToSignIn("Sign in after verifying your email.",email)};$("resendVerify").onclick=async()=>{try{await requestVerification(user);toast("Verification email sent.")}catch(e){toast(e.message)}}}
 $("signOut").onclick=async()=>{try{await logoutToSignIn("Signed out.")}catch(e){error(e)}};return}
 show("Sign in or create account",'<form id="authForm" class="stack"><label>Email<input id="email" type="email" required autocomplete="email" value="'+esc(prefill)+'"></label><label>Password<input id="password" type="password" minlength="6" required autocomplete="current-password"></label><button type="submit" class="button primary">Sign in</button><button type="button" class="button outline" id="createAccount">Create account</button><button type="button" class="text-btn" id="resetPassword">Forgot password?</button><p class="form-note">Create a separate account and verify your email to save your progress.</p><p class="inline-message" id="authMessage">'+esc(message)+'</p></form>',"account");
 const email=()=>$("email").value.trim().toLowerCase(),pass=()=>$("password").value;
 function setAuthMsg(e){if($("authMessage"))$("authMessage").textContent=e?.message||String(e)}
 function disableAuth(v){if($("authForm"))$("authForm").querySelectorAll("button").forEach(b=>b.disabled=v)}
 $("authForm").onsubmit=async e=>{e.preventDefault();const address=email();disableAuth(true);try{const c=await F.signInWithEmailAndPassword(auth,address,pass());if(!c.user.emailVerified){user=c.user;account();return}close();toast("Signed in.")}catch(e){setAuthMsg(e)}finally{disableAuth(false)}};
 $("createAccount").onclick=async()=>{if(!$("authForm").reportValidity())return;const address=email();disableAuth(true);try{const c=await F.createUserWithEmailAndPassword(auth,address,pass());let message;try{await requestVerification(c.user);message="Account created. Check your email, verify it, then sign in."}catch(e){message="Account created, but verification email could not be sent. Sign in, then use Resend verification email."}await logoutToSignIn(message,address)}catch(e){setAuthMsg(e)}finally{disableAuth(false)}};
 $("resetPassword").onclick=async()=>{if(!$("email").reportValidity())return;try{await F.sendPasswordResetEmail(auth,email(),actionSettings());setAuthMsg("If an account exists, a reset email has been requested.")}catch(e){setAuthMsg(e)}}
}
async function logoutToSignIn(message,prefill=""){await F.signOut(auth);user=null;await attachUser(null);account(message,prefill)}
$("accountBtn").onclick=()=>account();$("gateSignIn").onclick=()=>account();

const normalizeEmails=s=>[...new Set(s.split(/[\n,; ]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))];
function validateEmails(a){if(a.length>20)throw new Error("A room supports 20 people total, including the owner.");if(a.some(x=>!/^\S+@\S+\.\S+$/.test(x)))throw new Error("Check the invite email addresses.")}
function makeRoomCode(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase()}
function requireCloud(){if(!cloudReady||!ready||!user?.emailVerified){account();return false}return true}
function scorePath(roomId,date,uid){return F.doc(db,"rooms",roomId,"weeks",weekStart(date),"scores",uid+"_"+date)}
async function publishScore(date,day,roomId=profile.room){if(!roomId||!user?.emailVerified||!cloudReady)return;const r=result(day);try{await F.setDoc(scorePath(roomId,date,user.uid),{uid:user.uid,date,name:profile.name.slice(0,40),points:r.total,complete:r.complete,bonus:r.bonus})}catch(e){error("Your private progress is saved, but competition sync failed. Check your room access and use 'Sync my score' in competition settings.");console.warn(e)}}
async function publishAvatar(roomId=profile.room){if(!roomId||!signedIn())return;try{await F.setDoc(F.doc(db,"rooms",roomId,"avatars",user.uid),{image:validAvatar(profile.avatar)})}catch(e){error("Avatar saved to your private account; competition avatar sync requires the updated Firestore rules.");console.warn(e)}}
async function syncWeek(roomId=profile.room){if(!roomId||!signedIn())return;const epoch=accountEpoch;await publishAvatar(roomId);if(epoch!==accountEpoch||roomId!==profile.room)return;const dates=weekDays(today).filter(d=>d<=today&&(days[d]||d===today));await Promise.all(dates.map(d=>publishScore(d,days[d]||current(),roomId)))}
function subscribeRoom(force=false){if(!cloudReady||!user?.emailVerified||!profile.room){clearRoomSubs();render();return}const roomId=profile.room,watchKey=roomId+":"+week;if(!force&&roomObserved===watchKey)return;clearRoomSubs();roomObserved=watchKey;
 const ref=F.doc(db,"rooms",roomId);const scoreRef=w=>F.collection(db,"rooms",roomId,"weeks",w,"scores");
 roomUnsub.push(F.onSnapshot(ref,s=>{if(roomObserved!==watchKey)return;if(!s.exists()){room=null;render();return}const first=!room;room=s.data();render();if(first)syncWeek(roomId)},e=>{if(roomObserved!==watchKey)return;room=null;scores=[];lastScores=[];roomAvatars={};render();error("This room is unavailable or your email is no longer invited.")}));
 roomUnsub.push(F.onSnapshot(F.collection(db,"rooms",roomId,"avatars"),s=>{if(roomObserved!==watchKey)return;roomAvatars=Object.fromEntries(s.docs.map(x=>[x.id,validAvatar(x.data().image)]));render()},e=>{console.warn("Avatar listener:",e)}));
 roomUnsub.push(F.onSnapshot(scoreRef(week),s=>{if(roomObserved!==watchKey)return;scores=s.docs.map(x=>x.data());render()},e=>{console.warn(e)}));
 roomUnsub.push(F.onSnapshot(scoreRef(shiftDay(week,-7)),s=>{if(roomObserved!==watchKey)return;lastScores=s.docs.map(x=>x.data());render()},e=>{console.warn(e)}));
}
function roomDialog(){if(!requireCloud())return;
 if(!room){show("Private competition",'<p class="form-note">Create a room, add the email addresses of your competitors, then share the room code. Everyone must create and verify their own account first. Up to 20 people per room, including you.</p><form id="createRoomForm" class="stack"><label>Challenge name<input id="challengeInput" maxlength="60" value="Consistency challenge" required></label><label>Invite email addresses (comma or line separated)<textarea id="inviteEmails" rows="2" placeholder="partner@example.com"></textarea></label><button class="button primary" type="submit">Create private room</button></form><form id="joinRoomForm" class="stack"><label>Already invited? Enter room code<input id="joinCode" maxlength="16" autocomplete="off" placeholder="16-character code" required></label><button class="button outline" type="submit">Join room</button></form>'+(profile.room?'<button id="clearRoom" class="button danger">Forget unavailable room</button>':""), "room");
 $("createRoomForm").onsubmit=async e=>{e.preventDefault();try{const emails=[...new Set([user.email.toLowerCase(),...normalizeEmails($("inviteEmails").value)])];validateEmails(emails);const code=makeRoomCode(),data={owner:user.uid,emails,challenge:$("challengeInput").value.trim().slice(0,60)};if(!data.challenge)return toast("Enter a challenge name.");await F.setDoc(F.doc(db,"rooms",code),data);if(await saveProfile({...profile,room:code})){subscribeRoom(true);close();toast("Room created. Open competition settings to copy the code.")}}catch(e){error(e);toast("Could not create room.")}};
 $("joinRoomForm").onsubmit=async e=>{e.preventDefault();const code=$("joinCode").value.trim().toUpperCase();if(!/^[0-9A-F]{16}$/.test(code))return toast("Enter the complete room code.");try{const snap=await F.getDoc(F.doc(db,"rooms",code));if(!snap.exists())return toast("Room not found.");if(await saveProfile({...profile,room:code})){subscribeRoom(true);close();toast("Joined competition.")}}catch(e){toast("Room unavailable. Ask the owner to invite your verified email.")}};
 if($("clearRoom"))$("clearRoom").onclick=async()=>{if(await saveProfile({...profile,room:""})){clearRoomSubs();render();roomDialog()}};
 return}
 const isOwner=room.owner===user.uid,prev=summarizeRows(lastScores.filter(x=>weekDays(shiftDay(week,-7)).includes(x.date))),winners=prev.filter(x=>x.total===prev[0]?.total&&x.total>0);
 show("Competition & results",'<p class="form-title">'+esc(room.challenge)+'</p><label>Room code<input readonly value="'+esc(profile.room)+'"></label><button id="copyCode" class="button outline">Copy room code</button><p class="form-note">Invited accounts: '+room.emails.length+' / 20. Send the code privately to invited email addresses. No public directory. The host determines the challenge name; everyone uses their own goals.</p>'+ (isOwner?'<form id="roomUpdate" class="stack"><label>Competition name<input id="roomChallenge" maxlength="60" required value="'+esc(room.challenge)+'"></label><label>Invited emails (one per line)<textarea id="roomEmails" rows="3">'+esc(room.emails.filter(x=>x!==user.email.toLowerCase()).join("\n"))+'</textarea></label><button class="button primary" type="submit">Save invitations & challenge</button></form>':'<p class="subtle">Only the room owner can edit invitations.</p>')+'<p class="form-note"><strong>Last week:</strong> '+(winners.length?esc(winners.map(x=>x.name).join(" & "))+" • "+fmt(winners[0].total)+" points": "No winner recorded yet.")+'</p><button id="syncScore" class="button outline">Sync my score</button><button id="leaveRoom" class="button danger">Leave this room on my account</button><p class="form-note">Historical shared scores remain in the room. Remove an email from invitations to revoke future access.</p>',"room");
 $("copyCode").onclick=async()=>{try{await navigator.clipboard.writeText(profile.room);toast("Room code copied.")}catch{toast("Select the code field and copy it manually.")}};
 if(isOwner)$("roomUpdate").onsubmit=async e=>{e.preventDefault();try{const emails=[...new Set([user.email.toLowerCase(),...normalizeEmails($("roomEmails").value)])];validateEmails(emails);const challenge=$("roomChallenge").value.trim();if(!challenge)return toast("Enter a challenge name.");await F.updateDoc(F.doc(db,"rooms",profile.room),{emails,challenge});close();toast("Competition updated.")}catch(e){error(e)}};
 $("syncScore").onclick=async()=>{await syncWeek();toast("Score sync requested.")};
 $("leaveRoom").onclick=async()=>{if(!confirm("Leave this room? Existing shared results stay in the room."))return;if(await saveProfile({...profile,room:""})){clearRoomSubs();render();close();toast("Left room.")}};
}
$("roomBtn").onclick=roomDialog;$("competitionAction").onclick=roomDialog;
render();setupFirebase();setInterval(updateClock,15000);window.addEventListener("focus",updateClock);
