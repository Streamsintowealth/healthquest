import {firebaseConfig} from "./firebase-config.js";
import {TZ,clone,id,dateKey,shiftDay,weekStart,weekDays,formatDay,defaultProfile,defaultPlan,makeDay,result,hasActivity,streak,xp,levelFor,normalizeStep,summarizeRows,weeklyDocId,sameGoal,normalizeWeeklyGoal,weeklyPlan,dayAmount,weeklyAmount,weeklyResult,makeWeek,replanWeek,remainingDays,weeklyXP,weeklyStreak,splitRecords,competitionPlan,sameCompetitionPlan,restorePlan,changeWorkout,undoWorkout,eligibleScores,competitionResult,personalBests,dailyDocId,DAILY_MAX,WEEK_MAX,BONUS_IDS,normalizeDailyGoal,dailyPlan,dayEntry,dailyAmount,dailyResult,dailyWeekResult,makeDailyWeek,splitDailyRecords,replanDailyWeek,changeDailyWorkout,undoDailyWorkout,toggleDailyBonus,dailyLifetime,dailyStreak,dailyBests,trainingDays,fairWeekResult,lockPlan,RANK_TIERS,rankFor,COSMETIC_ITEMS,validCosmetics,cosmeticUnlocks,nextCosmetic,chestCount,availableChests,claimDailyChest} from "./model.js?v=14";
import {unlockGameAudio,playGameSound} from "./game.js?v=14";
import {avatarChoices,defaultAvatarPrefs,validPrefs,validAvatar,drawAvatar,photoAvatar} from "./avatar.js?v=2";

import {MYSTERY_EPOCH,CLUE_THRESHOLDS,mysteryForWeek,mysteryWeekNumber,unlockedClues,nextClue,cluesFor,mysteryState,submitMystery,mysteryStats,answerMatches} from "./mystery.js?v=18";

import {SIDE_GROUPS,SIDE_CATALOG,SIDE_UNITS,SIDE_MAX_ACTIVE,sideExercise,sideQuests,sideProgress,sideAmount,sideStatus,sideLockEnd,activeSideCount,addSideQuest,changeSideQuest,sideStats,sideRecommendation,suggestedDates,APP_UPDATE_VERSION,UPDATE_NOTES} from "./sidequests.js?v=20.1";

import {NUTRIENTS,MEALS,FOOD_LIBRARY,FOOD_CATEGORIES,searchFoods,normalizeNutrients,scaleNutrients,entryNutrients,foodEntries,saveFood,removeFood,nutritionTotals,searchUSDA,portionChoices,recentFoods,previousMeals,repeatMeal} from "./nutrition.js?v=20.1";

const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt=n=>Math.round(n).toLocaleString("en-US");
const configured=!!(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.authDomain);
// Remove only the legacy Health Quest guest cache and nutrition API key.
try{localStorage.removeItem("healthquest-v1");localStorage.removeItem("hq_usda_key")}catch{}
let profile=defaultProfile(),days={},oldWeeks={},weeks={},today=dateKey(),week=weekStart(today),loggingDate=today,auth=null,db=null,F=null,user=null,ready=false,room=null,scores=[],lastScores=[],previousV12Scores=[],roomAvatars={},agreements={},previousAgreements={},agreementsReady=false,commitments={},commitmentsReady=false,unsub=[],roomUnsub=[],roomObserved="",cloudReady=false,authResolved=false;
let accountEpoch=0;
let scoreStatus="loading",raceStateKey="",racePrior=null,raceFullHtml="",raceFullCount=0,activePage="home";
let previousReady={fair:false,legacy:false,agreements:false},victoryTimer,victoryShowing=null;
const seenVictories=new Set();
let toastTimer,reminderDismiss="",lastReminder="",activeDialog="";
const dialog=$("modal"),body=$("modalBody");
function toast(s){$("toast").textContent=s;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3600)}
let rewardTimer,floatTimer,recentReward=null;
const gameSound=()=>profile.gameSound!==false;
const pulse=(el,cls)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};
const play=kind=>playGameSound(kind,signedIn()&&gameSound());
const gesture=()=>{if(signedIn()&&gameSound())unlockGameAudio()};
document.addEventListener("pointerdown",gesture,{passive:true});document.addEventListener("keydown",gesture);
function clearReward(){
 clearTimeout(rewardTimer);clearTimeout(floatTimer);recentReward=null;$("xpFloat").hidden=true;
 $("gameFeedback").hidden=true;
 $("gameFeedbackTitle").textContent="";$("gameFeedbackDetail").textContent="";
}
function rewardFeedback(before,after,xpBefore,goalComplete=false,bonusClaim=false){
 if(!signedIn())return;
 const delta=after.total-before.total,oldLevel=levelFor(xpBefore),newLevel=levelFor(xpBefore+delta);
 const questComplete=!before.complete&&after.complete,levelUp=newLevel>oldLevel;
 if(!delta&&!goalComplete&&!questComplete&&!bonusClaim)return;
 const now=Date.now(),recent=recentReward&&now-recentReward.at<1250&&recentReward.delta>0&&delta>=0?recentReward:null;
 const accumulated=(recent?.delta||0)+delta,level=Math.max(levelUp?newLevel:0,recent?.level||0);
 const quest=questComplete||!!recent?.quest,bonus=bonusClaim||!!recent?.bonus,goal=goalComplete||!!recent?.goal;
 const combo=goalComplete&&after.done>before.done&&after.done>=2?after.done:0;
 recentReward={at:now,delta:accumulated,level,quest,bonus,goal};
 const title=level?"LEVEL UP • "+level+" "+rankFor(level).name.toUpperCase():quest?"Daily quest complete!":combo?"COMBO ×"+combo:bonus?"Bonus claimed!":goal?"Workout complete!":delta<0?"Progress adjusted":"XP earned";
 const amount=accumulated>0?"+"+fmt(accumulated)+" XP":accumulated<0?"−"+fmt(-accumulated)+" XP":"Progress saved";
 const detail=amount+(level&&quest?" · Daily quest complete":level&&bonus?" · Bonus claimed":combo&&(level||quest)?" · Combo ×"+combo:combo?" · "+combo+" goals complete":"");
 const box=$("gameFeedback");$("gameFeedbackTitle").textContent=title;$("gameFeedbackDetail").textContent=detail;
 box.className="game-feedback"+(level||quest||bonus?" major":goal?" complete":delta<0?" adjust":"");box.hidden=false;pulse(box,"replay");
 if(delta>0){
  const f=$("xpFloat");f.textContent="+"+fmt(delta)+" XP";f.className="xp-float"+(levelUp||questComplete||bonusClaim?" special":"");f.hidden=false;pulse(f,"fly");
  clearTimeout(floatTimer);floatTimer=setTimeout(()=>f.hidden=true,1150);pulse($("healthTrack"),"reward-pulse");pulse($("levelNumber")?.parentElement,"reward-pulse");pulse($("playerHud"),"reward-pulse");
 }
 if(delta>=0)play(levelUp?"level":questComplete?"quest":combo?"combo":bonusClaim?"bonus":goalComplete?"goal":"xp");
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
const current=()=>weeks[week]||makeDailyWeek(profile,week,today,oldWeeks,days);
const allWeeks=()=>({...weeks,[week]:current()});
const lifetime=()=>dailyLifetime(allWeeks(),oldWeeks,days);
const myCosmetics=()=>validCosmetics(profile.cosmetics,chestCount(allWeeks()));
const cosmeticAttrs=c=>' data-frame="'+esc(c.frame)+'" data-backdrop="'+esc(c.backdrop)+'" data-badge="'+esc(c.badge)+'"';
function setCosmetic(el,c){if(!el)return;el.classList.add("cosmetic-avatar");el.setAttribute("data-frame",c.frame);el.setAttribute("data-backdrop",c.backdrop);el.setAttribute("data-badge",c.badge)}
const currentFrequency=(w=current())=>trainingDays(commitments[user?.uid]?.days??w.trainingDays??profile.trainingDays);
const approvedPlan=()=>agreements[user?.uid]?.approved?.plan||null;
function signedIn(){return !!(user?.emailVerified&&cloudReady&&ready)}
function writable(){if(!signedIn()){toast("Sign in with a verified account first.");account();return false}return true}
async function saveProfile(next){if(!writable())return false;const previous=profile,epoch=accountEpoch,uid=user.uid;profile=clone(next);render();try{const delta=Object.fromEntries(Object.entries(next).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(previous[k])));if(Object.keys(delta).length)await F.updateDoc(F.doc(db,"users",uid),delta);if(epoch!==accountEpoch)return false;if(next.room&&next.room===previous.room&&next.avatar!==previous.avatar)await publishAvatar(next.room);return epoch===accountEpoch}catch(e){if(epoch===accountEpoch){profile=previous;render();error(e)}return false}}
// Private weekly records use a distinct id inside the existing owner-only days collection.
let writeChain=Promise.resolve();
function mutateWeek(change,{defaults=false,publish=true,key=week}={}){
 if(!signedIn())return Promise.reject(Error("Sign in to save your daily quest."));
 const epoch=accountEpoch,uid=user.uid;
 const work=writeChain.catch(()=>{}).then(async()=>{
  if(epoch!==accountEpoch||uid!==user?.uid)return null;
  const profileRef=F.doc(db,"users",uid),ref=F.doc(db,"users",uid,"days",dailyDocId(key));
  const saved=await F.runTransaction(db,async tx=>{
   const ps=await tx.get(profileRef),ws=await tx.get(ref);
   if(!ps.exists())throw Error("Account could not be loaded. Sign in again.");
   const latest={...defaultProfile(),...ps.data()};
   const before=ws.exists()?ws.data():{...makeDailyWeek(latest,key,today,oldWeeks,days),trainingDays:trainingDays(latest.trainingDays)};
   const next=change(clone(before),latest);
   if(defaults)tx.update(profileRef,{dailyPlan:next.plan});
   tx.set(ref,next);return {before,next};
  });
  if(epoch!==accountEpoch||uid!==user?.uid)return null;
  weeks[key]=saved.next;if(defaults)profile={...profile,dailyPlan:saved.next.plan};
  render();
  if(publish)await publishScore(key,saved.next);
  return saved;
 });
 writeChain=work.catch(()=>{});return work;
}
function initializeWeek(){if(signedIn()&&!weeks[week])void mutateWeek(w=>w,{publish:false,defaults:true}).then(()=>{if(room&&agreementsReady)void applyApproved()}).catch(error)}
function rewardWeek(saved,goalComplete=false,bonusClaim=false,date=loggingDate){
 if(!saved)return;
 const before=dailyResult(saved.before,date),after=dailyResult(saved.next,date);
 const from=Math.max(0,dailyWeekResult(saved.before).total-(saved.before.legacyBaseline||0)),to=Math.max(0,dailyWeekResult(saved.next).total-(saved.next.legacyBaseline||0));
 const totalBefore=dailyLifetime({...weeks,[saved.before.week]:saved.before},oldWeeks,days);
 rewardFeedback({...before,total:from},{...after,total:to},totalBefore,goalComplete,bonusClaim);
}
function avatarMarkup(image,name="?"){const src=validAvatar(image);return src?'<img alt="" src="'+esc(src)+'">':'<span>'+esc(String(name||"?").trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||"").join("")||"?")+'</span>'}
function updateClock(){const now=dateKey();if(now!==today){today=now;loggingDate=today;clearReward();const w=weekStart(today);if(w!==week){week=w;initializeWeek();subscribeRoom(true)}render()}if(signedIn())renderRaceCountdown();checkReminder()}
// Display clear unit names; stored codes remain compatible with older accounts.
const unitNames={reps:"Repetitions",sets:"Sets",min:"Minutes",sec:"Seconds",check:"Check off"};
function unitText(unit,amount){const singular={reps:"rep",sets:"set",min:"minute",sec:"second",check:"activity"},plural={reps:"reps",sets:"sets",min:"minutes",sec:"seconds",check:"activities"};return (Number(amount)===1?singular:plural)[unit]||unit}
const defaultInterval=unit=>unit==="min"||unit==="sec"?5:1;
function workoutSummary(g,w,date){
 const amount=dailyAmount(w,date,g);
 const main=g.unit==="check"?(amount>=g.target?"Complete":"Not logged"):fmt(amount)+" / "+fmt(g.target)+" "+esc(unitText(g.unit,g.target));
 const minimum=g.minimum>0?'<span class="day-log">Daily minimum '+fmt(g.minimum)+(amount>=g.minimum?' ✓':'')+'</span>':"";
 const reps=g.unit==="sets"&&g.repsPerSet?'<span class="set-note">'+fmt(g.repsPerSet)+' reps/set · '+fmt(amount*g.repsPerSet)+' / '+fmt(g.target*g.repsPerSet)+' reps</span>':"";
 return main+minimum+reps;
}
function previousCompetitionResult(){
 const key=shiftDay(week,-7),fair=eligibleScores(lastScores,previousAgreements,key);
 return competitionResult(fair.length?fair:eligibleScores(previousV12Scores,previousAgreements,key));
}
function navigatePage(page){
 if(!signedIn())return;
 if(page==="mystery"&&activePage!=="mystery"){mysterySelection=null;mysteryFeedback("");}
 activePage=["home","mystery","side","nutrition","rewards","progress"].includes(page)?page:"home";
 render();
 window.scrollTo?.({top:0,behavior:"auto"});
}
function render(){const visible=signedIn();
 if(!visible)activePage="home";
 document.body?.classList.toggle("member-active",visible);
 const atHome=visible&&activePage==="home",atMystery=visible&&activePage==="mystery",atSide=visible&&activePage==="side",atNutrition=visible&&activePage==="nutrition",atRewards=visible&&activePage==="rewards",atProgress=visible&&activePage==="progress";
 $("publicLanding").hidden=visible;$("memberHero").hidden=!atHome;$("memberFooter").hidden=true;$("signInGate").hidden=visible;$("heroMain").hidden=!atHome;$("dashboard").hidden=!atHome;$("mysteryPage").hidden=!atMystery;$("sidePage").hidden=!atSide;$("nutritionPage").hidden=!atNutrition;$("rewardsPage").hidden=!atRewards;$("progressPage").hidden=!atProgress;$("achievements").hidden=!atProgress;$("rewardsStrip").hidden=!atRewards;$("settingsBtn").hidden=!visible;$("remindBtn").hidden=!visible;$("accountBtn").hidden=!visible;$("syncBadge").hidden=!visible;$("memberNav").hidden=!visible;$("myAvatarBtn").hidden=!visible;
 for(const page of ["home","mystery","side","nutrition","rewards","progress"]){const nav=$(page+"Nav");nav.setAttribute("aria-current",activePage===page?"page":"false");}
 $("syncBadge").textContent=visible?"Cloud account":!configured?"Setup needed":!authResolved?"Connecting…":user&&!user.emailVerified?"Verify email":user?"Loading account":"Sign-in required";
 $("accountBtn").textContent=user?(user.emailVerified?"Account":"Verify email"):"Sign in";
 $("heroTitle").textContent=visible?"Your daily quest":"Health Quest";
 $("gateNote").textContent=!configured?"Connect Firebase to enable secure accounts.":!authResolved?"Connecting securely…":user&&!user.emailVerified?"Verify your email, then sign in again to begin.":user?"Loading your personal dashboard…":"Sign in or create an account to begin your quest.";
 $("gateSignIn").textContent=user?(user.emailVerified?"Account options":"Verify email"):"Sign in / Create account";
 if(!visible){resetNutrition();resetSide();resetMystery();clearReward();$("agreementBtn").hidden=true;$("undoWorkoutBtn").hidden=true;$("frequencySummary").textContent="";$("trainingDaysBtn").textContent="Set days";$("greeting").textContent="Small steps. Stronger together.";$("reminderBanner").hidden=true;
 for(const key of ["workoutList","workoutFoot","rankList","weekDots","myAvatarBtn","healthNumber","myName","healthCaption","levelNumber","xpLabel","weeklyPoints","challengeName","streak","milestone","milestoneSub","bonusStatus","bonusLabel","xpNext","bonusHint","championLabel","logDateLabel","weekScheduleNote"])$(key).textContent="";
 for(const key of ["healthFill","xpFill","weekFill","milestoneFill"])$(key).style.width="0%";
 $("healthTrack").setAttribute("aria-valuenow","0");$("levelTrack").setAttribute("aria-valuenow","0");$("levelProgressFill").style.width="0%";for(const id of ["rankTitle","dailyQuestState","questPathStatus","questMainTitle","questMainDetail","questMainMark","questBonusDetail","questBonusMark","questChestDetail","questChestMark","campaignCountdown"])$(id).textContent="";$("raceCountdown").textContent="";$("raceGapText").textContent="";$("raceGap").hidden=true;raceStateKey="";racePrior=null;raceFullHtml="";raceFullCount=0;$("viewMoreRace").hidden=true;$("rewardNavDot").hidden=true;$("progressLevel").textContent="";$("progressRank").textContent="";$("progressLifetime").textContent="";$("progressLevelFill").style.width="0%";return}
 const w=current(),r=dailyResult(w,today),wr=fairWeekResult(w,currentFrequency(w),approvedPlan()),records=allWeeks(),allxp=lifetime(),level=levelFor(allxp),s=dailyStreak(records,today),dayList=weekDays(week);
 if(!dayList.includes(loggingDate)||loggingDate>today)loggingDate=today;
 const rest=w.dayStates?.[loggingDate]==="rest",remaining=remainingDays(w,today).length,selected=dayEntry(w,loggingDate),sc=dailyResult(w,loggingDate);
 $("todayDate").textContent=formatDay(today,{weekday:"short",month:"short",day:"numeric"})+" · Resets at midnight";
 $("greeting").textContent=profile.name==="You"?"Small steps. Stronger together.":"Good to see you, "+profile.name+".";
 $("myName").textContent=profile.name;$("myAvatarBtn").innerHTML=avatarMarkup(profile.avatar,profile.name);setCosmetic($("myAvatarBtn"),myCosmetics());$("healthNumber").innerHTML=fmt(r.base)+"<span>%</span>";
 $("bonusLabel").textContent="+"+r.bonus+" bonus";$("bonusLabel").hidden=!r.bonus;$("healthFill").style.width=r.base+"%";$("healthTrack").setAttribute("aria-valuenow",r.base);$("healthTrack").setAttribute("data-stage",r.complete?"complete":r.base>=60?"strong":r.base>=25?"building":"start");
 $("healthCaption").textContent=r.complete?(r.bonus?"Daily quest + bonus complete!":"Daily quest complete!"):(r.done+" of "+dayEntry(w,today).plan.length+" daily goals complete");
 $("memberHero").classList.toggle("quest-complete",r.complete);
 $("levelNumber").textContent=level;const rank=rankFor(level);$("rankTitle").textContent=rank.name;$("rankTitle").setAttribute("data-tone",rank.tone);$("rankTitle").setAttribute("aria-label",rank.name+" — view your rank journey");$("xpLabel").textContent=fmt(r.total)+"/120 XP";$("xpFill").style.width=(r.total/DAILY_MAX*100)+"%";$("xpNext").textContent=fmt(allxp)+" lifetime XP · "+fmt(100-allxp%100)+" to level "+(level+1);$("levelProgressFill").style.width=(allxp%100)+"%";$("levelTrack").setAttribute("aria-valuenow",allxp%100);$("levelTrack").setAttribute("aria-valuetext",fmt(100-allxp%100)+" XP to level "+(level+1));$("progressLevel").textContent=level;$("progressRank").textContent=rank.name;$("progressLifetime").textContent=fmt(allxp)+" lifetime XP";$("progressLevelFill").style.width=(allxp%100)+"%";$("progressCompetitionBtn").textContent=room?"Competition history":"Join or create a competition";
 $("editGoals").textContent=w.planLock||approvedPlan()?"Locked 🔒":"Edit";
 $("logDateLabel").textContent=(loggingDate===today?"Logging today":formatDay(loggingDate,{weekday:"long",month:"short",day:"numeric"}))+(rest?" • Rest day":"");
 $("workoutList").innerHTML=selected.plan.map(g=>{
  const amount=dailyAmount(w,loggingDate,g),logged=amount,done=amount>=g.target;
  const pc=done?100:Math.min(99,Math.max(0,Math.floor(100*amount/g.target)));
  const unavailable=rest&&(g.unit==="check"?!logged:!done);
  const label=(done?"Uncheck ":g.unit==="check"?"Log ":"Complete ")+g.name+" for selected day";
  const pctLabel=amount>0&&pc===0?"&lt;1%":pc+"%";
  const ring='<button type="button" class="check workout-ring" data-goal="'+esc(g.id)+'" data-action="check" aria-label="'+esc(label)+'" aria-pressed="'+done+'" title="'+esc(label)+'" style="--goal-pct:'+pc+'%" '+(unavailable?'disabled':'')+'><span class="ring-inner"><strong>'+pctLabel+'</strong><small>'+(done?'✓':'Check')+'</small></span></button>';
  const stepper=g.unit==="check"?'<span class="check-only-hint">'+(done?"Tap circle to undo":"Tap circle to log")+'</span>':'<div class="stepper"><button type="button" data-goal="'+esc(g.id)+'" data-action="minus" aria-label="Remove '+esc(g.step)+' from '+esc(g.name)+'" '+(!logged?'disabled':'')+'>−</button><button type="button" class="interval-btn" data-goal="'+esc(g.id)+'" data-action="interval" aria-label="Change '+esc(g.name)+' interval" title="Change amount per tap">'+esc(g.step)+'<span aria-hidden="true" class="interval-caret">▾</span></button><button type="button" data-goal="'+esc(g.id)+'" data-action="plus" aria-label="Add '+esc(g.step)+' to '+esc(g.name)+'" '+(rest?'disabled':'')+'>+</button></div>';
  return '<div class="workout-row workout-card '+(done?'done':'')+'"><div class="workout-card-main">'+ring+'<div class="workout-info"><strong title="'+esc(g.name)+'">'+esc(g.name)+'</strong><small>'+workoutSummary(g,w,loggingDate)+'</small></div></div>'+stepper+'</div>';

 }).join("");
 $("workoutFoot").innerHTML='<span class="subtle">'+(rest?"Recovery day • no activity required":sc.done+" / "+selected.plan.length+" workouts complete")+'</span><button class="text-btn" id="restToggle">'+(rest?"Make workout day":"Manage day")+'</button>';
 $("restToggle").onclick=()=>dayDialog(loggingDate);$("undoWorkoutBtn").hidden=w.lastAction?.date!==loggingDate;
 $("weeklyPoints").textContent=fmt(wr.total)+" / "+WEEK_MAX;$("weekFill").style.width=Math.min(100,wr.total/WEEK_MAX*100)+"%";
 const committed=!!commitments[user.uid];$("trainingDaysBtn").textContent=room&&!committed?"Set days":wr.days+" days"+(room?" 🔒":"");
 $("frequencySummary").textContent=(room&&!committed?"Choose your weekly workout days to join the ranking. ": "")+wr.done+" / "+wr.days+" workout days complete · "+wr.percent+"% of workout target · +"+wr.bonus+" bonus pts";
 $("weekRange").textContent=formatDay(dayList[0])+" – "+formatDay(dayList[6])+" • ET";
 $("weekDots").innerHTML=dayList.map((date,i)=>{
  const state=w.dayStates?.[date]||"workout",dr=dailyResult(w,date),logged=dr.total>0;
  const cls=state==="rest"?"rest-day":state==="done"||dr.complete?"completed":logged?"partial":"";
  return '<button type="button" class="day-dot '+cls+(date===today?" today":"")+(date===loggingDate?" selected-day":"")+'" data-date="'+date+'" aria-label="'+esc(formatDay(date,{weekday:"long",month:"short",day:"numeric"})+": "+(state==="rest"?"rest":state==="done"||dr.complete?"completed":"planned workout")+". Manage day")+'"><i>'+(state==="rest"?"☾":cls==="completed"?"✓":cls==="partial"?"•":i===6?"⚑":"·")+'</i>'+["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][i]+'</button>';
 }).join("");
 $("weekScheduleNote").textContent="Tap any day to log or rest. Moving rest days never erases progress.";
 $("challengeName").textContent=room?.challenge||"Consistency challenge";
 const a=agreements[user.uid],pending=a&&!a.approved;
 $("agreementBtn").hidden=!room||!!a?.approved&&!Object.values(agreements).some(x=>x.uid!==user.uid&&!x.approved);
 $("agreementBtn").classList.toggle("approved",!!a?.approved&&!pending);
 $("agreementBtn").textContent=!agreementsReady?"Loading goal agreements…":!a?"🔒 Agree on daily goals ›":pending?"⏳ Goals awaiting approval ›":"✓ Workouts locked this week ›";
 const awaiting=Object.values(agreements).filter(x=>x.uid!==user.uid&&!x.approved).length;
 if(awaiting)$("agreementBtn").textContent+=" • "+awaiting+" to review";
 renderWeeklyRace(wr);
 $("competitionAction").textContent=room?"Competition & results":"Invite a competitor";$("roomBtn").textContent=room?"⚙":"Invite";$("roomBtn").setAttribute("aria-label",room?"Competition settings":"Invite a competitor");$("roomBtn").setAttribute("data-room",String(!!room));
 const prev=previousCompetitionResult(),winners=prev.winners;
 $("championLabel").hidden=!room||!winners.length;$("championLabel").textContent=winners.length?"🏆 Last week: "+(winners.length>1?"Shared victory • ":"")+winners.map(x=>x.name).join(" & ")+" ›":"";
 $("streak").textContent=s+" "+(s===1?"day":"days");
 const completed=Object.values(records).flatMap(x=>weekDays(x.week).filter(d=>d<=today).map(d=>dailyResult(x,d))).filter(x=>x.complete).length,next=[1,7,30,100,365].find(n=>n>completed);
 $("milestone").textContent=next===1?"First day":next?next+" successful days":"365-day champion";$("milestoneSub").textContent=next?completed+" / "+next+" days complete":"Milestone achieved";$("milestoneFill").style.width=(next?Math.round(100*completed/next):100)+"%";
 $("bonusStatus").textContent=sc.bonus?"+"+sc.bonus+" / 20 XP":"+20 XP available";$("bonusHint").textContent=sc.bonus===20?"Daily bonus complete":loggingDate===today?"Choose bonus challenges":"Edit "+formatDay(loggingDate,{weekday:"short"})+" challenges";$("bonusBtn").classList.toggle("reward-ready",sc.bonus<20);$("bonusBtn").classList.toggle("reward-earned",sc.bonus===20);
 renderGameRewards();renderQuestHUD(w,r,records,dayList);renderMystery(w,wr,records);renderSide(w,records);renderNutrition(records);maybeShowUpdate();maybeVictory();checkReminder();
}
function dayDialog(date){
 if(!writable()||!weekDays(week).includes(date))return;
 const state=current().dayStates?.[date]||"workout",past=date<=today;
 show("Manage "+formatDay(date,{weekday:"long",month:"short",day:"numeric"}),'<p class="form-note">Cross off a completed day or mark it as rest. Your logged activity and bonus points remain saved. Rest days can move without approval; the best committed number of workout days count. Rest whenever needed.</p><p class="form-title">Status: '+(state==="rest"?"Rest day":state==="done"?"Completed":"Planned workout")+'</p><div class="stack"><button id="chooseLogDate" class="button primary" '+(!past?'disabled':'')+'>Log this day</button><button id="markDone" class="button outline" '+(!past?'disabled':'')+'>✓ Cross off day</button><button id="markRest" class="button outline">☾ Mark rest day</button><button id="markWorkout" class="button outline">Planned workout day</button></div>',"day");
 $("chooseLogDate").onclick=()=>{if(past){loggingDate=date;close();render()}};
 const mark=async next=>{try{const saved=await mutateWeek(w=>{w.dayStates??={};w.dayStates[date]=next;return w},{publish:false});if(saved){if(past)loggingDate=date;close();render();toast(next==="rest"?"Rest day saved.":next==="done"?"Day crossed off.":"Workout day saved.")}}catch(e){error(e)}};
 $("markDone").onclick=()=>{if(past)void mark("done")};$("markRest").onclick=()=>mark("rest");$("markWorkout").onclick=()=>mark("workout");
}
$("weekDots").addEventListener("click",e=>{const b=e.target.closest("button[data-date]");if(b)dayDialog(b.dataset.date)});
$("workoutList").addEventListener("click",async e=>{
 const b=e.target.closest("button[data-goal]");if(!b||!writable())return;
 const g=dayEntry(current(),loggingDate).plan.find(x=>x.id===b.dataset.goal);if(!g)return;
 if(b.dataset.action==="interval"){intervalEditor(g);return}
 const date=loggingDate,action=b.dataset.action;if(date>today)return;const expectedDone=dailyAmount(current(),date,g)>=g.target;
 if(action==="check"&&g.unit!=="check"){
  const done=dailyAmount(current(),date,g)>=g.target;
  if(!confirm(done?"Uncheck this daily workout and reverse the completion amount? You can undo this action.":"Confirm you actually completed all remaining "+fmt(g.target-dailyAmount(current(),date,g))+" "+unitText(g.unit,2)+" of "+g.name+"?"))return;
 }
 try{
  const saved=await mutateWeek(w=>{if(action==="check"&&g.unit!=="check"&&(dailyAmount(w,date,g)>=g.target)!==expectedDone)throw Error("Workout completion changed. Tap again to confirm.");return changeDailyWorkout(w,date,g,action)});
  if(saved)rewardWeek(saved,dailyAmount(saved.before,date,g)<g.target&&dailyAmount(saved.next,date,g)>=g.target,false,date);
 }catch(e){error(e)}
});
$("undoWorkoutBtn").onclick=async()=>{if(!writable())return;try{const date=loggingDate,saved=await mutateWeek(w=>undoDailyWorkout(w,date));if(saved){rewardWeek(saved,false,false,date);toast("Last workout action undone.")}}catch(e){error(e)}};
async function saveGoalPlans(plan,kind="Daily goals"){
 if(current().planLock)throw Error("Your approved workouts are locked until Sunday.");
 if(profile.room){
  if(!room||!agreementsReady)throw Error("Competition agreements are loading. Try again shortly.");
  const live=await F.getDoc(agreementPath(profile.room,week,user.uid)),a=live.exists()?live.data():null;
  if(a?.approved)throw Error("Your approved workouts are locked until Sunday.");
  if(a)await submitProposal(plan,"Daily goals");
 }
 const saved=await mutateWeek(w=>{
  if(w.planLock)throw Error("Your approved workouts are locked until Sunday.");
  const next=plan.map(g=>{const old=w.plan.find(p=>p.id===g.id&&p.unit===g.unit);return old?{...g,step:old.step}:g});
  return replanDailyWeek(w,next,today);
 },{defaults:true});return saved?"saved":false;
}
async function saveGoalInterval(goal,amount){
 const step=normalizeStep(amount),date=loggingDate;
 const saved=await mutateWeek(w=>{
  if(!dayEntry(w,date).plan.some(x=>sameGoal(x,goal)))throw Error("This workout changed. Try again.");
  w.plan=w.plan.map(x=>sameGoal(x,goal)?{...x,step}:x);for(const d of Object.values(w.entries||{}))d.plan=d.plan.map(x=>sameGoal(x,goal)?{...x,step}:x);return w;
 },{defaults:true,publish:false});return saved?{persisted:true}:null;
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
function goalEditor(mode="Daily goals"){
 if(!writable()||savingGoals)return;
 if(typeof mode!=="string")mode="Daily goals";
 if(current().planLock||approvedPlan()){show("Workouts locked",'<p class="form-note">Your approved daily workout targets cannot change until Sunday. You can still log or undo progress, change tap intervals, choose rest days, and complete bonus challenges without approval.</p>'+goalList(approvedPlan()||current().plan),"locked");return}
 const a=agreements[user.uid],pending=a&&!a.approved;
 let draft=clone(pending?restorePlan(a.proposed.plan,current().plan):current().plan).map(g=>({...g,minimum:g.minimum||"",repsPerSet:g.repsPerSet??""}));
 const read=()=>body.querySelectorAll("[data-field]").forEach(el=>{const g=draft[Number(el.dataset.index)];if(g)g[el.dataset.field]=el.value});
 function draw(){
 const rows=draft.map((g,i)=>{
  const attrs=' data-index="'+i+'" data-field="';
  const number=(field,label,placeholder="",max=10000)=>'<label class="goal-number-field"><span data-goal-label="'+field+'">'+label+'</span><input type="number" min="'+(field==="minimum"?0:1)+'" max="'+max+'" step="1" inputmode="numeric"'+attrs+field+'" value="'+esc(g[field]??"")+'" placeholder="'+esc(placeholder)+'"></label>';
  return '<div class="editor-row compact-goal"><div class="goal-editor-top"><label>Exercise name<input maxlength="70" required'+attrs+'name" value="'+esc(g.name)+'" placeholder="e.g. Push-ups"></label><button type="button" class="icon-btn delete-goal" data-index="'+i+'" aria-label="Remove exercise">×</button></div><div class="goal-fields"><label class="goal-unit-field">Track by<select'+attrs+'unit">'+Object.entries({...unitNames,check:"Check off"}).map(([key,label])=>'<option value="'+key+'" '+(g.unit===key?'selected':'')+'>'+label+'</option>').join("")+'</select></label>'+number("repsPerSet","Reps per set","e.g. 5",10000)+number("target","Daily target")+number("minimum","Daily minimum (optional)","None")+'</div><p class="goal-set-total form-note" aria-live="polite" hidden></p></div>';
 }).join("");
 show("Edit daily goals",'<form id="goalForm" class="stack compact-goal-form" novalidate><p class="form-note">Set achievable daily targets. They repeat each day. Once approved, targets lock until Sunday. Change +/− amounts on the checklist.</p><div class="goal-rows">'+rows+'</div><button type="button" class="button outline" id="newGoal">+ Add workout</button><div class="goal-save-bar"><p class="inline-message" id="goalSaveMessage" role="status" hidden></p><button id="saveGoals" type="submit" class="button primary">Save daily goals</button><p class="goal-save-note">Edits apply before approval. Once approved, workouts lock until Sunday.</p></div></form>',"goals");
 const form=$("goalForm"),save=$("saveGoals"),message=$("goalSaveMessage");
 const updateRow=el=>{
  const row=el.closest(".compact-goal"),u=el.value,sets=u==="sets",check=u==="check";
  for(const f of ["minimum","repsPerSet"]){const input=row.querySelector('[data-field="'+f+'"]'),visible=f==="repsPerSet"?sets:!check;input.disabled=!visible;input.closest("label").hidden=!visible}
  const target=row.querySelector('[data-field="target"]');target.max=check?1:10000;
  row.querySelector('[data-goal-label="target"]').textContent=check?"Complete once per day":"Daily target ("+unitText(u,2)+")";
  row.classList.toggle("with-sets",sets);
  const reps=Number(row.querySelector('[data-field="repsPerSet"]').value),n=Number(target.value),total=row.querySelector(".goal-set-total");
  total.hidden=!(sets&&Number.isInteger(reps)&&reps>0&&Number.isInteger(n)&&n>0);total.textContent=total.hidden?"":fmt(n)+" × "+fmt(reps)+" = "+fmt(n*reps)+" reps per day";
 };
 body.querySelectorAll('select[data-field="unit"]').forEach(el=>{updateRow(el);el.onchange=()=>{const g=draft[Number(el.dataset.index)],prior=g.unit;read();if(prior!==g.unit){g.step=defaultInterval(g.unit);if(g.unit==="check"){g.target=1;el.closest(".compact-goal").querySelector('[data-field="target"]').value=g.target}}updateRow(el)}});
 body.querySelectorAll('[data-field="target"],[data-field="repsPerSet"]').forEach(el=>el.oninput=()=>updateRow(el.closest(".compact-goal").querySelector("select")));
 body.querySelectorAll(".delete-goal").forEach(el=>el.onclick=()=>{read();draft.splice(Number(el.dataset.index),1);draw()});
 $("newGoal").onclick=()=>{read();if(draft.length>=12)return toast("Up to 12 daily goals.");draft.push({id:id(),name:"",target:1,minimum:"",unit:"reps",step:1,repsPerSet:""});draw()};
 form.onsubmit=async e=>{e.preventDefault();if(savingGoals)return;try{read();if(!draft.length)throw Error("Keep at least one daily goal.");
 const clean=draft.map(g=>normalizeDailyGoal(g.name,g.target,g.unit,g.step,g.id,g.minimum,g.repsPerSet));savingGoals=true;form.querySelectorAll("button,input,select").forEach(el=>el.disabled=true);save.textContent="Saving…";
 const outcome=await saveGoalPlans(clean,mode);if(outcome){if(form.isConnected&&activeDialog==="goals")close();toast(outcome==="proposed"?"Adjustment submitted for peer approval.":outcome==="unchanged"?"No scoring changes needed.":"Daily goals saved.")}
 }catch(err){if(form.isConnected){message.textContent=err.message||"Could not save your goals.";message.hidden=false}}
 finally{savingGoals=false;if(form.isConnected){form.querySelectorAll("button,input,select").forEach(el=>el.disabled=false);body.querySelectorAll('select[data-field="unit"]').forEach(updateRow);save.textContent="Save daily goals"}}};
 }
 draw();
}
$("editGoals").onclick=goalEditor;
function settings(){if(!writable())return;show("Your settings",'<form id="settingsForm" class="stack"><label>Display name<input id="displayName" required maxlength="40" value="'+esc(profile.name)+'"></label><label>Fitness level<select id="fitnessLevel">'+["Returning","Beginner","Intermediate","Advanced","Custom"].map(x=>'<option '+(profile.level===x?'selected':'')+'>'+x+'</option>').join("")+'</select></label><p class="form-note">Level is descriptive. Customize your own goals rather than forcing a fixed number of repetitions.</p><label>Custom daily bonus activity<input id="bonusActivity" maxlength="80" required value="'+esc(profile.bonus)+'"></label><p class="form-note">Choose recovery, mobility or another comfortable planned activity. Extra reps beyond a goal never increase points.</p><button id="editPlanSettings" type="button" class="button outline">Edit daily goals</button><button id="editAvatarSettings" type="button" class="button outline">Customize avatar</button><button type="submit" class="button primary">Save settings</button></form>',"settings");
 $("editPlanSettings").onclick=goalEditor;$("editAvatarSettings").onclick=avatarEditor;$("settingsForm").onsubmit=async e=>{e.preventDefault();const d=current(),next={...profile,name:$("displayName").value.trim(),level:$("fitnessLevel").value,bonus:$("bonusActivity").value.trim()};if(!next.name||!next.bonus)return toast("Enter a name and bonus activity.");if(await saveProfile(next)){if(room)await publishScore(week,current());close();toast("Settings saved.")}}}
function avatarEditor(){if(!writable())return;let prefs=validPrefs(profile.avatarPrefs),image=validAvatar(profile.avatar);
 show("Create your avatar",'<div class="avatar-builder"><div class="avatar-frame avatar-preview cosmetic-avatar"'+cosmeticAttrs(myCosmetics())+' id="avatarPreview">'+avatarMarkup(image,profile.name)+'</div><div><p class="form-title">Your look, your style</p><p class="form-note">Create a portrait or use a photo. Your avatar is saved to your account and visible in your private competition.</p></div></div><div class="form-grid">'+Object.entries(avatarChoices).map(([key,options])=>'<label>'+esc(({skin:"Skin tone",hair:"Hairstyle",hairColor:"Hair color",top:"Shirt",backdrop:"Background",facialHair:"Facial hair",accessory:"Accessory"})[key])+'<select data-avatar="'+key+'">'+options.map(([label,value])=>'<option value="'+esc(value)+'" '+(prefs[key]===value?"selected":"")+'>'+esc(label)+'</option>').join("")+'</select></label>').join("")+'</div><button id="buildAvatar" type="button" class="button outline">Create portrait from choices</button><label>Or upload your own photo<input id="avatarUpload" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label><p class="form-note">Photos are cropped to a small square. No original full-size image is uploaded.</p><button id="useInitials" type="button" class="text-btn">Use initials instead</button><button id="saveAvatar" class="button primary">Save avatar</button><button id="openLocker" class="button outline">Rewards & outfit locker</button>',"avatar");
 const preview=()=>{$("avatarPreview").innerHTML=avatarMarkup(image,profile.name)};
 const create=()=>{try{image=drawAvatar(prefs);preview()}catch(e){toast(e.message)}};
 body.querySelectorAll("[data-avatar]").forEach(el=>el.onchange=()=>{prefs[el.dataset.avatar]=el.value;create()});
 $("buildAvatar").onclick=create;$("useInitials").onclick=()=>{image="";preview()};
 $("avatarUpload").onchange=async e=>{const input=e.target,epoch=accountEpoch;try{const next=await photoAvatar(input.files[0]);if(activeDialog==="avatar"&&input.isConnected&&epoch===accountEpoch){image=next;preview()}}catch(e){toast(e.message)}};
 $("openLocker").onclick=()=>rewardsDialog();$("saveAvatar").onclick=async()=>{if(await saveProfile({...profile,avatar:image,avatarPrefs:prefs})){close();toast("Avatar saved.")}};if(!image)create();
}
$("homeNav").onclick=()=>navigatePage("home");$("mysteryNav").onclick=()=>navigatePage("mystery");$("mysteryPreview").onclick=()=>navigatePage("mystery");$("rewardsNav").onclick=()=>navigatePage("rewards");$("progressNav").onclick=()=>navigatePage("progress");$("myAvatarBtn").onclick=avatarEditor;$("avatarEditText").onclick=avatarEditor;
function settingsHub(){
 if(!writable())return;
 show("Settings",'<div class="settings-hub"><button id="settingsProfile" class="button outline">Profile & preferences</button><button id="settingsGoals" class="button outline">Edit daily workouts</button><button id="settingsFrequency" class="button outline">Weekly workout days</button>'+(room?'<button id="settingsApprovals" class="button outline">Workout approvals</button>':'')+'<button id="settingsSideQuests" class="button outline">Side Quest options</button><button id="settingsNutrition" class="button outline">Nutrition journal & options</button><button id="settingsWhatsNew" class="button outline">What’s new</button><button id="settingsCompetition" class="button outline">Competition & invites</button><button id="settingsReminders" class="button outline">Reminders</button><button id="settingsAccount" class="button outline">Account / sign out</button></div>',"settingsHub");
 $("settingsProfile").onclick=settings;$("settingsGoals").onclick=goalEditor;$("settingsFrequency").onclick=frequencyDialog;
 if(room)$("settingsApprovals").onclick=agreementDialog;
 $("settingsCompetition").onclick=roomDialog;$("settingsReminders").onclick=reminders;$("settingsAccount").onclick=()=>account();$("settingsWhatsNew").onclick=()=>showUpdateNotes(false);$("settingsSideQuests").onclick=sideOptions;$("settingsNutrition").onclick=nutritionOptions;
}
$("settingsBtn").onclick=settingsHub;
function bonusDialog(){
 if(!writable())return;const date=loggingDate,w=current(),d=dayEntry(w,date),r=dailyResult(w,date),done=new Set(d.bonusIds||[]);
 const options=[["mobility","Gentle mobility","Record a comfortable mobility activity."],["recovery","Recovery check-in","Complete your planned recovery or rest routine."],["tomorrow","Plan tomorrow","Prepare a realistic activity or recovery plan."],["custom",profile.bonus||"Personal challenge","Complete your own comfortable planned activity."]];
 show("Daily bonus challenges",'<p class="form-title">'+formatDay(date,{weekday:"long",month:"short",day:"numeric"})+' · '+r.bonus+' / 20 bonus XP</p><p class="form-note">Choose up to two distinct challenges, worth 10 XP each. Log only activities you actually completed. Bonus XP counts toward this week; no extra repetitions are needed.</p>'+options.map(([id,name,desc])=>'<div class="agreement-card"><h3>'+esc(name)+'</h3><p class="goal-status">'+esc(desc)+'</p><button type="button" class="button '+(done.has(id)?"outline":"primary")+'" data-daily-bonus="'+id+'" '+(!done.has(id)&&done.size>=2?'disabled':'')+' aria-pressed="'+done.has(id)+'">'+(done.has(id)?"✓ Completed · Undo":"+10 XP · Mark complete")+'</button></div>').join(""),"bonus");
 body.querySelectorAll("[data-daily-bonus]").forEach(b=>b.onclick=async()=>{try{b.disabled=true;const saved=await mutateWeek(w=>toggleDailyBonus(w,date,b.dataset.dailyBonus));if(saved){rewardWeek(saved,false,dailyResult(saved.next,date).bonus>dailyResult(saved.before,date).bonus,date);if(activeDialog==="bonus")bonusDialog()}}catch(e){error(e);b.disabled=false}});
}
$("bonusBtn").onclick=bonusDialog;
$("streakBtn").onclick=()=>{if(!writable())return;const records=allWeeks(),ks=Object.keys(records).sort().reverse().slice(0,26),legacy=Object.keys(days).sort().reverse().slice(0,30),old=Object.keys(oldWeeks).sort().reverse().slice(0,26),best=dailyBests(records,today);
 show("Progress history",'<div class="history-summary"><div><strong>'+best.bestScore+'</strong><small>Best daily XP</small></div><div><strong>'+best.longest+'</strong><small>Best day streak</small></div><div><strong>'+best.bestWeek+'</strong><small>Best weekly XP</small></div></div><p class="form-title">'+dailyStreak(records,today)+'-day streak · '+best.completed+' days complete</p><p class="form-note">Previous weeks and lifetime XP are retained. Rest days do not break a streak.</p><details><summary>Workout history & personal bests</summary><table class="detail-table">'+best.goals.map(g=>'<tr><td>'+esc(g.name)+'</td><td>'+fmt(g.current)+' '+esc(unitText(g.unit,2))+' today<br>Previous daily best: '+fmt(g.best)+'</td></tr>').join("")+'</table></details><table class="detail-table">'+ks.map(k=>'<tr><td>'+formatDay(k)+' – '+formatDay(shiftDay(k,6))+'</td><td>'+dailyWeekResult(records[k]).total+' actual XP</td></tr>').join("")+'</table>'+(old.length?'<details><summary>Prior weekly history (V11)</summary><table class="detail-table">'+old.map(k=>'<tr><td>'+formatDay(k)+'</td><td>'+weeklyResult(oldWeeks[k]).total+' XP</td></tr>').join("")+'</table></details>':"")+(legacy.length?'<details><summary>Previous daily history</summary><table class="detail-table">'+legacy.map(k=>'<tr><td>'+formatDay(k)+'</td><td>'+result(days[k]).total+' XP</td></tr>').join("")+'</table></details>':"")+ (room?'<button class="button outline" id="progressCompetitionHistory">Competition history</button>':""), "streak");
 if(room)$("progressCompetitionHistory").onclick=competitionHistory;
};
$("milestoneBtn").onclick=()=>{if(!writable())return;const n=dailyBests(allWeeks(),today).completed;show("Milestones",'<p class="form-title">'+n+' successful '+(n===1?"day":"days")+' • Level '+levelFor(lifetime())+'</p><div class="badge-row">'+[1,7,30,100,365].map(k=>'<span class="chip">'+(n>=k?'✓ ':'○ ')+k+' '+(k===1?'day':'days')+'</span>').join("")+'</div><p class="form-note">Earn up to 100 XP from daily goals and 20 optional bonus XP. Previous XP is retained.</p>',"milestone")};
$("howBtn").onclick=()=>show("How points work",'<ul class="list-simple"><li>Your checklist, health bar and daily XP start fresh every midnight Eastern Time.</li><li>Each daily goal has equal weight. Full completion earns 100 actual XP, and two optional bonus challenges can earn 20 more.</li><li>Set your own number of workout days (1–7). No peer approval is needed. Competition frequency is fixed once saved for this week, so everyone can compete fairly.</li><li>Weekly competition base is the average completion of your best committed number of days, scaled to 700 points. Five of five fully completed and seven of seven both earn 700. Daily bonuses add up to 140 more, including on rest days.</li><li>Only your workout targets need a one-time peer approval each week. They are locked until Sunday. Rest days can move freely; rest never removes your logged points. No extra reps beyond a goal or extra days beyond a full commitment earn base points.</li><li>Actual daily and lifetime XP remain separate from normalized competition points. Sunday starts a fresh competition. Ties are shared. Scores are self-reported.</li></ul>',"how");
function checkReminder(){
 const now=new Date(),time=now.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:TZ}),friday=today===shiftDay(week,5),weeklyDue=friday&&profile.fridayReminder!==false&&time>=profile.reminder,dailyDue=profile.reminderOn&&time>=profile.reminder;
 const due=signedIn()&&!dailyResult(current(),today).complete&&(weeklyDue||(dailyDue&&current().dayStates?.[today]!=="rest"&&current().dayStates?.[today]!=="done"))&&reminderDismiss!==today;
 $("reminderBanner").hidden=!due;$("reminderText").textContent=friday?"Friday check-in: your week ends Saturday. Review your goals or plan recovery.":"Time for your daily check-in. Choose a workout or rest today.";
 if(due&&lastReminder!==today){lastReminder=today;if(globalThis.Notification?.permission==="granted"){try{new Notification("Health Quest",{body:$("reminderText").textContent})}catch{}}}
}
$("dismissReminder").onclick=()=>{reminderDismiss=today;checkReminder()};
function reminders(){if(!writable())return;show("Reminders",'<form id="reminderForm" class="stack"><label><input type="checkbox" id="remOn" '+(profile.reminderOn?"checked":"")+' style="vertical-align:middle"> Daily in-app reminder</label><label><input type="checkbox" id="fridayOn" '+(profile.fridayReminder!==false?'checked':'')+' style="vertical-align:middle"> Friday weekly check-in</label><label>Reminder time (Eastern Time)<input type="time" id="remTime" required value="'+esc(profile.reminder)+'"></label><p class="form-note">In-app/browser reminders require this page to be open. Import a recurring calendar event for reminders when the website is closed.</p><button type="button" class="button outline" id="notifyPermit">Enable browser notifications</button><button type="button" id="calendarDownload" class="button outline">Download Friday calendar reminder (.ics)</button><button class="button primary" type="submit">Save reminder</button></form>',"reminder");
 $("notifyPermit").onclick=async()=>{if(!globalThis.Notification)return toast("Browser notifications are not supported here. Use the calendar.");try{toast("Notifications: "+await Notification.requestPermission())}catch{toast("Use a calendar reminder on this device.")}};
 $("calendarDownload").onclick=()=>{const time=$("remTime").value||"18:00",friday=shiftDay(week,today>shiftDay(week,5)?12:5),day=friday.replaceAll("-",""),stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");const data=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Health Quest//Daily Reminder//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:"+id()+"@healthquest","DTSTAMP:"+stamp,"DTSTART;TZID=America/New_York:"+day+"T"+time.replace(":","")+"00","DURATION:PT10M","RRULE:FREQ=WEEKLY;BYDAY=FR","SUMMARY:Health Quest Friday check-in","BEGIN:VALARM","TRIGGER:-PT0M","ACTION:DISPLAY","DESCRIPTION:Health Quest Friday check-in","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");const url=URL.createObjectURL(new Blob([data],{type:"text/calendar"}));const a=document.createElement("a");a.href=url;a.download="HealthQuest-Reminder.ics";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)};
 $("reminderForm").onsubmit=async e=>{e.preventDefault();if(await saveProfile({...profile,reminderOn:$("remOn").checked,fridayReminder:$("fridayOn").checked,reminder:$("remTime").value})){reminderDismiss="";close();toast("Reminder saved.")}}}
$("remindBtn").onclick=reminders;
function clearSubs(){unsub.forEach(f=>f());unsub=[];clearRoomSubs()}
function clearRoomSubs(){scoreStatus="loading";clearTimeout(victoryTimer);victoryTimer=null;previousReady={fair:false,legacy:false,agreements:false};roomUnsub.forEach(f=>f());roomUnsub=[];roomObserved="";room=null;scores=[];lastScores=[];previousV12Scores=[];roomAvatars={};agreements={};previousAgreements={};agreementsReady=false;commitments={};commitmentsReady=false}
async function setupFirebase(){if(!configured){authResolved=true;render();return}try{
 const version="11.10.0",base="https://www.gstatic.com/firebasejs/"+version+"/";
 const [a,au,fs]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);F={...a,...au,...fs};const app=F.initializeApp(firebaseConfig);auth=F.getAuth(app);db=F.initializeFirestore(app,{localCache:F.memoryLocalCache()});
 F.onAuthStateChanged(auth,async u=>{user=u;authResolved=true;await attachUser(u);if(!u&&new URLSearchParams(location.search).has("signin")){const status=new URLSearchParams(location.search).get("signin");history.replaceState(null,"",location.pathname+location.hash);account(status==="verified"?"Email verified! Please sign in.":status==="reset"?"Password updated. Sign in with your new password.":"Sign in to your account.")}});
 }catch(e){error("Firebase connection could not start. Check your web app configuration and network. Sign-in is required.");console.warn(e)}}
async function attachUser(u){const epoch=++accountEpoch;clearSubs();if($("victoryDialog").open)$("victoryDialog").close();victoryShowing=null;cloudReady=false;ready=false;writeChain=Promise.resolve();weeks={};oldWeeks={};loggingDate=today;
 if(!u?.emailVerified){profile=defaultProfile();days={};reminderDismiss="";lastReminder="";if(!u&&dialog.open&&(activeDialog!=="account"||$("signOut"))){close();body.innerHTML=""}render();return}
 profile=defaultProfile();days={};render();
 const pRef=F.doc(db,"users",u.uid);
 try{const snap=await F.getDoc(pRef);if(epoch!==accountEpoch)return;
 if(!snap.exists()){const p={...defaultProfile(),name:(u.displayName||u.email?.split("@")[0]||"You").slice(0,40)};await F.setDoc(pRef,p);if(epoch!==accountEpoch)return;profile=p}else profile={...defaultProfile(),...snap.data()};
 const dRef=F.collection(db,"users",u.uid,"days");const ds=await F.getDocs(dRef);if(epoch!==accountEpoch)return;
 ({days,oldWeeks,weeks}=splitDailyRecords(Object.fromEntries(ds.docs.map(x=>[x.id,x.data()]))));cloudReady=true;ready=true;render();initializeWeek();subscribeRoom();
 unsub.push(F.onSnapshot(pRef,s=>{if(epoch!==accountEpoch||!s.exists())return;const before=profile.room;profile={...defaultProfile(),...s.data()};render();if(before!==profile.room)subscribeRoom()},error));
 unsub.push(F.onSnapshot(dRef,s=>{if(epoch!==accountEpoch)return;({days,oldWeeks,weeks}=splitDailyRecords(Object.fromEntries(s.docs.map(x=>[x.id,x.data()]))));render()},error));
 }catch(e){if(epoch!==accountEpoch)return;profile=defaultProfile();days={};weeks={};error("Account data could not load. Verify Firebase rules and network. Sign out and sign in again.");console.warn(e);ready=false;render()}}
const actionSettings=()=>({url:new URL("./?signin=return",location.href).href,handleCodeInApp:false});
async function requestVerification(u){await F.sendEmailVerification(u,actionSettings())}
function account(message="",prefill=""){if(typeof message!=="string")message="";
 if(!configured){show("Firebase setup required",'<p class="form-note">Add your Firebase web configuration to <code>firebase-config.js</code> and publish the included Firestore rules. Health Quest requires a verified account; there is no guest storage.</p>',"account");return}
 if(!auth){show("Firebase is connecting",'<p class="form-note">Check your internet connection and Firebase web configuration, then reload.</p>',"account");return}
 if(user){show(user.emailVerified?"Your account":"Verify your email",'<p class="form-title">'+esc(user.email)+'</p><p class="form-note">'+(user.emailVerified?"Your workouts, avatar and preferences are saved to your account. Your display name, avatar, submitted workout targets and scores are shared in your private competition.":"Open your verification email. Once verified, return to the sign-in screen and sign in.")+'</p>'+(!user.emailVerified?'<button class="button primary" id="refreshVerify">Back to sign in</button><button class="button outline" id="resendVerify">Resend verification email</button>':'')+'<button class="button outline" id="signOut">Sign out</button>',"account");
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
function agreementPath(roomId,key,uid){return F.doc(db,"rooms",roomId,"weeks",key,"dailyAgreements",uid)}
function scorePath(roomId,key,uid){return F.doc(db,"rooms",roomId,"weeks",key,"fairScores",uid)}
function commitmentPath(roomId,key,uid){return F.doc(db,"rooms",roomId,"weeks",key,"weeklyCommitments",uid)}
const agreementMap=s=>Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));
async function submitProposal(plan,kind="Daily goals"){
 if(!signedIn()||!room||!agreementsReady)throw Error("Load your competition first.");
 const roomId=profile.room,key=week,uid=user.uid,revision=id(),proposal={revision,plan:competitionPlan(plan),kind};
 const ref=agreementPath(roomId,key,uid);
 return await F.runTransaction(db,async tx=>{
  const s=await tx.get(ref),prior=s.exists()?s.data():null;
  if(key!==week||roomId!==profile.room)throw Error("Competition changed. Try again.");
  if(prior?.approved)throw Error("Your workouts are already approved and locked until Sunday.");
  tx.set(ref,{uid,name:profile.name.slice(0,40),proposed:proposal,approved:null});return false;
 });
}
async function approveProposal(uid,revision){
 const roomId=profile.room,key=week,reviewer=user.uid;
 if(uid===reviewer)throw Error("Someone else must approve your goals.");
 const ref=agreementPath(roomId,key,uid);
 await F.runTransaction(db,async tx=>{
  const snap=await tx.get(ref),a=snap.exists()?snap.data():null;
  if(key!==week||roomId!==profile.room||!a||a.proposed.revision!==revision)throw Error("Goals have changed. Review the latest proposal.");
  if(a.approved)throw Error("This workout plan has already been approved for the week.");
  tx.update(ref,{approved:{...a.proposed,reviewer,reviewerName:profile.name.slice(0,40)}});
 });
}
function goalList(plan){return '<ul>'+competitionPlan(plan).map(g=>'<li><strong>'+esc(g.name)+'</strong> — '+fmt(g.target)+' '+esc(unitText(g.unit,g.target))+" / day"+(g.repsPerSet?' × '+fmt(g.repsPerSet)+' reps/set':'')+(g.minimum?' · daily min '+fmt(g.minimum):'')+'</li>').join("")+'</ul>'}
function agreementDialog(){
 if(!writable()||!room)return;
 if(!agreementsReady){show("Weekly workout approval",'<p class="form-note">Loading agreements. If this continues, publish V13 Firestore rules.</p>',"agreement");return}
 const a=agreements[user.uid];
 const cards=Object.values(agreements).filter(x=>x.uid!==user.uid).map(x=>{
  const wait=!x.approved,plan=x.approved?.plan||x.proposed.plan;
  return '<div class="agreement-card"><h3>'+esc(x.name)+'</h3><p class="goal-status">'+(wait?"Awaiting approval":"✓ Locked • Approved by "+esc(x.approved.reviewerName))+'</p>'+goalList(plan)+(wait?'<button class="button primary" data-approve="'+esc(x.uid)+'" data-revision="'+esc(x.proposed.revision)+'">Approve workouts for the week</button>':'')+'</div>';
 }).join("");
 show("Weekly workout approval",'<p class="form-note">Approve each competitor’s daily workout targets one time for the week. After approval, exercises and targets are locked until Sunday. Rest dates, bonus challenges and tap intervals never need approval.</p><div class="agreement-card"><h3>Your workouts</h3><p class="goal-status">'+(!a?"Not submitted":a.approved?"✓ Locked • Approved by "+esc(a.approved.reviewerName):"⏳ Awaiting peer approval")+'</p>'+goalList(a?.approved?.plan||a?.proposed?.plan||current().plan)+(!a?'<button class="button primary" id="submitGoals">Submit workouts for approval</button>':'')+(!a?.approved?'<button class="button outline" id="adjustGoals">Edit before approval</button>':'<p class="form-note">Locked through Saturday. Your next plan can be chosen Sunday.</p>')+'</div><p class="form-title">Competitors</p>'+(cards||'<p class="form-note">Competitors’ submitted workouts will appear here.</p>'),"agreement");
 if(!a)$("submitGoals").onclick=async()=>{try{await submitProposal(current().plan,"Daily goals");toast("Workouts submitted. Ask your competitor to review.");close()}catch(e){error(e)}};
 if(!a?.approved)$("adjustGoals").onclick=()=>goalEditor("Daily goals");
 body.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{try{b.disabled=true;await approveProposal(b.dataset.approve,b.dataset.revision);toast("Workouts approved and locked for the week.");close()}catch(e){b.disabled=false;error(e)}});
}
$("agreementBtn").onclick=agreementDialog;
async function saveTrainingDays(value){
 const n=trainingDays(value,0);if(!n)throw Error("Choose 1 to 7 workout days.");
 const uid=user.uid,key=week,roomId=profile.room;
 if(roomId){
  if(!room||!commitmentsReady)throw Error("Competition frequency is still loading.");
  const ref=commitmentPath(roomId,key,uid);
  await F.runTransaction(db,async tx=>{
   const s=await tx.get(ref);
   if(key!==week||roomId!==profile.room)throw Error("Competition changed.");
   if(s.exists()){if(s.data().days!==n)throw Error("You already set your workout frequency for this week. It unlocks on Sunday.");return}
   tx.set(ref,{uid,days:n});
  });
  commitments[uid]={uid,days:n};
 }
 const saved=await mutateWeek(w=>{w.trainingDays=n;return w},{publish:false,key});
 if(saved){await saveProfile({...profile,trainingDays:n});if(roomId)await applyApproved()}
 return !!saved;
}
function frequencyDialog(){
 if(!writable())return;
 const locked=!!commitments[user.uid],n=currentFrequency();
 if(profile.room&&(!room||!commitmentsReady)){show("Weekly workout days",'<p class="form-note">Loading your competition. Publish V13 rules if needed.</p>',"frequency");return}
 if(locked){show("Weekly workout days",'<p class="form-title">'+n+' workout '+(n===1?"day":"days")+' per week</p><p class="form-note">Your chosen frequency is locked until Sunday for fair scoring. No peer approval is required. Move rest days whenever you need; your best '+n+' workout days count.</p><button class="button primary" id="frequencyClose">Done</button>',"frequency");$("frequencyClose").onclick=close;return}
 show("Weekly workout days",'<form id="frequencyForm" class="stack"><label>How many days do you want to train?<select id="frequencyInput">'+[1,2,3,4,5,6,7].map(i=>'<option value="'+i+'" '+(i===n?"selected":"")+'>'+i+' workout '+(i===1?"day":"days")+' · '+(7-i)+' rest '+(7-i===1?"day":"days")+'</option>').join("")+'</select></label><p class="form-note">Choose a sustainable number of days. Your best days count toward 700 workout points, and bonus challenges are worth up to 140 more points across all seven days. '+(room?"Save once for this competition week. No peer approval is needed; dates can move freely.":"You can change this selection any time in solo mode.")+'</p><button class="button primary" id="frequencySave" type="submit">'+(room?"Set my days for this week":"Save workout days")+'</button></form>',"frequency");
 $("frequencyForm").onsubmit=async e=>{e.preventDefault();const b=$("frequencySave");b.disabled=true;try{if(await saveTrainingDays(Number($("frequencyInput").value))){close();toast("Workout days saved.")}}catch(err){error(err);b.disabled=false}};
}
$("trainingDaysBtn").onclick=frequencyDialog;
async function applyApproved(){
 const a=agreements[user?.uid],key=week,roomId=profile.room,epoch=accountEpoch;
 if(!a?.approved||!signedIn()||!room)return;
 try{
  const w=current();
  if(!w.planLock||w.planLock.revision!==a.approved.revision||!sameCompetitionPlan(w.plan,a.approved.plan)||commitments[user.uid]&&w.trainingDays!==commitments[user.uid].days){
   const latest=await F.getDoc(agreementPath(roomId,key,user.uid));
   if(epoch!==accountEpoch||key!==week||roomId!==profile.room||!latest.exists())return;
   const approved=latest.data().approved;if(!approved)return;
   await mutateWeek(w=>{
    if(key!==week||roomId!==profile.room)throw Error("Competition changed.");
    const next=lockPlan(w,approved.plan,approved.revision,roomId,today);
    if(commitments[user.uid])next.trainingDays=commitments[user.uid].days;return next;
   },{defaults:true,publish:false,key});
  }
  if(epoch===accountEpoch&&key===week&&roomId===profile.room)await publishScore(key,current(),roomId);
 }catch(e){error(e)}
}
async function publishScore(key,record,roomId=profile.room){
 if(!roomId||!user?.emailVerified||!cloudReady||key!==week)return;
 const uid=user.uid,epoch=accountEpoch;
 try{
  await F.runTransaction(db,async tx=>{
   const a=await tx.get(agreementPath(roomId,key,uid)),c=await tx.get(commitmentPath(roomId,key,uid)),w=await tx.get(F.doc(db,"users",uid,"days",dailyDocId(key)));
   if(epoch!==accountEpoch||roomId!==profile.room||key!==week||!a.exists()||!c.exists()||!w.exists())return;
   const approved=a.data().approved,latest=w.data(),n=trainingDays(c.data().days,0);
   if(!n||!approved||!sameCompetitionPlan(latest.plan,approved.plan))return;
   const r=fairWeekResult(latest,n,approved.plan);
   tx.set(scorePath(roomId,key,uid),{uid,date:key,name:profile.name.slice(0,40),points:r.total,complete:r.complete,bonus:r.bonus,revision:approved.revision,days:n});
  });
 }catch(e){error("Private progress is saved. Competition sync failed; publish the V13 rules and use Sync my score.");console.warn(e)}
}
async function publishAvatar(roomId=profile.room){if(!roomId||!signedIn())return;try{await F.setDoc(F.doc(db,"rooms",roomId,"avatars",user.uid),{image:validAvatar(profile.avatar)})}catch(e){error("Avatar saved to your private account; competition avatar sync requires the updated Firestore rules.");console.warn(e)}}
async function syncWeek(roomId=profile.room){if(!roomId||!signedIn())return;const epoch=accountEpoch;await publishAvatar(roomId);if(epoch!==accountEpoch||roomId!==profile.room)return;await applyApproved()}
function subscribeRoom(force=false){
 if(!cloudReady||!user?.emailVerified||!profile.room){clearRoomSubs();render();return}
 const roomId=profile.room,key=week,watchKey=roomId+":"+key;if(!force&&roomObserved===watchKey)return;clearRoomSubs();roomObserved=watchKey;
 const prev=shiftDay(key,-7),ref=F.doc(db,"rooms",roomId),scoreRef=w=>F.collection(db,"rooms",roomId,"weeks",w,"fairScores"),agreementRef=w=>F.collection(db,"rooms",roomId,"weeks",w,"dailyAgreements");
 roomUnsub.push(F.onSnapshot(ref,s=>{if(roomObserved!==watchKey)return;if(!s.exists()){room=null;scoreStatus="unavailable";render();return}const first=!room;room=s.data();render();if(first)syncWeek(roomId)},e=>{if(roomObserved!==watchKey)return;room=null;scoreStatus="unavailable";scores=[];lastScores=[];previousV12Scores=[];roomAvatars={};agreements={};previousAgreements={};agreementsReady=false;commitments={};commitmentsReady=false;render();error("This room is unavailable or your email is no longer invited.")}));
 roomUnsub.push(F.onSnapshot(F.collection(db,"rooms",roomId,"avatars"),s=>{if(roomObserved!==watchKey)return;roomAvatars=Object.fromEntries(s.docs.map(x=>[x.id,validAvatar(x.data().image)]));render()},e=>console.warn(e)));
 roomUnsub.push(F.onSnapshot(scoreRef(key),s=>{if(roomObserved!==watchKey)return;scores=s.docs.map(x=>x.data());scoreStatus="ready";render()},e=>{if(roomObserved!==watchKey)return;scoreStatus="unavailable";scores=[];render();console.warn(e)}));
 roomUnsub.push(F.onSnapshot(scoreRef(prev),s=>{if(roomObserved!==watchKey)return;lastScores=s.docs.map(x=>x.data());previousReady.fair=true;render()},e=>console.warn(e)));
 roomUnsub.push(F.onSnapshot(F.collection(db,"rooms",roomId,"weeks",prev,"dailyScores"),s=>{if(roomObserved!==watchKey)return;previousV12Scores=s.docs.map(x=>x.data());previousReady.legacy=true;render()},e=>console.warn(e)));
 roomUnsub.push(F.onSnapshot(agreementRef(key),s=>{if(roomObserved!==watchKey)return;agreements=agreementMap(s);agreementsReady=true;render();void applyApproved()},e=>{if(roomObserved!==watchKey)return;agreementsReady=false;render();error("Publish the updated V13 Firestore rules to use daily goal agreements.");console.warn(e)}));
 roomUnsub.push(F.onSnapshot(F.collection(db,"rooms",roomId,"weeks",key,"weeklyCommitments"),s=>{if(roomObserved!==watchKey)return;commitments=agreementMap(s);commitmentsReady=true;render();void applyApproved()},e=>{if(roomObserved!==watchKey)return;commitmentsReady=false;render();error("Publish V13 rules to set weekly workout days.");console.warn(e)}));
 roomUnsub.push(F.onSnapshot(agreementRef(prev),s=>{if(roomObserved!==watchKey)return;previousAgreements=agreementMap(s);previousReady.agreements=true;render()},e=>console.warn(e)));
}
async function competitionHistory(){
 if(!writable()||!room)return;
 const roomId=profile.room,key=week,uid=user.uid,epoch=accountEpoch;let count=0,history=[];
 show("Competition history",'<p id="historyMessage" class="form-note">Loading results…</p><div id="historyResults"></div><button id="historyMore" class="button outline" disabled>Load 12 more weeks</button>',"history");
 async function load(){
  const btn=$("historyMore");btn.disabled=true;$("historyMessage").textContent="Loading results…";
  try{
   const batch=await Promise.all(Array.from({length:12},(_,i)=>shiftDay(key,-7*(count+i+1))).map(async k=>{
    const [ss,aa]=await Promise.all([F.getDocs(F.collection(db,"rooms",roomId,"weeks",k,"fairScores")),F.getDocs(F.collection(db,"rooms",roomId,"weeks",k,"dailyAgreements"))]);
    let rows=eligibleScores(ss.docs.map(x=>x.data()),agreementMap(aa),k),legacy="";
    if(!rows.length){const old=await F.getDocs(F.collection(db,"rooms",roomId,"weeks",k,"dailyScores"));rows=eligibleScores(old.docs.map(x=>x.data()),agreementMap(aa),k);legacy="V12"}
    if(!rows.length){const [oldS,oldA]=await Promise.all([F.getDocs(F.collection(db,"rooms",roomId,"weeks",k,"agreedScores")),F.getDocs(F.collection(db,"rooms",roomId,"weeks",k,"agreements"))]);rows=eligibleScores(oldS.docs.map(x=>x.data()),agreementMap(oldA),k);legacy="V11"}
    if(!rows.length)return null;
    const result=competitionResult(rows),own=rows.find(x=>x.uid===uid),won=result.winners.some(x=>x.uid===uid);
    return {key:k,result,own,legacy,outcome:!own||!result.winners.length?"No contest":won?(result.winners.length>1?"Tie":"Win"):"Loss"};
   }));
   if(epoch!==accountEpoch||roomId!==profile.room||activeDialog!=="history"||!btn.isConnected)return;
   count+=12;history.push(...batch.filter(Boolean));
   const stats=["Win","Loss","Tie"].map(x=>history.filter(h=>h.outcome===x).length);
   $("historyResults").innerHTML='<div class="history-summary">'+stats.map((n,i)=>'<div><strong>'+n+'</strong><small>'+["Wins","Losses","Ties"][i]+'</small></div>').join("")+'</div><table class="detail-table">'+history.map(h=>'<tr><td>'+formatDay(h.key)+' – '+formatDay(shiftDay(h.key,6))+(h.legacy?' ('+h.legacy+')':'')+'<br><small>'+esc(h.result.winners.map(x=>x.name).join(" & ")||"No contest")+'</small></td><td>'+esc(h.outcome)+(h.own?' · '+h.own.points+' pts':'')+'</td></tr>').join("")+'</table>';
   $("historyMessage").textContent=history.length?"Showing approved scores from the last "+count+" completed weeks. Ties are shared.":"No approved competition results in the last "+count+" weeks. Earlier scores remain stored.";
  }catch(e){if(activeDialog==="history"&&btn.isConnected)$("historyMessage").textContent="Could not load results. Check connection or Firebase rules."}
  finally{if(btn.isConnected)btn.disabled=false}
 }
 $("historyMore").onclick=load;await load();
}
function roomDialog(){if(!requireCloud())return;
 if(!room){show("Private competition",'<p class="form-note">Create a room, add the email addresses of your competitors, then share the room code. Everyone must create and verify their own account first. Up to 20 people per room, including you.</p><form id="createRoomForm" class="stack"><label>Challenge name<input id="challengeInput" maxlength="60" value="Consistency challenge" required></label><label>Invite email addresses (comma or line separated)<textarea id="inviteEmails" rows="2" placeholder="partner@example.com"></textarea></label><button class="button primary" type="submit">Create private room</button></form><form id="joinRoomForm" class="stack"><label>Already invited? Enter room code<input id="joinCode" maxlength="16" autocomplete="off" placeholder="16-character code" required></label><button class="button outline" type="submit">Join room</button></form>'+(profile.room?'<button id="clearRoom" class="button danger">Forget unavailable room</button>':""), "room");
 $("createRoomForm").onsubmit=async e=>{e.preventDefault();try{const emails=[...new Set([user.email.toLowerCase(),...normalizeEmails($("inviteEmails").value)])];validateEmails(emails);const code=makeRoomCode(),data={owner:user.uid,emails,challenge:$("challengeInput").value.trim().slice(0,60)};if(!data.challenge)return toast("Enter a challenge name.");await F.setDoc(F.doc(db,"rooms",code),data);if(await saveProfile({...profile,room:code})){subscribeRoom(true);close();toast("Room created. Open competition settings to copy the code.")}}catch(e){error(e);toast("Could not create room.")}};
 $("joinRoomForm").onsubmit=async e=>{e.preventDefault();const code=$("joinCode").value.trim().toUpperCase();if(!/^[0-9A-F]{16}$/.test(code))return toast("Enter the complete room code.");try{const snap=await F.getDoc(F.doc(db,"rooms",code));if(!snap.exists())return toast("Room not found.");if(await saveProfile({...profile,room:code})){subscribeRoom(true);close();toast("Joined competition.")}}catch(e){toast("Room unavailable. Ask the owner to invite your verified email.")}};
 if($("clearRoom"))$("clearRoom").onclick=async()=>{if(await saveProfile({...profile,room:""})){clearRoomSubs();render();roomDialog()}};
 return}
 const isOwner=room.owner===user.uid,prev=previousCompetitionResult(),winners=prev.winners;
 show("Competition & results",'<p class="form-title">'+esc(room.challenge)+'</p><label>Room code<input readonly value="'+esc(profile.room)+'"></label><button id="copyCode" class="button outline">Copy room code</button><p class="form-note">Invited accounts: '+room.emails.length+' / 20. Send the code privately to invited email addresses. No public directory. The host determines the challenge name; everyone uses their own goals.</p>'+ (isOwner?'<form id="roomUpdate" class="stack"><label>Competition name<input id="roomChallenge" maxlength="60" required value="'+esc(room.challenge)+'"></label><label>Invited emails (one per line)<textarea id="roomEmails" rows="3">'+esc(room.emails.filter(x=>x!==user.email.toLowerCase()).join("\n"))+'</textarea></label><button class="button primary" type="submit">Save invitations & challenge</button></form>':'<p class="subtle">Only the room owner can edit invitations.</p>')+'<p class="form-note"><strong>Last week:</strong> '+(winners.length?esc(winners.map(x=>x.name).join(" & "))+" • "+fmt(winners[0].points)+" points": "No winner recorded yet.")+'</p><button id="roomAgreement" class="button primary">Review goal agreements</button><button id="roomHistory" class="button outline">Victory history</button><button id="syncScore" class="button outline">Sync my score</button><button id="leaveRoom" class="button danger">Leave this room on my account</button><p class="form-note">Historical shared scores remain in the room. Remove an email from invitations to revoke future access.</p>',"room");
 $("copyCode").onclick=async()=>{try{await navigator.clipboard.writeText(profile.room);toast("Room code copied.")}catch{toast("Select the code field and copy it manually.")}};
 if(isOwner)$("roomUpdate").onsubmit=async e=>{e.preventDefault();try{const emails=[...new Set([user.email.toLowerCase(),...normalizeEmails($("roomEmails").value)])];validateEmails(emails);const challenge=$("roomChallenge").value.trim();if(!challenge)return toast("Enter a challenge name.");await F.updateDoc(F.doc(db,"rooms",profile.room),{emails,challenge});close();toast("Competition updated.")}catch(e){error(e)}};
 $("roomAgreement").onclick=agreementDialog;$("roomHistory").onclick=competitionHistory;
 $("syncScore").onclick=async()=>{await syncWeek();toast("Score sync requested.")};
 $("leaveRoom").onclick=async()=>{if(!confirm("Leave this room? Existing shared results stay in the room."))return;if(await saveProfile({...profile,room:""})){clearRoomSubs();render();close();toast("Left room.")}};
}
$("roomBtn").onclick=roomDialog;$("competitionAction").onclick=roomDialog;
// Cosmetic reward layer: use the existing owner-only Firestore paths.
// These records never change XP, attendance, goal approval, or competition points.
function renderGameRewards(){
 const records=allWeeks(),n=chestCount(records),ready=availableChests(records,today),claimed=current().chests?.[today]===true,r=dailyResult(current(),today);
 $("rewardBtn").setAttribute("data-ready",String(ready.length>0));$("rewardNavDot").hidden=ready.length===0;
 $("chestTitle").textContent=ready.includes(today)?"Daily chest ready!":ready.length?ready.length+" reward "+(ready.length===1?"chest":"chests")+" ready":claimed?"Daily chest collected":"Daily reward chest";
 $("chestHint").textContent=ready.length?"Open your reward · "+n+" collected":claimed?"View your unlocked cosmetics":r.done+" of "+dayEntry(current(),today).plan.length+" workouts complete · Locker";
 $("soundBtn").setAttribute("aria-pressed",String(gameSound()));
 $("soundIcon").textContent=gameSound()?"♪":"×";
 $("soundLabel").textContent=gameSound()?"Sound on":"Sound off";
}
$("soundBtn").onclick=async()=>{
 if(!writable())return;
 const on=!gameSound();if(on)unlockGameAudio();
 $("soundBtn").disabled=true;try{if(await saveProfile({...profile,gameSound:on})&&on)play("select")}finally{$("soundBtn").disabled=false}
};
function chestArt(){
 return '<div class="chest-art" aria-hidden="true"><div class="chest-aura"></div><div class="chest-lid"></div><div class="chest-body"></div><div class="chest-lock"></div></div>';
}
async function collectRewardChest(date){
 if(!writable())return null;
 const key=weekStart(date),before=chestCount(allWeeks());
 const saved=await mutateWeek(w=>claimDailyChest(w,date,today),{publish:false,key});
 if(!saved)return null;
 const after=chestCount(allWeeks()),unlocked=cosmeticUnlocks(after).filter(x=>x.at>before);
 return {after,unlocked};
}
function rewardsDialog(tab="frame",draft=null,celebration=null){
 if(!writable())return;
 if(!COSMETIC_ITEMS[tab])tab="frame";
 const records=allWeeks(),count=chestCount(records),options=availableChests(records,today),chosen=options[0],next=nextCosmetic(count);
 draft=validCosmetics(draft||profile.cosmetics,count);
 const label={frame:"Frames",backdrop:"Backgrounds",badge:"Badges"};
 const chestStatus=celebration?"Chest collected!":chosen?"Your reward is ready":current().chests?.[today]?"Daily chest collected":"Daily reward chest";
 const sub=celebration?(celebration.unlocked.length?"New unlock: "+celebration.unlocked.map(x=>x.name).join(" & "):"One more chest added to your collection."):chosen?formatDay(chosen,{weekday:"long",month:"short",day:"numeric"})+" • Daily goals complete":"Complete your daily workout goals to open one chest. Missed claims remain available.";
 const items=COSMETIC_ITEMS[tab].map(item=>{
  const on=count>=item.at,selected=draft[tab]===item.id,preview={frame:"classic",backdrop:"plain",badge:"none",[tab]:item.id};
  return '<button type="button" class="cosmetic-item" data-cosmetic="'+esc(item.id)+'" aria-pressed="'+selected+'" '+(on?"":"disabled")+'><span class="avatar-frame cosmetic-avatar cosmetic-swatch"'+cosmeticAttrs(preview)+'><span>'+(on?"✦":"•")+'</span></span><span class="cosmetic-item-copy"><strong>'+esc(item.name)+'</strong><small>'+(selected?"Equipped":on?"Unlocked":item.at+" chests · Locked")+'</small></span></button>';
 }).join("");
 show("Rewards & outfit locker",'<div class="chest-showcase '+(celebration?"opened":"")+'">'+chestArt()+'<h3>'+esc(chestStatus)+'</h3><p>'+esc(sub)+'</p>'+(celebration?'<p class="reward-unlock">'+(celebration.unlocked.length?"✦ "+esc(celebration.unlocked.map(x=>x.name).join(" & ")):"✦ "+count+" chests collected")+'</p>':"")+(chosen?'<button type="button" id="openDailyChest" class="button primary">'+(celebration?"Open next chest":"Open reward chest")+'</button>':"")+'</div><div class="locker-top"><div class="avatar-frame cosmetic-avatar" id="lockerPreview"'+cosmeticAttrs(draft)+'>'+avatarMarkup(profile.avatar,profile.name)+'</div><div><h3>Outfit locker</h3><p>'+count+' '+(count===1?"chest":"chests")+' collected · '+cosmeticUnlocks(count).length+' cosmetic rewards unlocked</p><p>'+(next?"Next unlock: "+esc(next.name)+" at "+next.at+" chests":"All cosmetics unlocked!")+'</p></div></div><div class="locker-tabs" role="group" aria-label="Cosmetic category">'+Object.entries(label).map(([k,v])=>'<button type="button" data-locker-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join("")+'</div><div class="cosmetic-grid">'+items+'</div><p class="form-note">Rewards are earned cosmetics only. No purchases, random rewards, extra XP or competition advantage.</p><button class="button primary" id="saveCosmetics" type="button">Save look</button>',"rewards");
 body.querySelectorAll("[data-locker-tab]").forEach(b=>b.onclick=()=>rewardsDialog(b.dataset.lockerTab,draft));
 body.querySelectorAll("[data-cosmetic]").forEach(b=>b.onclick=()=>{draft[tab]=b.dataset.cosmetic;play("select");rewardsDialog(tab,draft)});
 if(chosen)$("openDailyChest").onclick=async()=>{const b=$("openDailyChest");b.disabled=true;b.textContent="Opening…";try{const result=await collectRewardChest(chosen);if(result){play("chest");if(activeDialog==="rewards")rewardsDialog(tab,draft,result)}}catch(e){error(e);if(activeDialog==="rewards")rewardsDialog(tab,draft)}};
 $("saveCosmetics").onclick=async()=>{const b=$("saveCosmetics");b.disabled=true;try{const safe=validCosmetics(draft,chestCount(allWeeks()));if(await saveProfile({...profile,cosmetics:safe})){play("select");if(activeDialog==="rewards")rewardsDialog(tab,safe);toast("Your look is saved.")}}finally{b.disabled=false}};
}
$("rewardBtn").onclick=()=>rewardsDialog();
function victoryKey(){return user?.uid+"|"+profile.room+"|"+shiftDay(week,-7)}
function victoryRows(){
 const key=shiftDay(week,-7),fair=eligibleScores(lastScores,previousAgreements,key);
 return fair.length?fair:eligibleScores(previousV12Scores,previousAgreements,key);
}
function showVictory(manual=false){
 if(!signedIn()||!room)return false;
 const result=competitionResult(victoryRows()),winners=result.winners;
 if(!winners.length)return false;
 const vd=$("victoryDialog");if(vd.open||dialog.open)return false;
 const key=victoryKey();if(!manual&&(seenVictories.has(key)||profile.seenVictoryKey===key))return false;
 const tied=winners.length>1,won=winners.some(x=>x.uid===user.uid);
 $("victoryWeek").textContent=formatDay(shiftDay(week,-7))+" – "+formatDay(shiftDay(week,-1))+" · Final results";
 $("victoryTitle").textContent=tied?"Shared victory!":won?"You are the champion!":"Weekly champion";
 $("victoryNames").textContent=winners.map(x=>x.name).join(" & ");
 $("victoryPoints").textContent=fmt(winners[0].points)+" pts";
 $("victoryDetail").textContent=won?"Your consistent effort paid off. A new quest awaits.":"A new week is a fresh chance. Keep building at your own pace.";
 victoryShowing={key,uid:user.uid,epoch:accountEpoch};seenVictories.add(key);vd.showModal();play("victory");return true;
}
function maybeVictory(){
 if(!signedIn()||!room||!previousReady.fair||!previousReady.legacy||!previousReady.agreements||dialog.open||$("victoryDialog").open||$("updateDialog").open)return;
 const key=victoryKey();
 if(seenVictories.has(key)||profile.seenVictoryKey===key||!victoryRows().some(x=>x.uid===user.uid)||!competitionResult(victoryRows()).winners.length||victoryTimer)return;
 victoryTimer=setTimeout(()=>{victoryTimer=null;if(signedIn()&&key===victoryKey()&&!dialog.open&&!$("updateDialog").open)showVictory()},600);
}
$("championLabel").onclick=()=>showVictory(true);
$("victoryClose").onclick=()=>$("victoryDialog").close();
$("victoryDialog").addEventListener("close",()=>{
 const shown=victoryShowing;victoryShowing=null;
 if(shown&&signedIn()&&shown.uid===user.uid&&shown.epoch===accountEpoch&&profile.seenVictoryKey!==shown.key)void saveProfile({...profile,seenVictoryKey:shown.key});
});
dialog.addEventListener("close",()=>maybeVictory());

// V16: derive weekly workout completion exclusively from the existing fair score.
// 700 possible base points are normalized to each person's committed training days.
// Bonus XP contributes to leaderboard order but never to workout completion.
function raceScoreDetails(score){
 const points=Math.max(0,Math.min(WEEK_MAX,Number(score?.points)||0));
 const bonus=Math.max(0,Math.min(140,points,Number(score?.bonus)||0));
 const base=Math.max(0,Math.min(700,points-bonus));
 const complete=score?.complete===true&&base===700;
 const percent=complete?100:Math.min(99,Math.floor(base/7));
 return {points,base,bonus,complete,percent,days:trainingDays(score?.days,0)};
}
function raceRankings(shared){
 const ranked=shared.map(score=>({...score,...raceScoreDetails(score)})).sort((a,b)=>b.points-a.points||String(a.name).localeCompare(String(b.name))||String(a.uid).localeCompare(String(b.uid)));
 const leaders=ranked.filter(x=>ranked.length>1&&ranked[0].points>0&&x.points===ranked[0].points).length;
 return ranked.map(x=>({...x,place:1+ranked.filter(y=>y.points>x.points).length,lead:leaders>0&&x.points===ranked[0].points,tiedLead:leaders>1&&x.points===ranked[0].points}));
}
function raceGapInfo(ranked,uid){
 const me=ranked.find(x=>x.uid===uid);
 if(!me)return {tone:"pending",text:"Your approved score is not on the leaderboard yet."};
 if(ranked.length<2)return {tone:"neutral",text:"Waiting for another approved score to start the race."};
 if(ranked[0].points===0)return {tone:"neutral",text:"The leaderboard is ready. No points logged yet."};
 if(me.tiedLead)return {tone:"lead",text:"You're tied for the lead!"};
 if(me.lead){const next=ranked.find(x=>x.points<me.points);return {tone:"lead",text:next?"You're leading by "+fmt(me.points-next.points)+" points.":"You're leading!"};}
 const next=[...ranked].reverse().find(x=>x.points>me.points);
 const diff=next?next.points-me.points:0;
 const leadGap=ranked[0].points-me.points;
 return {tone:"chase",text:fmt(diff)+" "+(diff===1?"point":"points")+(diff===leadGap?" to tie the leader.":" to tie the next rank · "+fmt(leadGap)+" to tie the leader.")};
}
// The next Sunday at midnight in New York, including the DST transition weeks.
const raceClockFormat=new Intl.DateTimeFormat("en-US",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
let raceDeadlineKey="",raceDeadlineValue=0;
function raceDeadline(key){
 if(raceDeadlineKey===key)return raceDeadlineValue;
 const target=Date.parse(shiftDay(key,7)+"T00:00:00Z");
 let guess=target;
 for(let n=0;n<4;n++){
  const p=Object.fromEntries(raceClockFormat.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
  const local=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
  const diff=target-local;if(!diff)break;guess+=diff;
 }
 raceDeadlineKey=key;raceDeadlineValue=guess;return guess;
}
function raceCountdownText(key,now=Date.now()){
 const remaining=Math.max(0,raceDeadline(key)-now);
 if(!remaining)return "Week ended";
 const minutes=Math.ceil(remaining/60000),d=Math.floor(minutes/1440),h=Math.floor((minutes%1440)/60),m=minutes%60;
 return d?d+"d "+h+"h "+String(m).padStart(2,"0")+"m":h?h+"h "+String(m).padStart(2,"0")+"m":m+"m";
}
function renderRaceCountdown(){
 if(signedIn()){const label=raceCountdownText(week);$("raceCountdown").textContent=label;if(activeDialog==="raceAll"&&$("allRaceCountdown"))$("allRaceCountdown").textContent=label;}
}
function raceRow(person,options={}){
 const me=person.uid===user.uid,name=me?profile.name:person.name||"Competitor";
 const pending=options.pending||"",known=options.known!==false,privateScore=!!options.privateScore,solo=!!options.solo;
 const score=known?raceScoreDetails(person):null,lead=!!person.lead&&!privateScore,complete=!!score?.complete;
 const tag=solo?"Solo":privateScore?"Private":lead?(person.tiedLead?"Tied lead":"Leader"):pending?"Pending":"";
 const rank=solo||privateScore||pending?"•":lead?"♛":person.place||"•";
 const avatar=avatarMarkup(me?profile.avatar:roomAvatars[person.uid],name);
 const cosmetics=me?cosmeticAttrs(myCosmetics()):"";
 const body=known?'<div class="race-meter-line"><div class="race-meter" role="progressbar" aria-label="'+esc(name+' weekly workout completion')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+score.percent+'"><i style="width:'+score.percent+'%"></i></div><strong class="race-percent">'+score.percent+'%</strong></div><div class="race-meta"><span class="race-progress-label">'+(complete?'<span class="race-cleared-icon" aria-hidden="true">✦</span> Weekly quest cleared':(score.base===0?'Not started':(100-score.percent)+'% remaining'))+'</span><span class="race-bonus">+'+fmt(score.bonus)+' bonus XP</span></div>':'<div class="race-pending-line">'+esc(pending)+'</div>';
 const points=known?fmt(score.points)+' pts':"—";
 return '<div class="race-row'+(lead?' leader':'')+(complete?' cleared':'')+(options.newClear?' newly-cleared':'')+(privateScore?' private-score':'')+(pending&&!known?' pending-score':'')+'"><div class="race-row-top"><span class="race-place" aria-label="'+esc(solo?'Solo':pending||privateScore?'No shared ranking':lead?'Leader':'Rank '+rank)+'">'+rank+'</span><div class="rank-avatar'+(me?' cosmetic-avatar':'')+'"'+cosmetics+'>'+avatar+'</div><div class="race-name-block"><span class="race-name" title="'+esc(name)+'">'+esc(name)+(me?' (you)':'')+'</span><span class="race-schedule">'+(score?.days?score.days+' workout '+(score.days===1?'day':'days')+'/week':known?'Weekly target':'No shared score yet')+'</span></div><div class="race-score-block"><strong class="race-points"'+(privateScore?' title="Private progress, not ranked"':'')+'>'+points+'</strong>'+(tag?'<span class="race-tag">'+esc(tag)+'</span>':'')+'</div></div>'+body+(privateScore&&pending?'<p class="race-private-note">'+esc(pending)+'</p>':'')+'</div>';
}
function renderWeeklyRace(wr){
 const own={uid:user.uid,name:profile.name,points:wr.total,bonus:wr.bonus,complete:wr.complete,days:wr.days};
 const inRoom=!!profile.room,ranked=room&&scoreStatus==="ready"?raceRankings(eligibleScores(scores,agreements,week)):[];
 const pendingSelf=scoreStatus==="unavailable"?"Shared race unavailable; progress is saved privately.":!room?"Competition loading; progress is private.":!agreementsReady?"Loading workout approvals…":!agreements[user.uid]?.approved?"Awaiting workout approval.":!commitmentsReady?"Loading weekly workout days…":!commitments[user.uid]?"Set weekly workout days to enter the race.":"Waiting for your approved score to sync.";
 const stateKey=user.uid+"|"+(profile.room||"solo")+"|"+week;
 if(raceStateKey!==stateKey){raceStateKey=stateKey;racePrior=null}
 const currentClear=new Map();
 const row=(person,opts={})=>{
  if(opts.known!==false){
   const complete=raceScoreDetails(person).complete;
   currentClear.set(person.uid,complete);
   opts.newClear=complete&&racePrior?.get(person.uid)===false;
  }
  return raceRow(person,opts);
 };
 let entries=[],gap;
 const add=(p,opts={})=>entries.push({uid:p.uid,markup:row(p,opts)});
 if(!inRoom){
  add(own,{solo:true});gap={tone:"neutral",text:"Invite someone to race together."};
 }else{
  ranked.forEach(x=>add(x));
  if(!ranked.some(x=>x.uid===user.uid))add(own,{privateScore:true,pending:pendingSelf});
  if(room){
   const known=new Set(ranked.map(x=>x.uid));known.add(user.uid);
   const pendingPeers=Object.values(agreements).filter(x=>x.uid&&!known.has(x.uid)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
   pendingPeers.forEach(x=>add(x,{known:false,pending:!x.approved?"Awaiting workout approval":!commitmentsReady?"Loading weekly workout days":!commitments[x.uid]?"Waiting for weekly workout days":"Awaiting shared score"}));
  }
  gap=scoreStatus==="unavailable"?{tone:"pending",text:"Shared race is temporarily unavailable."}:!room||scoreStatus!=="ready"||!agreementsReady?{tone:"pending",text:"Loading the shared race…"}:raceGapInfo(ranked,user.uid);
 }
 racePrior=currentClear;
 raceFullCount=entries.length;
 raceFullHtml=entries.map(x=>x.markup).join("");
 const preview=[entries.find(x=>x.uid===user.uid),entries.find(x=>x.uid!==user.uid)].filter(Boolean);
 const html=preview.map(x=>x.markup).join("");
 const list=$("rankList");
 if(list.innerHTML!==html)list.innerHTML=html;
 const more=$("viewMoreRace");
 more.hidden=entries.length<=preview.length;
 more.textContent="View more competitors ("+Math.max(0,entries.length-preview.length)+") ›";
 if(activeDialog==="raceAll"&&dialog.open&&$("allRaceList")&&$("allRaceList").innerHTML!==raceFullHtml)$("allRaceList").innerHTML=raceFullHtml;
 $("raceGap").setAttribute("data-tone",gap.tone);$("raceGap").hidden=false;
 $("raceGapText").textContent=gap.text;
 renderRaceCountdown();
}
// V15: a read-only game HUD and rank journey. Derive everything from the same
// daily quest, lifetime XP, chest claims and weekly schedule already in V14.
function fullRaceDialog(){
 if(!writable())return;
 show("Weekly quest race",'<div class="race-modal-head"><span>Workout completion · bonus XP separate</span><strong id="allRaceCountdown">'+esc(raceCountdownText(week))+'</strong></div><div id="allRaceList" class="rank-list race-list all-race-list">'+raceFullHtml+'</div><p class="form-note">Leaderboard order includes bonus points. Workout completion reflects each approved weekly commitment.</p>',"raceAll");
}
$("viewMoreRace").onclick=fullRaceDialog;
function renderQuestHUD(w,r,records,dayList){
 const isRest=w.dayStates?.[today]==="rest",claimed=w.chests?.[today]===true;
 const mainState=isRest?"rest":r.complete?"done":r.base>0?"active":"waiting";
 const bonusState=r.bonus===20?"done":r.bonus>0?"active":"waiting";
 const chestState=claimed?"done":r.complete?"ready":"locked";
 const plan=dayEntry(w,today).plan,daysLeft=Math.max(0,6-dayList.indexOf(today));
 $("dailyQuestState").textContent=isRest?"☾ Recovery day · Rest is part of the quest":r.complete?"✦ Main quest cleared":r.base>0?"✦ Quest in progress":"✦ Ready for your next quest";
 $("questPathStatus").textContent=isRest?"Recovery":r.complete?"Main cleared":"Today";
 $("questMainBtn").setAttribute("data-state",mainState);
 $("questMainTitle").textContent=isRest?"Recovery day":"Main quest";
 $("questMainDetail").textContent=isRest?"Manage your day":r.done+" / "+plan.length+" goals";
 $("questMainMark").textContent=isRest?"☾":r.complete?"✓":"›";
 $("questBonusBtn").setAttribute("data-state",bonusState);
 $("questBonusDetail").textContent=r.bonus+" / 20 XP · optional";
 $("questBonusMark").textContent=r.bonus===20?"✓":"›";
 $("questChestBtn").setAttribute("data-state",chestState);
 $("questChestDetail").textContent=claimed?"Collected · locker":r.complete?"Ready to open":"Complete main quest";
 $("questChestMark").textContent=claimed?"✓":r.complete?"✦":"›";
 $("campaignCountdown").textContent=daysLeft===0?"Final day":daysLeft+" "+(daysLeft===1?"day":"days")+" to Saturday";
}
$("questMainBtn").onclick=()=>{
 if(!writable())return;
 if(current().dayStates?.[today]==="rest"){dayDialog(today);return}
 loggingDate=today;navigatePage("home");
 const panel=$("workoutList");panel?.scrollIntoView?.({block:"start",behavior:"auto"});
};
$("questBonusBtn").onclick=()=>{if(writable()){loggingDate=today;render();bonusDialog()}};
$("questChestBtn").onclick=()=>rewardsDialog();
const rankGlyphs=["✦","⚔","⛨","♛","❖","✧","★","✺"];
function rankJourney(){
 if(!writable())return;
 const xp=lifetime(),level=levelFor(xp),rank=rankFor(level),next=RANK_TIERS.find(x=>x.at>level),n=RANK_TIERS.indexOf(rank);
 const toRank=next?Math.max(0,(next.at-1)*100-xp):0;
 const pct=next?Math.min(100,Math.max(0,(xp-(rank.at-1)*100)/((next.at-rank.at)*100)*100)):100;
 const ranks=RANK_TIERS.map((tier,i)=>{
  const reached=level>=tier.at,current=tier.name===rank.name;
  return '<div class="rank-journey-item '+(current?'current':reached?'unlocked':'locked')+'"><span class="rank-medallion" data-tone="'+esc(tier.tone)+'" aria-hidden="true">'+rankGlyphs[i]+'</span><div><strong>'+esc(tier.name)+'</strong><small>Level '+tier.at+'</small></div><span class="rank-journey-status">'+(current?'Current':reached?'✓ Earned':'Locked')+'</span></div>';
 }).join("");
 show("Your rank journey",'<div class="journey-hero"><span class="rank-medallion large" data-tone="'+esc(rank.tone)+'" aria-hidden="true">'+rankGlyphs[n]+'</span><div><h3>'+esc(rank.name)+' · Level '+level+'</h3><p>'+fmt(xp)+' lifetime XP</p><div class="journey-meter" aria-hidden="true"><i style="width:'+pct+'%"></i></div><small>'+(next?fmt(toRank)+' XP to '+esc(next.name)+' (level '+next.at+')':'Highest title unlocked')+'</small></div></div><div class="rank-journey-list">'+ranks+'</div><p class="form-note">Ranks celebrate existing XP. They do not change the weekly score or require extra workouts.</p><button id="journeyLocker" class="button primary" type="button">Open rewards locker</button>',"journey");
 $("journeyLocker").onclick=()=>rewardsDialog();
}
$("rankTitle").onclick=rankJourney;
$("progressRankBtn").onclick=rankJourney;
$("rewardsAvatarBtn").onclick=avatarEditor;
$("progressCompetitionBtn").onclick=()=>room?competitionHistory():roomDialog();
$("progressPointsBtn").onclick=()=>$("howBtn").click();

// V18: Weekly mystery. Only owner-private weekly records are changed. Puzzle
// answers are a casual game, not secure exam material or competitive XP.
let mysterySelection=null,mysteryViewKey="",mysterySubmitting=false,mysteryMarkupKey="";
function mysteryFeedback(message="",tone=""){
 const el=$("mysteryFeedback");el.textContent=message;el.hidden=!message;el.setAttribute("data-tone",tone);
}
function resetMystery(){
 mysterySelection=null;mysteryViewKey="";mysteryMarkupKey="";mysterySubmitting=false;
 $("mysteryNavDot").hidden=true;$("mysteryPreviewCount").textContent="0/7";$("mysteryPreviewStatus").textContent="First clue at 10%";$("mysteryPreviewFill").style.width="0%";
 $("mysteryAnswer").value="";$("mysteryStage").innerHTML="";$("mysteryChips").innerHTML="";$("mysteryNotebookBody").innerHTML="";$("mysteryAnswerForm").hidden=true;
 $("mysteryNotebook").open=false;mysteryFeedback();
}
function mysteryTiles(p,n,selection,state,practice=false){
 const board=p.format==="board";
 return CLUE_THRESHOLDS.map((threshold,i)=>{
  const unlocked=i<n,done=board&&state.correct.includes(i),selected=i===selection&&unlocked;
  const label=done?"✓":unlocked?(board?p.questions[i].value:i+1):"🔒";
  return '<button type="button" class="mystery-chip" data-clue="'+i+'" data-state="'+(done?"correct":unlocked?"open":"locked")+'" aria-pressed="'+selected+'" aria-label="'+esc((done?"Solved ":unlocked?"Open ":"Locked ")+(board?"tile ":"clue ")+(i+1)+", "+threshold+" percent workout completion"+(practice?", practice":""))+'" '+(unlocked?"":"disabled")+'><strong>'+label+'</strong><small>'+threshold+'%</small></button>';
 }).join("");
}
function mysteryArt(p,n){
 const order=[0,5,2,7,1,4,6,3],opened=n===7?8:n;
 return '<div class="mystery-art" aria-hidden="true"><span class="mystery-art-image">'+esc(p.art)+'</span><div class="mystery-art-tiles">'+Array.from({length:8},(_,i)=>'<span class="'+(order.indexOf(i)<opened?"revealed":"sealed")+'">'+(order.indexOf(i)<opened?"":"◈")+'</span>').join("")+'</div></div>';
}
function mysteryStage(p,n,selection,state){
 const board=p.format==="board";
 if(state.solved)return '<div class="mystery-victory"><span aria-hidden="true">✦</span><div><h3>Mystery solved!</h3><strong>'+esc(board?"Knowledge board cleared":p.answer)+'</strong><p>'+esc(p.explanation)+'</p></div></div>';
 if(!n)return '<div class="mystery-seal"><span aria-hidden="true">🔒</span><h3>Your mystery is sealed</h3><p>Reach 10% of your weekly workout target to reveal the first clue.</p></div>';
 if(board){
  const q=p.questions[selection],correct=state.correct.includes(selection);
  return '<div class="mystery-clue-heading"><strong>'+esc(q.category)+' · '+q.value+'</strong><span>'+state.correct.length+'/7 answered</span></div><h3>'+esc(q.question)+'</h3>'+(correct?'<p class="mystery-correct">✓ Correct: '+esc(q.answer)+'</p>':'<p class="mystery-hint">Answer with a word or short phrase. No fitness points are at stake.</p>');
 }
 const prompt=selection===null?0:selection;
 const visiblePrompt=p.format==="guess"&&p.question==="What am I?"&&n<2?"What could I be?":p.question;
 return '<div class="mystery-clue-heading"><strong>Clue '+(prompt+1)+' / 7</strong><span>'+CLUE_THRESHOLDS[prompt]+'% unlocked</span></div>'+(p.format==="visual"?mysteryArt(p,n):"")+'<h3>'+esc(visiblePrompt)+'</h3><p class="mystery-clue-text">'+esc(cluesFor(p)[prompt])+'</p>';
}
function renderMystery(w,wr,records){
 const p=mysteryForWeek(week),n=unlockedClues(wr.percent),state=mysteryState(w,p),board=p.format==="board",next=nextClue(wr.percent);
 const key=user.uid+"|"+week;
 if(mysteryViewKey!==key){mysteryViewKey=key;mysterySelection=null;mysteryMarkupKey="";mysterySubmitting=false;$("mysteryAnswer").value="";$("mysteryNotebook").open=false;mysteryFeedback();}
 if(n===0)mysterySelection=null;
 else if(mysterySelection===null||mysterySelection>=n){mysterySelection=board?(Array.from({length:n},(_,i)=>i).find(i=>!state.correct.includes(i))??0):n-1}
 const categoryVisible=n>=2||state.solved;
 $("mysteryPreviewCount").textContent=state.solved?"✓":n+"/7";
 $("mysteryPreviewStatus").textContent=state.solved?"Solved · "+n+"/7 unlocked":n===7?(board?"All tiles unlocked":"All clues unlocked"):n+" of 7 unlocked · next "+next+"%";
 $("mysteryPreviewFill").style.width=(100*n/7)+"%";
 $("mysteryPreview").setAttribute("data-state",state.solved?"solved":n?"open":"locked");
 $("mysteryNavDot").hidden=!n||state.solved||activePage==="mystery";
 $("mysteryWeekRange").textContent=formatDay(week)+" – "+formatDay(shiftDay(week,6))+" · ends Saturday (ET)";
 $("mysterySerial").textContent="WEEKLY MYSTERY · "+p.id;
 $("mysteryHeroIcon").textContent=categoryVisible?p.icon:"◈";
 $("mysteryTitle").textContent=categoryVisible?p.category:"Mystery sealed";
 $("mysterySubtitle").textContent=categoryVisible?p.difficulty+(board?" · seven question tiles":" · discover the answer"):"Category revealed at 25%";
 $("mysteryStateBadge").textContent=state.solved?"SOLVED":n?"IN PLAY":"LOCKED";
 $("mysteryStateBadge").setAttribute("data-state",state.solved?"solved":n?"open":"locked");
 $("mysteryUnlockCount").textContent=n+" / 7 "+(board&&categoryVisible?"tiles":"clues")+" unlocked";
 $("mysteryNext").textContent=next===null?"All unlocked": "Next at "+next+"%";
 $("mysteryTrackFill").style.width=wr.percent+"%";$("mysteryTrack").setAttribute("aria-valuenow",wr.percent);
 const markupKey=[key,n,mysterySelection,state.solved,state.correct.join(",")].join("|");
 if(mysteryMarkupKey!==markupKey){
  mysteryMarkupKey=markupKey;
  $("mysteryChips").innerHTML=mysteryTiles(p,n,mysterySelection,state);
  $("mysteryStage").innerHTML=mysteryStage(p,n,mysterySelection,state);
  $("mysteryNotebook").hidden=board||!n;
  $("mysteryNotebookCount").textContent=n+"/7";
  $("mysteryNotebookBody").innerHTML=board?"":cluesFor(p).slice(0,n).map((c,i)=>'<div><strong>'+Number(i+1)+'.</strong> '+esc(c)+'</div>').join("");
 }
 const canAnswer=n>0&&!state.solved&&(!board||!state.correct.includes(mysterySelection));
 $("mysteryAnswerForm").hidden=!canAnswer;
 $("mysterySubmit").disabled=mysterySubmitting||!canAnswer;
 $("mysterySubmit").textContent=mysterySubmitting?"Saving…":board?"Answer":"Solve";
 $("mysteryWorkoutBtn").textContent=n===7?"Back to workouts":"View workouts";
 const stats=mysteryStats(records);
 $("mysteryStats").textContent=stats.count+" solved · "+stats.categories+"/12 categories";
 const earned=stats.badges.filter(b=>b[3]),nextBadge=stats.badges.find(b=>!b[3]);
 $("mysteryBadgePreview").innerHTML=earned.length?earned.map(b=>'<span class="mystery-earned-badge" title="'+esc(b[2])+'">'+b[0]+' '+esc(b[1])+'</span>').join(""):'<span class="mystery-next-badge">🔒 '+esc(nextBadge?.[1]||"Detective")+' · '+esc(nextBadge?.[2]||"5 mysteries solved")+'</span>';
}
$("mysteryChips").addEventListener("click",e=>{
 const b=e.target.closest("[data-clue]");if(!b||!signedIn()||b.disabled||mysterySubmitting)return;
 const i=Number(b.dataset.clue),w=current(),wr=fairWeekResult(w,currentFrequency(w),approvedPlan());
 if(!Number.isInteger(i)||i<0||i>=unlockedClues(wr.percent))return;
 if(mysteryForWeek(week).format==="board"&&mysterySelection!==i){$("mysteryAnswer").value="";mysteryFeedback();}
 mysterySelection=i;renderMystery(w,wr,allWeeks());
});
$("mysteryWorkoutBtn").onclick=()=>navigatePage("home");
async function saveMysteryAnswer(input,index=mysterySelection){
 if(!writable())return null;
 const key=week,epoch=accountEpoch,p=mysteryForWeek(key),date=today;
 let result=null;
 const saved=await mutateWeek((w,latest)=>{
  if(key!==week||epoch!==accountEpoch)throw Error("A new week or account has started. Open your current mystery.");
  const percent=fairWeekResult(w,trainingDays(commitments[user.uid]?.days??w.trainingDays??latest.trainingDays),approvedPlan()).percent;
  result=submitMystery(w,p,percent,index,input,date);
  return result.record;
 },{publish:false,key});
 if(!saved||epoch!==accountEpoch||key!==week)return null;
 return result;
}
$("mysteryAnswerForm").onsubmit=async event=>{
 event.preventDefault();
 if(mysterySubmitting||!signedIn())return;
 const input=$("mysteryAnswer").value.trim();if(!input)return;
 const epoch=accountEpoch,key=week;
 mysterySubmitting=true;$("mysterySubmit").disabled=true;$("mysterySubmit").textContent="Saving…";mysteryFeedback();
 try{
  const answer=await saveMysteryAnswer(input);
  if(!answer||epoch!==accountEpoch||key!==week)return;
  if(answer.right){
   $("mysteryAnswer").value="";
   mysteryFeedback(answer.solved?"✦ Mystery complete! Your achievement has been saved.":"✓ Correct! Choose another unlocked tile.","correct");
   play(answer.solved?"quest":"goal");
   if(!answer.solved&&mysteryForWeek(week).format==="board"){mysterySelection=null;render()}
  }else mysteryFeedback("Not quite. Try another answer or unlock more clues.","retry");
 }catch(e){if(epoch===accountEpoch&&key===week)mysteryFeedback(e.message||"Could not save. Try again.","retry")}
 finally{if(epoch===accountEpoch&&key===week){mysterySubmitting=false;render()}}
};
function mysteryBadgesDialog(){
 if(!writable())return;
 const stats=mysteryStats(allWeeks());
 show("Mystery achievements",'<p class="form-note">'+stats.count+' mysteries solved · '+stats.categories+' of 12 categories · '+stats.best+' consecutive-week best. Separate from workout XP.</p><div class="mystery-badges-grid">'+stats.badges.map(b=>'<div class="mystery-badge-card '+(b[3]?"earned":"locked")+'"><span aria-hidden="true">'+(b[3]?b[0]:"🔒")+'</span><strong>'+esc(b[1])+'</strong><small>'+esc(b[2])+'</small>'+(b[3]?'<b>Earned</b>':"")+'</div>').join("")+'</div>',"mysteryBadges");
}
$("mysteryBadgesBtn").onclick=mysteryBadgesDialog;
function mysteryArchive(){
 if(!writable())return;
 const elapsed=Math.max(0,mysteryWeekNumber(week));
 if(!elapsed){show("Mystery archive",'<p class="form-note">This is the first mystery week. Previous mysteries will appear here after Saturday, ready for practice.</p>',"mysteryArchive");return}
 // Include every published week, newest first. Archive practice never counts
 // toward current competition, workout points, or earned mystery badges.
 const options=Array.from({length:elapsed},(_,i)=>{
  const key=shiftDay(week,-7*(i+1)),p=mysteryForWeek(key),solved=weeks[key]&&mysteryState(weeks[key],p).solved;
  return '<option value="'+key+'">'+esc(formatDay(key)+" – "+formatDay(shiftDay(key,6))+" · "+p.category+(solved?" ✓ solved":""))+'</option>';
 }).join("");
 show("Mystery archive",'<div class="stack"><p class="form-note">Revisit a past mystery with all clues unlocked. Practice does not change earned achievements or workout points.</p><label>Choose a previous week<select id="mysteryArchiveSelect">'+options+'</select></label><button type="button" class="button primary" id="mysteryArchiveOpen">Play archived mystery</button></div>',"mysteryArchive");
 $("mysteryArchiveOpen").onclick=()=>practiceMystery($("mysteryArchiveSelect").value);
}
$("mysteryArchiveBtn").onclick=mysteryArchive;
function practiceMystery(key){
 if(!writable()||key>=week||key<MYSTERY_EPOCH||weekStart(key)!==key)return;
 const p=mysteryForWeek(key),state={correct:[],solved:false},board=p.format==="board";
 let selected=0,feedback="";
 function draw(){
  const prior=weeks[key]&&mysteryState(weeks[key],p).solved;
  show(p.category+" · Practice",'<div class="mystery-practice"><div class="mystery-practice-head"><small>'+esc(formatDay(key)+" – "+formatDay(shiftDay(key,6)))+'</small><span>'+ (prior?"Previously solved":"Archive practice")+'</span></div><div class="mystery-chips" id="practiceMysteryChips">'+mysteryTiles(p,7,selected,state,true)+'</div><div class="mystery-stage">'+mysteryStage(p,7,selected,state)+'</div>'+(!state.solved&&(!board||!state.correct.includes(selected))?'<form id="practiceMysteryForm" class="mystery-answer-form"><input id="practiceMysteryInput" type="text" autocomplete="off" maxlength="160" required placeholder="Your answer" aria-label="Your practice answer"><button class="button primary" type="submit">Answer</button></form>':"")+(feedback?'<p role="status" class="mystery-feedback">'+esc(feedback)+'</p>':"")+(!board?'<details class="mystery-notebook"><summary>All clues</summary>'+cluesFor(p).map((c,i)=>'<p>'+Number(i+1)+'. '+esc(c)+'</p>').join("")+'</details>':"")+'<button type="button" class="button outline small" id="practiceMysteryBack">Back to archive</button></div>',"mysteryPractice");
  $("practiceMysteryBack").onclick=mysteryArchive;
  $("practiceMysteryChips").onclick=e=>{const b=e.target.closest("[data-clue]");if(!b)return;selected=Number(b.dataset.clue);feedback="";draw()};
  const form=$("practiceMysteryForm");
  if(form)form.onsubmit=e=>{
   e.preventDefault();if(!signedIn()||activeDialog!=="mysteryPractice"||state.solved)return;
   const val=$("practiceMysteryInput").value;
   if(answerMatches(val,board?p.questions[selected]:p)){
    if(board){if(!state.correct.includes(selected))state.correct.push(selected);state.solved=state.correct.length===7;selected=Array.from({length:7},(_,i)=>i).find(i=>!state.correct.includes(i))??selected}else state.solved=true;
    feedback=state.solved?"Practice solved!":"Correct! Next tile.";
   }else feedback="Not quite. Try another answer.";
   draw();
  };
 }
 draw();
}

// V19 — private side quests and version notices.
let sideSelected={},sideViewKey="",sidePending=false,sideRenderKey="",updateShownKey="",updateQueuedKey="",updateAutomatic=false;
const sidePageOpen=()=>navigatePage("side");
$("sideNav").onclick=sidePageOpen;$("sidePreview").onclick=sidePageOpen;$("sideRewardsBtn").onclick=sidePageOpen;
$("sideCreate").onclick=sideSetup;$("sideOptionsBtn").onclick=sideOptions;$("sideHistoryBtn").onclick=sideHistory;
function resetSide(){
 sideSelected={};sideViewKey="";sidePending=false;sideRenderKey="";$("sideQuestList").innerHTML="";$("sideBadges").innerHTML="";$("sidePreviewStatus").textContent="Optional challenges";$("sidePreviewCount").textContent="+";
 $("sidePreviewFill").style.width="0%";$("sideSummaryCount").textContent="0 / 3 locked";$("sidePreview").hidden=false;$("sideNav").hidden=false;
 updateAutomatic=false;updateShownKey="";updateQueuedKey="";if($("updateDialog").open)$("updateDialog").close();
}
const sideUnitLabel=q=>SIDE_UNITS[q.unit]||q.unit;
function sideStatusText(q){
 const t=sideStatus(q,today);
 return t==="retired"?"Ended for recovery":t==="complete"?"Complete":t==="ended"?"Schedule ended":q.scope==="daily"?"Locked today":"Weekly lock";
}
function sideCard(q){
 const p=sideProgress(q),status=sideStatus(q,today);
 const date=sideSelected[q.id]&&q.dates.includes(sideSelected[q.id])&&sideSelected[q.id]<=today?sideSelected[q.id]:(q.dates.includes(today)?today:[...q.dates].reverse().find(d=>d<today)||q.dates[0]);
 const canLog=!q.retired&&date<=today,amount=sideAmount(q,date);
 const e=esc(q.id),duration=q.scope==="daily"?"Daily":"Weekly";
 const dates=q.dates.map(d=>'<button type="button" class="side-day" data-side-id="'+e+'" data-side-action="date" data-date="'+d+'" data-state="'+(sideAmount(q,d)>=q.target?"done":d>today?"future":sideAmount(q,d)>0?"partial":"open")+'" aria-pressed="'+(d===date)+'" '+(d>today?'disabled':'')+'><strong>'+(sideAmount(q,d)>=q.target?"✓":d>today?"🔒":"•")+'</strong><small>'+esc(formatDay(d,{weekday:"short"}))+'</small></button>').join("");
 return '<article class="side-card panel" data-state="'+status+'"><div class="panel-head"><div><span class="side-kicker">'+duration+' quest · '+esc(q.group)+'</span><h2>'+esc(q.name)+'</h2></div><span class="side-lock">'+esc(sideStatusText(q))+'</span></div><div class="side-card-main"><div class="side-ring" style="--side-progress:'+p.percent+'%" role="progressbar" aria-label="'+esc(q.name+' total progress')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p.percent+'"><span><strong>'+p.percent+'%</strong><small>'+p.completed+'/'+q.dates.length+' days</small></span></div><div class="side-amount"><span>Total</span><strong>'+fmt(p.done)+' / '+fmt(p.total)+'</strong><small>'+esc(sideUnitLabel(q))+' · '+fmt(q.target)+' per planned day</small><span class="side-today">'+esc(date===today?"Today":formatDay(date,{weekday:"short",month:"short",day:"numeric"}))+' · '+fmt(amount)+' / '+fmt(q.target)+'</span></div></div><div class="side-days">'+dates+'</div>'+
 (canLog?'<div class="side-controls"><button type="button" data-side-action="minus" data-side-id="'+e+'" data-date="'+date+'" aria-label="Subtract '+q.step+' '+esc(sideUnitLabel(q))+'" '+(!amount?'disabled':'')+'>−</button><button type="button" data-side-action="interval" data-side-id="'+e+'" aria-label="Edit quick-add amount" '+(today>sideLockEnd(q)?'disabled':'')+'>'+fmt(q.step)+' ▾</button><button type="button" data-side-action="plus" data-side-id="'+e+'" data-date="'+date+'" aria-label="Add '+q.step+' '+esc(sideUnitLabel(q))+'" '+(amount>=q.target?'disabled':'')+'>+</button><button type="button" class="side-check" data-side-action="check" data-side-id="'+e+'" data-date="'+date+'" aria-pressed="'+(amount>=q.target)+'">'+(amount>=q.target?"✓ Undo":"Check")+'</button></div><div class="side-footer"><button class="text-btn" data-side-action="set" type="button" data-side-id="'+e+'" data-date="'+date+'">Edit logged amount</button>'+(!p.complete&&status==="active"?'<button class="text-btn" data-side-action="retire" type="button" data-side-id="'+e+'">End for recovery</button>':"")+'</div>':q.retired?'<p class="side-note">Logs preserved. No penalty for stopping.</p>':'<p class="side-note">Next planned day: '+esc(formatDay(date,{weekday:"long",month:"short",day:"numeric"}))+'</p>')+'</article>';
}
function renderSide(w,records){
 const key=user.uid+"|"+week;
 if(sideViewKey!==key){sideViewKey=key;sideSelected={};sidePending=false;sideRenderKey=""}
 const list=sideQuests(w),active=activeSideCount(w,today),live=list.filter(q=>!q.retired&&today<=sideLockEnd(q)),stats=sideStats(records);
 const avg=live.length?Math.round(live.reduce((a,q)=>a+sideProgress(q).percent,0)/live.length):0;
 const shortcut=profile.sideQuestShortcut!==false;
 $("sidePreview").hidden=!shortcut;$("sideNav").hidden=!shortcut;
 $("sidePreviewCount").textContent=live.length?avg+"%":"+";
 $("sidePreviewStatus").textContent=live.length?live.length+" locked · "+live.filter(q=>sideProgress(q).complete).length+" done":"Optional challenges";
 $("sidePreviewFill").style.width=avg+"%";$("sideWeekRange").textContent=formatDay(week)+" – "+formatDay(shiftDay(week,6))+" · ET";
 $("sideSummaryCount").textContent=active+" / "+SIDE_MAX_ACTIVE+" locked";$("sideCreate").disabled=active>=SIDE_MAX_ACTIVE||sidePending;
 const sort=(a,b)=>Number(sideStatus(a,today)!=="active")-Number(sideStatus(b,today)!=="active")||String(b.created).localeCompare(String(a.created));
 const signature=JSON.stringify([key,today,list,sideSelected,sidePending]);
 if(signature!==sideRenderKey){
  sideRenderKey=signature;
  $("sideQuestList").innerHTML=list.length?([...list].filter(q=>!q.retired&&today<=sideLockEnd(q)).sort(sort).map(sideCard).join("")||'<article class="panel side-empty"><h2>No current quests</h2><p>Choose your next optional challenge.</p></article>')+(list.some(q=>q.retired||today>sideLockEnd(q))?'<details class="side-past"><summary>Earlier challenges this week</summary>'+list.filter(q=>q.retired||today>sideLockEnd(q)).sort(sort).map(sideCard).join("")+'</details>':""):'<article class="panel side-empty"><span aria-hidden="true">⚔</span><h2>No side quests yet</h2><p>Pick an activity, a comfortable target, and the days you want to commit to.</p><button id="sideEmptyCreate" class="button primary" type="button">Choose a challenge</button></article>';
  if(!list.length)$("sideEmptyCreate").onclick=sideSetup;
 }
 $("sideStats").textContent=stats.count+" completed · "+stats.days+" planned days";
 $("sideBadges").innerHTML=stats.badges.filter(b=>b[3]).map(b=>'<span class="mystery-earned-badge" title="'+esc(b[2])+'">'+b[0]+' '+esc(b[1])+'</span>').join("")||'<span class="mystery-next-badge">🔒 First side quest · complete 1 quest</span>';
}
async function saveSide(raw,questId=id()){
 if(!writable())return null;
 const key=week,date=today,epoch=accountEpoch;
 return mutateWeek(w=>{if(key!==week||date!==today||epoch!==accountEpoch)throw Error("The day or account changed. Reopen setup.");return addSideQuest(w,raw,date,questId)},{publish:false,key});
}
async function saveSideAction(questId,date,action,value){
 if(!writable())return null;
 const key=week,now=today,epoch=accountEpoch;
 return mutateWeek(w=>{if(key!==week||epoch!==accountEpoch)throw Error("The week or account changed.");return changeSideQuest(w,questId,date,action,value,now)},{publish:false,key});
}
$("sideQuestList").addEventListener("click",async e=>{
 const b=e.target.closest("[data-side-action]");if(!b||b.disabled||sidePending||!signedIn())return;
 const {sideAction:action,sideId:qId,date}=b.dataset,q=sideQuests(current()).find(q=>q.id===qId);if(!q)return;
 if(action==="date"){sideSelected[qId]=date;render();return}
 if(action==="interval"||action==="set"){sideAmountDialog(q,date,action);return}
 if(action==="retire"){sideEndDialog(q);return}
 sidePending=true;b.disabled=true;
 try{
  const before=sideProgress(q).complete,saved=await saveSideAction(qId,date,action);
  if(saved){const after=sideProgress(sideQuests(saved.next).find(x=>x.id===qId)).complete;if(!before&&after){play("quest");toast("✦ Side quest complete! Achievement earned.")}}
 }catch(err){toast(err.message||"Could not save.")}
 finally{sidePending=false;render()}
});
function sideAmountDialog(q,date,action){
 const interval=action==="interval";
 show(interval?"Quick-add interval":"Edit logged amount",'<form class="stack" id="sideAmountForm"><p class="form-note">'+esc(q.name)+(interval?" · this changes only your logging buttons, never the locked target.":" · record what you actually completed on "+formatDay(date)+".")+'</p><label>'+ (interval?"Amount per tap":"Completed amount")+'<input id="sideAmountInput" type="number" inputmode="numeric" min="'+(interval?1:0)+'" max="'+q.target+'" step="1" value="'+(interval?q.step:sideAmount(q,date))+'" required></label><button class="button primary" type="submit">Save</button></form>',"sideAmount");
 $("sideAmountForm").onsubmit=async e=>{e.preventDefault();try{if(await saveSideAction(q.id,date,action,Number($("sideAmountInput").value))){close();toast("Saved.")}}catch(err){toast(err.message)}};
}
function sideEndDialog(q){
 show("End for recovery?",'<p class="form-note">End '+esc(q.name)+' now. Your logged activity remains in history, but the incomplete challenge will no longer count toward side quest achievements. Your fitness score and health bar are unchanged.</p><button id="sideEndConfirm" type="button" class="button primary">End challenge</button><button id="sideEndCancel" type="button" class="button outline">Keep challenge</button>',"sideEnd");
 $("sideEndCancel").onclick=close;$("sideEndConfirm").onclick=async()=>{try{if(await saveSideAction(q.id,today,"retire")){close();toast("Challenge ended. Recovery comes first.")}}catch(err){toast(err.message)}};
}
function sideSetup(){
 if(!writable())return;
 if(activeSideCount(current(),today)>=SIDE_MAX_ACTIVE){toast("You already have 3 locked quests.");return}
 const todayAtOpen=today,key=week,epoch=accountEpoch;
 const days=weekDays(week).filter(d=>d>=today);
 const options=SIDE_GROUPS.map(g=>'<optgroup label="'+esc(g)+'">'+SIDE_CATALOG.filter(x=>x.group===g).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join("")+'</optgroup>').join("")+'<option value="custom">Custom challenge</option>';
 show("Choose a side quest",'<form id="sideSetupForm" class="stack side-setup"><label>Exercise<select id="sideExercise">'+options+'</select></label><div id="sideCustom" class="form-grid" hidden><label>Challenge name<input id="sideCustomName" maxlength="60" placeholder="My challenge"></label><label>Unit<select id="sideCustomUnit">'+Object.entries(SIDE_UNITS).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("")+'</select></label></div><div class="side-segments" role="group" aria-label="Lock duration"><button type="button" id="sideDaily" aria-pressed="true">Today</button><button type="button" id="sideWeekly" aria-pressed="false">This week</button></div><div id="sideSchedule" hidden><label>Choose workout days</label><div class="side-date-choices">'+days.map(d=>'<label><input type="checkbox" data-side-plan-day value="'+d+'"><span>'+esc(formatDay(d,{weekday:"short"}))+'</span></label>').join("")+'</div><p class="form-note" id="sideScheduleNote"></p></div><div class="form-grid"><label>Target per planned day <span id="sideUnit">reps</span><input id="sideTarget" type="number" min="1" max="10000" step="1" inputmode="numeric" placeholder="Your comfortable amount" required></label><label>Quick-add per tap<input id="sideStep" type="number" min="1" max="10000" step="1" inputmode="numeric" required value="5"></label></div><div class="side-total" id="sideSetupTotal">Enter a target</div><details class="side-recommend"><summary>Personalize my recommendation <span>Optional</span></summary><p class="form-note">Age, height and weight are context only; they do not reliably predict exercise capacity. These details are not stored. Suggestions use recent comfortable activity.</p><div class="form-grid side-demographics"><label>Age (years)<input id="sideAge" type="number" inputmode="numeric" min="1" max="120" placeholder="Optional"></label><label>Weight<input id="sideWeight" type="number" inputmode="decimal" step="any" min="1" placeholder="Optional"></label><label>Height<input id="sideHeight" type="number" inputmode="decimal" step="any" min="1" placeholder="Optional"></label><label>Units<select id="sideMeasure"><option>lb / inches</option><option>kg / cm</option></select></label></div><label>Exercise experience<select id="sideExperience"><option value="beginner">New / returning</option><option value="regular">Regular</option><option value="advanced">Experienced</option></select></label><div class="form-grid"><label>Recent comfortable total in one session <span id="sideCapacityUnit">reps</span><input id="sideCapacity" type="number" min="0" max="10000" step="1" inputmode="numeric" placeholder="No max-effort test"></label><label>Amount already in today’s main workout<input id="sideAlready" type="number" min="0" max="10000" step="1" inputmode="numeric" value="0"></label></div><label class="side-checkbox"><input type="checkbox" id="sideLimit"> Pain, injury, medical restriction, or unsure about safety</label><button id="sideSuggest" type="button" class="button outline">Suggest a target</button><div id="sideSuggestion" class="side-suggestion" role="status"></div><p class="form-note">General guidance: <a href="https://www.cdc.gov/healthy-weight-growth/physical-activity/getting-started.html" target="_blank" rel="noopener noreferrer">CDC</a> · <a href="https://www.mayoclinic.org/healthy-lifestyle/fitness/basics/strength-training/hlv-20049447" target="_blank" rel="noopener noreferrer">Mayo Clinic</a>. Rest the same muscle group between strength sessions.</p></details><p class="side-note">Locking protects your chosen target and days until the commitment ends. You can correct logs, change the quick-add amount, or end for recovery. No missed-day makeup is required.</p><label class="side-checkbox"><input id="sideConfirm" type="checkbox" required> I chose a comfortable target that fits my current routine and recovery.</label><button id="sideLockBtn" type="submit" class="button primary">Lock this quest</button></form>',"sideSetup");
 let scope="daily",recommendation=null;
 const cat=()=>sideExercise($("sideExercise").value),unit=()=>cat().id==="custom"?$("sideCustomUnit").value:cat().unit;
 const dayInputs=()=>[...body.querySelectorAll("[data-side-plan-day]")];
 const selectedDays=()=>scope==="daily"?[todayAtOpen]:dayInputs().filter(e=>e.checked).map(e=>e.value);
 const setDates=dates=>dayInputs().forEach(e=>e.checked=dates.includes(e.value));
 const updateTotal=()=>{
  const n=Number($("sideTarget").value),dates=selectedDays();
  $("sideSetupTotal").textContent=n>0&&dates.length?fmt(n*dates.length)+" "+SIDE_UNITS[unit()]+" total · "+dates.length+" planned day"+(dates.length===1?"":"s"):"Enter a target and choose days";
  const d=dates.sort(),consecutive=d.some((x,i)=>i&&shiftDay(d[i-1],1)===x);
  $("sideScheduleNote").textContent=(cat().kind==="strength"||cat().kind==="impact")&&consecutive?"Consecutive strenuous sessions may limit recovery. Consider spacing the days.":"Choose days that fit your existing workout and recovery.";
 };
 const resetSuggestion=()=>{recommendation=null;$("sideSuggestion").innerHTML=""};
 const setScope=value=>{scope=value;$("sideDaily").setAttribute("aria-pressed",String(scope==="daily"));$("sideWeekly").setAttribute("aria-pressed",String(scope==="weekly"));$("sideSchedule").hidden=scope==="daily";if(scope==="weekly"&&!selectedDays().length)setDates(suggestedDates(todayAtOpen,cat().kind,cat().kind==="gentle"?5:2));updateTotal()};
 const refreshExercise=()=>{
  $("sideCustom").hidden=cat().id!=="custom";$("sideCustomName").required=cat().id==="custom";
  $("sideUnit").textContent=SIDE_UNITS[unit()];$("sideCapacityUnit").textContent=SIDE_UNITS[unit()];
  $("sideStep").value=cat().step;$("sideCapacity").value="";$("sideAlready").value="0";$("sideTarget").value="";resetSuggestion();
  // Pre-fill matching planned exercise where recognizable; user may correct it.
  const norm=v=>String(v).toLowerCase().replace(/[^a-z]/g,"");
  const match=dayEntry(current(),today).plan?.find(g=>norm(g.name)===norm(cat().name)&&g.unit===unit());
  if(match)$("sideAlready").value=match.target;
  setDates(suggestedDates(todayAtOpen,cat().kind,cat().kind==="gentle"?5:2));updateTotal()
 };
 $("sideDaily").onclick=()=>setScope("daily");$("sideWeekly").onclick=()=>setScope("weekly");
 $("sideExercise").onchange=refreshExercise;$("sideCustomUnit").onchange=refreshExercise;
 $("sideTarget").oninput=updateTotal;dayInputs().forEach(e=>e.onchange=updateTotal);
 ["sideAge","sideWeight","sideHeight","sideMeasure","sideExperience","sideCapacity","sideAlready","sideLimit"].forEach(k=>$(k).onchange=resetSuggestion);
 $("sideSuggest").onclick=()=>{
  recommendation=sideRecommendation({age:$("sideAge").value,capacity:$("sideCapacity").value,already:$("sideAlready").value,experience:$("sideExperience").value,limited:$("sideLimit").checked,exercise:cat().id});
  $("sideSuggestion").innerHTML='<p>'+esc(recommendation.message)+'</p>'+(recommendation.ok?'<div class="side-suggestion-actions"><button type="button" class="button outline small" id="sideLight">Light · '+recommendation.light+' '+SIDE_UNITS[unit()]+'</button><button type="button" class="button outline small" id="sideModerate">Comfortable · '+recommendation.moderate+' '+SIDE_UNITS[unit()]+'</button></div>':"");
  if(recommendation.ok){const use=amount=>{$("sideTarget").value=amount;setDates(suggestedDates(todayAtOpen,cat().kind,recommendation.days));updateTotal()};$("sideLight").onclick=()=>use(recommendation.light);$("sideModerate").onclick=()=>use(recommendation.moderate)}
 };
 $("sideSetupForm").onsubmit=async e=>{
  e.preventDefault();if(today!==todayAtOpen||week!==key||epoch!==accountEpoch){toast("The day or account changed. Reopen setup.");close();return}
  if(!$("sideConfirm").checked)return;
  const raw={exercise:cat().id,name:$("sideCustomName").value,unit:unit(),scope,dates:selectedDays(),target:Number($("sideTarget").value),step:Number($("sideStep").value)};
  if($("sideLimit").checked){toast("For safety, do not lock an exercise while reporting pain, injury, or uncertainty. Choose an appropriate activity with professional guidance.");return}
  $("sideLockBtn").disabled=true;
  try{if(await saveSide(raw)){close();toast("Side quest locked!");play("goal")}}catch(err){toast(err.message||"Could not save challenge.");$("sideLockBtn").disabled=false}
 };
 refreshExercise();
}
function sideOptions(){
 if(!writable())return;
 show("Side quest options",'<p class="form-note">Side quests are optional and private. You can hide their home shortcut and navigation tab; the Rewards page always provides access.</p><label class="side-checkbox"><input id="sideShortcutToggle" type="checkbox" '+(profile.sideQuestShortcut!==false?"checked":"")+'> Show Side Quests on home and navigation</label><button id="sideOptionsSave" class="button primary" type="button">Save preference</button>',"sideOptions");
 $("sideOptionsSave").onclick=async()=>{if(await saveProfile({...profile,sideQuestShortcut:$("sideShortcutToggle").checked})){close();toast("Preference saved.")}};
}
function sideHistory(){
 if(!writable())return;
 const stats=sideStats(allWeeks()),history=Object.values(allWeeks()).flatMap(w=>sideQuests(w).map(q=>({...q,week:w.week}))).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
 show("Side Quest history",'<p class="form-note">'+stats.count+' completed · '+stats.days+' planned days · '+stats.categories+' categories. Separate from fitness XP.</p><div class="mystery-badges-grid">'+stats.badges.map(b=>'<div class="mystery-badge-card '+(b[3]?"earned":"locked")+'"><span>'+(b[3]?b[0]:"🔒")+'</span><strong>'+esc(b[1])+'</strong><small>'+esc(b[2])+'</small></div>').join("")+'</div><details class="side-history" open><summary>Recent challenges</summary>'+(history.length?history.slice(0,30).map(q=>{const p=sideProgress(q);return '<div class="side-history-row"><div><strong>'+esc(q.name)+'</strong><small>'+esc(formatDay(q.created))+' · '+esc(sideStatusText(q))+'</small></div><strong>'+p.percent+'%</strong></div>'}).join(""):'<p class="form-note">No challenges yet.</p>')+'</details>',"sideHistory");
}
// One automatic notice per version and verified account, not on every workout.
function showUpdateNotes(automatic=false){
 if(!signedIn())return;
 if(!automatic&&dialog.open)close();
 const key=user.uid+"|"+APP_UPDATE_VERSION;
 if(automatic){if(updateShownKey===key||Number(profile.lastSeenUpdate||0)>=APP_UPDATE_VERSION||dialog.open||$("victoryDialog").open||$("updateDialog").open)return;updateShownKey=key}
 updateAutomatic=automatic||Number(profile.lastSeenUpdate||0)<APP_UPDATE_VERSION;
 const notes=automatic?UPDATE_NOTES.slice(0,1):UPDATE_NOTES;
 $("updateTitle").textContent=automatic?"What's new in V"+APP_UPDATE_VERSION:"Health Quest updates";
 $("updateBody").innerHTML=notes.map(v=>'<section class="update-release"><div class="update-version-mark">V'+v.version+'</div><div><h3>'+esc(v.title)+'</h3><ul>'+v.items.map(i=>'<li>'+esc(i)+'</li>').join("")+'</ul></div></section>').join("");
 $("updateDone").textContent=automatic?"Let's go":"Done";
 if(!$("updateDialog").open)$("updateDialog").showModal();
}
function maybeShowUpdate(){
 if(!signedIn()||Number(profile.lastSeenUpdate||0)>=APP_UPDATE_VERSION||updateShownKey===user.uid+"|"+APP_UPDATE_VERSION)return;
 const epoch=accountEpoch,key=user.uid+"|"+APP_UPDATE_VERSION;
 if(updateQueuedKey===key)return;updateQueuedKey=key;
 setTimeout(()=>{if(updateQueuedKey===key)updateQueuedKey="";if(epoch===accountEpoch&&signedIn())showUpdateNotes(true)},350);
}
function dismissUpdate(){
 if($("updateDialog").open)$("updateDialog").close();
}
dialog.addEventListener("close",()=>{if(signedIn())maybeShowUpdate()});
$("updateClose").onclick=dismissUpdate;$("updateDone").onclick=dismissUpdate;
$("updateDialog").addEventListener("close",()=>{
 if(updateAutomatic&&signedIn()){
  updateAutomatic=false;
  if(Number(profile.lastSeenUpdate||0)<APP_UPDATE_VERSION)void saveProfile({...profile,lastSeenUpdate:APP_UPDATE_VERSION});
 }
});

// V20: merchant-independent private nutrition log. No calories as a score,
// challenge, budget, red/green judgment, or effect on fitness/mystery rewards.
let nutritionDate="",nutritionLastToday="",nutritionOwner="",nutritionRenderKey="",nutritionSearchAbort=null,nutritionRequest=0;
const nutritionOpen=()=>navigatePage("nutrition");
$("nutritionNav").onclick=nutritionOpen;$("nutritionPreview").onclick=nutritionOpen;$("nutritionRewardsBtn").onclick=nutritionOpen;
$("nutritionOptions").onclick=nutritionOptions;$("nutritionAdd").onclick=()=>foodSearchDialog(nutritionDate||today);
$("nutritionHistory").onclick=nutritionHistory;$("nutritionRepeat").onclick=()=>repeatMealDialog(nutritionDate||today);
const nutrientMeta=k=>NUTRIENTS.find(x=>x[0]===k);
function nutrientNumber(x,k){if(x===null||x===undefined)return "—";const decimals=k==="kcal"||["sodium","potassium","calcium","vitA"].includes(k)?0:1;return Number(x).toLocaleString("en-US",{maximumFractionDigits:decimals})}
function totalLabel(t,k){
 if(!t||!t.known)return "—";
 return nutrientNumber(t.value,k)+(t.known<t.total?"*":"");
}
function resetNutrition(){
 nutritionSearchAbort?.abort();nutritionSearchAbort=null;nutritionRequest++;nutritionDate="";nutritionOwner="";nutritionLastToday="";nutritionRenderKey="";$("nutritionAdvanced").open=false;
 $("nutritionSummary").innerHTML="";$("nutritionMicros").innerHTML="";$("nutritionMealList").innerHTML="";$("nutritionEntryCount").textContent="0 entries";$("nutritionKnownLabel").textContent="";$("nutritionPreview").hidden=true;$("nutritionNav").hidden=false;
}
function renderNutrition(records){
 if(nutritionOwner!==user.uid){nutritionOwner=user.uid;nutritionDate=today;nutritionLastToday=today;nutritionRenderKey="";$("nutritionAdvanced").open=false}
 if(!nutritionDate||nutritionDate>today||nutritionDate===nutritionLastToday&&today!==nutritionLastToday)nutritionDate=today;
 nutritionLastToday=today;
 $("nutritionNav").hidden=profile.nutritionNavVisible===false;
 $("nutritionPreview").hidden=profile.nutritionHomeShortcut!==true;
 const date=nutritionDate,entries=foodEntries(records[weekStart(date)],date),totals=nutritionTotals(entries);
 $("nutritionDayLabel").textContent=date===today?"Today":formatDay(date,{weekday:"long"});
 $("nutritionDayDate").textContent=formatDay(date,{month:"short",day:"numeric",year:"numeric"});
 $("nutritionDateInput").value=date;$("nutritionDateInput").max=today;
 $("nutritionNext").disabled=date>=today;$("nutritionToday").disabled=date===today;$("nutritionToday").hidden=date===today;
 const signature=JSON.stringify([date,entries]);if(signature===nutritionRenderKey)return;nutritionRenderKey=signature;
 $("nutritionEntryCount").textContent=entries.length+" "+(entries.length===1?"entry":"entries");
 $("nutritionSummary").innerHTML= '<div class="nutrition-calories"><small>Calories logged</small><strong>'+totalLabel(totals.kcal,"kcal")+'</strong><span>kcal</span></div><div class="nutrition-macros">'+[["protein","Protein"],["carbs","Carbs"],["fat","Fat"]].map(([k,label])=>'<div class="nutrition-macro" data-nutrient="'+k+'"><div class="nutrition-ring"><strong>'+totalLabel(totals[k],k)+'</strong><span>g</span></div><small>'+label+'</small></div>').join("")+'</div>' +(["kcal","protein","carbs","fat"].some(k=>totals[k].known>0&&totals[k].known<totals[k].total)?'<small class="nutrition-partial-note">* Partial total; some entries have unknown values.</small>':"");
 $("nutritionKnownLabel").textContent=entries.length?NUTRIENTS.filter(([k])=>totals[k].known>0).length+" reported":"No entries";
 $("nutritionMicros").innerHTML=NUTRIENTS.slice(4).map(([k,label,unit])=>'<div class="nutrition-nutrient-row"><span>'+esc(label)+'</span><strong>'+totalLabel(totals[k],k)+(totals[k].known?" "+esc(unit):"")+'</strong></div>').join("")+'<p class="form-note">— Not reported. * Partial totals: one or more entries have unknown values.</p>';
 $("nutritionMealList").innerHTML=entries.length?MEALS.map(meal=>{
  const list=entries.filter(e=>e.meal===meal);if(!list.length)return "";
  const mt=nutritionTotals(list);
  return '<div class="nutrition-meal-group"><div class="nutrition-meal-heading"><h3>'+esc(meal)+'</h3><small>'+totalLabel(mt.kcal,"kcal")+(mt.kcal.known?" kcal":"")+'</small></div>'+list.map(entry=>{
   const n=entryNutrients(entry);
   const amount=Number(entry.amount).toLocaleString("en-US",{maximumFractionDigits:2})+(entry.basis==="100g"?" g":entry.amount===1?" serving":" servings");
   return '<button type="button" class="nutrition-food-row" data-food-id="'+esc(entry.id)+'" aria-label="Edit '+esc(entry.name)+'"><div><strong>'+esc(entry.name)+'</strong><small>'+esc(amount)+' · '+esc(entry.source==="USDA FoodData Central"?"USDA":entry.source==="Offline reference estimate"?"Estimate":"Manual")+'</small></div><span>'+nutrientNumber(n.kcal,"kcal")+(n.kcal===null?"":" kcal")+'</span><span aria-hidden="true">›</span></button>';
  }).join("")+'</div>';
 }).join(""):'<div class="nutrition-empty"><h3>No foods logged yet</h3><p>Tap Log food to begin.</p></div>';

}
function setNutritionDate(date){
 if(!signedIn()||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today)return;
 const d=new Date(date+"T12:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return;
 nutritionDate=date;render();
}
$("nutritionPrev").onclick=()=>setNutritionDate(shiftDay(nutritionDate||today,-1));
$("nutritionNext").onclick=()=>setNutritionDate(shiftDay(nutritionDate||today,1));
$("nutritionToday").onclick=()=>setNutritionDate(today);
$("nutritionDateInput").onchange=e=>setNutritionDate(e.target.value);
$("nutritionMealList").addEventListener("click",e=>{
 const b=e.target.closest("[data-food-id]");if(!b||!signedIn())return;
 const date=nutritionDate||today,entry=foodEntries(allWeeks()[weekStart(date)],date).find(x=>x.id===b.dataset.foodId);
 if(entry)foodEntryDialog(date,entry,true);
});
async function saveNutritionEntry(date,raw,entryId=id(),editing=false){
 if(!writable())return null;const epoch=accountEpoch;
 return mutateWeek(w=>{if(epoch!==accountEpoch)throw Error("Account changed.");return saveFood(w,date,today,raw,entryId,editing)},{publish:false,key:weekStart(date)});
}
async function deleteNutritionEntry(date,entryId){
 if(!writable())return null;const epoch=accountEpoch;
 return mutateWeek(w=>{if(epoch!==accountEpoch)throw Error("Account changed.");return removeFood(w,date,today,entryId)},{publish:false,key:weekStart(date)});
}
function portionText(e){
 return Number(e.amount).toLocaleString("en-US",{maximumFractionDigits:2})+(e.basis==="100g"?" g":e.amount===1?" serving":" servings");
}
function foodSearchDialog(date){
 if(!writable()||date>today)return;
 nutritionSearchAbort?.abort();const epoch=accountEpoch;
 const recent=recentFoods(allWeeks(),date);
 let candidates=[],online=false,busy=false;
 show("Log food",'<div class="stack nutrition-search"><label class="sr-only" for="foodQuery">Search food</label><input id="foodQuery" type="search" placeholder="Search food (e.g. chicken or rice)" maxlength="100" autocomplete="off"><p id="foodSearchNote" class="form-note"></p><div id="foodSearchResults" class="nutrition-search-results"></div><div class="nutrition-more-search"><button id="foodOnlineSearch" class="text-btn" type="button">Search more foods (USDA)</button><button id="foodManual" class="text-btn" type="button">Enter nutrition label</button></div><p class="form-note">Online search sends your search terms to USDA (limited public lookup).</p></div>',"foodSearch");
 const display=list=>{
  candidates=list;
  $("foodSearchResults").innerHTML=list.length?list.map((f,i)=>{
   const isRecent=f.recent===true,portion=isRecent?f.amount:f.portion||100,n=entryNutrients({...f,amount:portion});
   const info=isRecent?portionText(f)+" · "+f.meal:portion+" g reference · "+(online?"USDA":"Estimate");
   return '<div class="nutrition-result-wrap"><button type="button" class="nutrition-search-result" data-food-index="'+i+'"><span><strong>'+esc(f.name)+'</strong><small>'+esc(info)+'</small></span><span>'+nutrientNumber(n.kcal,"kcal")+(n.kcal===null?"":" kcal")+'</span><span aria-hidden="true">›</span></button>'+(isRecent?'<button class="nutrition-quick-add" type="button" data-quick-index="'+i+'" aria-label="Log '+esc(f.name)+', '+esc(portionText(f))+', '+esc(f.meal)+'">+</button>':"")+'</div>';
  }).join(""):'<p class="form-note">No matching food. Search USDA or enter a label below.</p>';
 };
 const local=()=>{
  nutritionSearchAbort?.abort();nutritionRequest++;online=false;$("foodOnlineSearch").disabled=false;
  const q=$("foodQuery").value.trim();
  const library=searchFoods(q,"All",q?30:8);
  const saved=recent.filter(f=>!q||f.name.toLowerCase().includes(q.toLowerCase())).map(f=>({...f,recent:true}));
  display([...saved,...library]);$("foodSearchNote").textContent=q?"Choose a match":saved.length?"Frequently logged · tap + to repeat the same portion and meal":"Common foods";
 };
 $("foodQuery").oninput=local;
 $("foodManual").onclick=()=>{nutritionSearchAbort?.abort();nutritionRequest++;foodEntryDialog(date,{name:$("foodQuery").value,nutrients:{},basis:"serving",source:"Manual label or estimate",amount:1,meal:"Other"},false)};
 $("foodSearchResults").onclick=async e=>{
  if(epoch!==accountEpoch||busy)return;
  const quick=e.target.closest("[data-quick-index]"),b=e.target.closest("[data-food-index]");
  const found=candidates[Number(quick?.dataset.quickIndex??b?.dataset.foodIndex)];if(!found)return;
  nutritionSearchAbort?.abort();nutritionRequest++;
  if(quick&&found.recent){
   busy=true;quick.disabled=true;
   try{if(await saveNutritionEntry(date,found)){if(epoch===accountEpoch&&activeDialog==="foodSearch"&&dialog.open)close();toast("Food logged. Tap its meal entry to edit or remove.")}}
   catch(err){toast(err.message||"Unable to save food.")}
   finally{busy=false;quick.disabled=false}
  }else foodEntryDialog(date,{...found,amount:found.recent?found.amount:found.portion||100,meal:found.recent?found.meal:"Other"},false);
 };
 $("foodOnlineSearch").onclick=async()=>{
  const query=$("foodQuery").value.trim();if(query.length<2){$("foodSearchNote").textContent="Type at least two characters first.";return}
  nutritionSearchAbort?.abort();const controller=new AbortController();nutritionSearchAbort=controller;const request=++nutritionRequest;
  $("foodOnlineSearch").disabled=true;$("foodSearchNote").textContent="Searching USDA…";
  const timer=setTimeout(()=>controller.abort(),12000);
  const alive=()=>epoch===accountEpoch&&request===nutritionRequest&&activeDialog==="foodSearch"&&dialog.open;
  try{const list=await searchUSDA(query,controller.signal);if(!alive())return;online=true;display(list);$("foodSearchNote").textContent=list.length+" USDA matches";}
  catch(err){if(alive())$("foodSearchNote").textContent=err.name==="AbortError"?"Lookup timed out. Try offline search.":err.message||"Online lookup unavailable."}
  finally{clearTimeout(timer);if(alive())$("foodOnlineSearch").disabled=false}
 };
 local();
}
function foodEntryDialog(date,raw,editing){
 if(!writable())return;
 const epoch=accountEpoch,entryId=editing?raw.id:id(),initial=normalizeNutrients(raw.nutrients);
 const source=raw.source||"Manual label or estimate",basis=raw.basis==="serving"?"serving":"100g";
 const field=([k,label,unit])=>'<label>'+esc(label)+' <small>'+esc(unit)+'</small><input type="number" data-nutrient-key="'+k+'" min="0" max="10000000" step="any" inputmode="decimal" placeholder="Unknown" value="'+(initial[k]===null?"":initial[k])+'"></label>';
 const manual=source==="Manual label or estimate",ref=raw.portion||raw.amount||1;
 const preset=portionChoices(basis,ref);
 show(editing?"Edit food":manual?"Enter food":"Add food",'<form id="foodEntryForm" class="stack nutrition-entry-form">'+(!manual?'<h3 class="food-selected-name">'+esc(raw.name)+'</h3>':"")+'<label>Meal<select id="foodMeal">'+MEALS.map(m=>'<option '+(m===(raw.meal||"Other")?"selected":"")+'>'+esc(m)+'</option>').join("")+'</select></label><div id="foodPortionPreview" class="food-portion-preview" aria-live="polite"></div><label id="foodAmountLabel">Portion amount<input id="foodAmount" type="number" step="any" min="0.01" max="'+(basis==="100g"?10000:100)+'" inputmode="decimal" required value="'+esc(raw.amount||1)+'"></label><div id="foodPortionChoices" class="food-portion-choices">'+preset.map(p=>'<button type="button" class="button outline small" data-portion="'+p.amount+'">'+({0.5:"½",1:"1",1.5:"1½",2:"2"}[p.mult])+'×<small>'+esc(p.amount)+(basis==="100g"?" g":p.amount===1?" serving":" servings")+'</small></button>').join("")+'</div><small id="foodReferenceNote" class="form-note">'+(basis==="100g"?"Reference portion: "+esc(ref)+" g. Adjust to your actual portion.":"Adjust to your actual number of servings.")+'</small><details class="food-advanced" '+(manual?"open":"")+'><summary>'+(manual?"Nutrition label":"Advanced · Edit values")+'</summary><div class="stack"><label>Food name<input id="foodName" required maxlength="100" value="'+esc(raw.name||"")+'" placeholder="Food or meal"></label><label>Nutrition values are per<select id="foodBasis"><option value="100g" '+(basis==="100g"?"selected":"")+'>100 grams</option><option value="serving" '+(basis==="serving"?"selected":"")+'>One serving</option></select></label><div id="foodCoreFields" class="form-grid">'+NUTRIENTS.slice(0,4).map(field).join("")+'</div><details class="nutrition-micros-entry"><summary>Other nutrients</summary><div class="form-grid">'+NUTRIENTS.slice(4).map(field).join("")+'</div></details><p class="form-note">Leave unknown values blank. Changing the basis requires new values.</p></div></details><div class="nutrition-entry-source">'+esc(source)+(raw.fdcId?' · <a href="https://fdc.nal.usda.gov/food-details/'+Number(raw.fdcId)+'/nutrients" target="_blank" rel="noopener noreferrer">Source</a>':"")+'</div><button id="foodSave" class="button primary" type="submit">'+(editing?"Save changes":"Log food")+'</button>'+(editing?'<button id="foodDelete" type="button" class="text-btn">Remove entry</button>':'<button id="foodSearchBack" class="text-btn" type="button">Back to search</button>')+'</form>',"foodEntry");
 const presetWrap=$("foodPortionChoices");
 presetWrap.onclick=e=>{const b=e.target.closest("[data-portion]");if(b){$("foodAmount").value=b.dataset.portion;preview()}};
 const fields=()=>[...body.querySelectorAll("[data-nutrient-key]")];
 const values=()=>normalizeNutrients(Object.fromEntries(fields().map(e=>[e.dataset.nutrientKey,e.value])));
 const preview=()=>{
  const b=$("foodBasis").value;
  if($("foodAmountLabel").firstChild)$("foodAmountLabel").firstChild.textContent=b==="100g"?"Portion (grams)":"Number of servings";
  $("foodAmount").max=b==="100g"?10000:100;
  const n=Number($("foodAmount").value),mult=b==="100g"?n/100:n,ns=scaleNutrients(values(),Math.max(0,mult));
  $("foodPortionPreview").innerHTML='<small>Estimated for this portion</small><strong>'+nutrientNumber(ns.kcal,"kcal")+(ns.kcal===null?"":" kcal")+'</strong><div>'+[["protein","Protein"],["carbs","Carbs"],["fat","Fat"]].map(([k,l])=>'<span>'+l+' '+nutrientNumber(ns[k],k)+(ns[k]===null?"":" g")+'</span>').join("")+'</div>';
 };
 $("foodBasis").onchange=()=>{
  // Switching basis changes the meaning, so do not silently use the old values.
  fields().forEach(e=>e.value="");$("foodAmount").value=$("foodBasis").value==="100g"?100:1;presetWrap.hidden=true;$("foodReferenceNote").hidden=true;preview()
 };
 $("foodAmount").oninput=preview;fields().forEach(e=>e.oninput=preview);
 $("foodEntryForm").onsubmit=async e=>{
  e.preventDefault();if(epoch!==accountEpoch||!signedIn())return;
  const nutrients=values(),name=$("foodName").value.trim(),b=$("foodBasis").value,changed=JSON.stringify(nutrients)!==JSON.stringify(initial)||b!==basis||name!==String(raw.name||"").trim();
  const updated={name,meal:$("foodMeal").value,basis:b,amount:Number($("foodAmount").value),source:changed?"Manual label or estimate":source,fdcId:changed?null:raw.fdcId,detail:changed?"Edited values":raw.detail||"",nutrients};
  $("foodSave").disabled=true;
  try{if(await saveNutritionEntry(date,updated,entryId,editing)){close();toast(editing?"Food entry updated.":"Food logged.");}}
  catch(err){toast(err.message||"Unable to save food.");$("foodSave").disabled=false}
 };
 if(editing)$("foodDelete").onclick=()=>{
  show("Remove this food?",'<p class="form-note">Remove '+esc(raw.name)+' from '+formatDay(date)+'? Other meals and all workout records are unchanged.</p><button id="foodDeleteConfirm" class="button primary" type="button">Remove entry</button><button id="foodDeleteCancel" class="button outline" type="button">Cancel</button>',"foodDelete");
  $("foodDeleteCancel").onclick=()=>foodEntryDialog(date,raw,true);
  $("foodDeleteConfirm").onclick=async()=>{if(epoch!==accountEpoch)return;try{if(await deleteNutritionEntry(date,entryId)){close();toast("Food removed.")}}catch(err){toast(err.message)}};
 };
 else $("foodSearchBack").onclick=()=>foodSearchDialog(date);
 preview();
}
async function saveRepeatedMeal(date,entries,ids=entries.map(()=>id())){
 if(!writable())return null;const epoch=accountEpoch;
 return mutateWeek(w=>{if(epoch!==accountEpoch)throw Error("Account changed.");return repeatMeal(w,date,today,entries,ids)},{publish:false,key:weekStart(date)});
}
function repeatMealDialog(date){
 if(!writable())return;
 const meals=previousMeals(allWeeks(),date),epoch=accountEpoch;
 show("Repeat a previous meal",'<p class="form-note">Copy foods and portions from a past meal to '+esc(formatDay(date))+'.</p><div class="nutrition-history-list">'+(meals.length?meals.map((m,i)=>'<button type="button" class="nutrition-food-row" data-repeat-index="'+i+'"><span><strong>'+esc(m.meal)+' · '+esc(formatDay(m.date,{month:"short",day:"numeric"}))+'</strong><small>'+esc(m.entries.map(e=>e.name).join(", "))+'</small></span><span aria-hidden="true">›</span></button>').join(""):'<p class="form-note">No previous meals yet.</p>')+'</div>',"repeatMeal");
 body.querySelectorAll("[data-repeat-index]").forEach(b=>b.onclick=()=>{
  const m=meals[Number(b.dataset.repeatIndex)];if(!m||epoch!==accountEpoch)return;
  show("Repeat "+m.meal+"?",'<div class="nutrition-history-list">'+m.entries.map(e=>'<div class="nutrition-repeat-item"><strong>'+esc(e.name)+'</strong><small>'+esc(portionText(e))+'</small></div>').join("")+'</div><p class="form-note">Adds '+m.entries.length+' entries to '+esc(formatDay(date))+'. Existing foods are kept.</p><button id="nutritionRepeatConfirm" class="button primary" type="button">Add meal</button><button id="nutritionRepeatBack" class="text-btn" type="button">Back</button>',"repeatConfirm");
  $("nutritionRepeatBack").onclick=()=>repeatMealDialog(date);
  const button=$("nutritionRepeatConfirm"),ids=m.entries.map(()=>id());
  button.onclick=async()=>{if(button.disabled||epoch!==accountEpoch)return;button.disabled=true;try{if(await saveRepeatedMeal(date,m.entries,ids)){if(activeDialog==="repeatConfirm")close();toast("Meal added.")}}catch(err){toast(err.message)}finally{button.disabled=false}};
 });
}
function nutritionHistory(){
 if(!writable())return;
 const records=allWeeks(),dates=[...new Set([...Object.values(records).flatMap(w=>Object.entries(w.nutrition||{}).filter(([,entries])=>Array.isArray(entries)&&entries.length).map(([d])=>d)),...Array.from({length:7},(_,i)=>shiftDay(today,-i))])].filter(d=>d<=today).sort().reverse().slice(0,14);
 show("Food history",'<label>Choose any date<input id="nutritionHistoryDate" type="date" value="'+esc(nutritionDate||today)+'" max="'+esc(today)+'"></label><div class="nutrition-history-list">'+dates.map(d=>{const count=foodEntries(records[weekStart(d)],d).length;return '<button type="button" class="nutrition-food-row" data-nutrition-date="'+d+'"><span><strong>'+esc(formatDay(d,{weekday:"short",month:"short",day:"numeric"}))+(d===today?" · Today":"")+'</strong><small>'+count+' '+(count===1?"entry":"entries")+'</small></span><span aria-hidden="true">›</span></button>'}).join("")+'</div>',"nutritionHistory");
 const go=d=>{if(!d||d>today)return;close();setNutritionDate(d);nutritionOpen()};
 $("nutritionHistoryDate").onchange=e=>go(e.target.value);
 body.querySelectorAll("[data-nutrition-date]").forEach(b=>b.onclick=()=>go(b.dataset.nutritionDate));
}
function nutritionOptions(){
 if(!writable())return;
 show("Nutrition journal options",'<p class="form-note">Your food entries are private to your account. They never appear in competitions or earn points. You can hide the navigation entry or home shortcut.</p><label class="side-checkbox"><input id="nutritionNavToggle" type="checkbox" '+(profile.nutritionNavVisible!==false?"checked":"")+'> Show Nutrition tab</label><label class="side-checkbox"><input id="nutritionHomeToggle" type="checkbox" '+(profile.nutritionHomeShortcut===true?"checked":"")+'> Show small home shortcut</label><button id="nutritionOptionsSave" class="button primary" type="button">Save preferences</button><button id="nutritionOptionsOpen" class="button outline" type="button">Open nutrition journal</button><p class="form-note">Photo recognition is not included yet. Search food names or enter label values manually.</p>',"nutritionOptions");
 $("nutritionOptionsSave").onclick=async()=>{if(await saveProfile({...profile,nutritionNavVisible:$("nutritionNavToggle").checked,nutritionHomeShortcut:$("nutritionHomeToggle").checked})){close();toast("Preference saved.")}};
 $("nutritionOptionsOpen").onclick=()=>{close();nutritionOpen()};
}
dialog.addEventListener("close",()=>{nutritionSearchAbort?.abort();nutritionRequest++});

render();setupFirebase();setInterval(updateClock,15000);window.addEventListener("focus",updateClock);
