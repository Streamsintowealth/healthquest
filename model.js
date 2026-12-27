export const TZ="America/New_York";
export const clone=x=>JSON.parse(JSON.stringify(x));
export const id=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
export function dateKey(time=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(time).map(x=>[x.type,x.value]));return parts.year+"-"+parts.month+"-"+parts.day;}
export function shiftDay(key,n){const d=new Date(key+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function weekStart(key){const d=new Date(key+"T12:00:00Z").getUTCDay();return shiftDay(key,-d)}
export const weekDays=key=>Array.from({length:7},(_,i)=>shiftDay(weekStart(key),i));
export function formatDay(key,options={month:"short",day:"numeric"}){return new Intl.DateTimeFormat("en-US",{...options,timeZone:"UTC"}).format(new Date(key+"T12:00:00Z"))}
export const defaultPlan=()=>[
 {id:"squat",name:"Shallow squats",target:3,unit:"reps",step:1},
 {id:"bridge",name:"Glute bridges",target:5,unit:"reps",step:1},
 {id:"raise",name:"Straight-leg raises",target:10,unit:"reps",step:1},
 {id:"move",name:"Gentle walk / mobility",target:10,unit:"min",step:5}
];
export const defaultProfile=()=>({name:"You",plan:defaultPlan(),restPlan:[{id:"recovery",name:"Planned recovery",target:1,unit:"check",step:1}],bonus:"Gentle mobility or planned recovery",reminder:"18:00",reminderOn:false,room:"",level:"Returning"});
export function makeDay(profile,rest=false){return {plan:clone(rest?profile.restPlan:profile.plan),progress:{},foods:[],bonus:false,bonusLabel:profile.bonus,rest}}
export function result(day){if(!day||!day.plan?.length)return {base:0,bonus:0,total:0,complete:false,done:0};const fractions=day.plan.map(g=>Math.max(0,Math.min(1,(day.progress?.[g.id]||0)/g.target)));const complete=fractions.every(x=>x===1);const base=complete?100:Math.min(99,Math.floor(100*fractions.reduce((a,b)=>a+b,0)/fractions.length));const bonus=complete&&day.bonus?20:0;return {base,bonus,total:base+bonus,complete,done:fractions.filter(x=>x===1).length}}
export function hasActivity(day){return !!day&&(Object.values(day.progress||{}).some(x=>x>0)||day.bonus===true)}
export function streak(days,today){let d=result(days[today]).complete?today:shiftDay(today,-1),n=0;while(result(days[d]).complete){n++;d=shiftDay(d,-1)}return n}
export function xp(days){return Object.values(days).reduce((a,d)=>a+result(d).total,0)}
export function levelFor(points){return 1+Math.floor(points/100)}
export const goalDone=(day,g)=>(day.progress[g.id]||0)>=g.target;
// Older saved goals have no minimum; treat their target as the minimum.
export function goalMinimum(g){
 const m=Number(g.minimum);
 return Number.isInteger(m)&&m>=1&&m<=g.target?m:g.target;
}
export function normalizeStep(value){
 const n=Number(value);
 if(!Number.isInteger(n)||n<1||n>10000)throw new Error("Interval must be a whole number from 1 to 10,000.");
 return n;
}
export function normalizeGoal(name,target,unit,step,goalId=id(),minimum="",repsPerSet=""){
 const label=String(name??"").trim();
 if(!label)throw new Error("Enter an exercise name.");
 if(!["reps","sets","min","sec","check"].includes(unit))throw new Error("Select a valid unit.");
 if(unit==="check")return {id:goalId,name:label.slice(0,70),target:1,minimum:1,unit,step:1};
 const n=Number(target),s=normalizeStep(step),m=String(minimum??"").trim()===""?n:Number(minimum);
 if(!Number.isInteger(n)||n<1||n>10000)throw new Error(label+": daily target must be a whole number from 1 to 10,000.");
 if(!Number.isInteger(m)||m<1||m>n)throw new Error(label+": minimum must be between 1 and the daily target.");
 const goal={id:goalId,name:label.slice(0,70),target:n,minimum:m,unit,step:s};
 if(unit==="sets"&&String(repsPerSet??"").trim()!==""){
  const reps=Number(repsPerSet);
  if(!Number.isInteger(reps)||reps<1||reps>10000)throw new Error(label+": repetitions per set must be a whole number from 1 to 10,000.");
  goal.repsPerSet=reps;
 }
 return goal;
}
// Rebuild only today's plan. Existing counts survive target/step changes,
// but never transfer silently to a different exercise or measurement unit.
export function replanDay(profile,previous){
 const old=previous||makeDay(profile),plan=clone(old.rest?profile.restPlan:profile.plan),progress={};
 const comparableName=g=>String(g.name??"").trim().replace(/\s+/g," ").toLowerCase();
 for(const g of plan){
  const matching=old.plan?.find(p=>p.id===g.id&&p.unit===g.unit&&comparableName(p)===comparableName(g));
  const count=old.progress?.[g.id];
  if(matching&&Number.isFinite(count)&&count>=0)progress[g.id]=count;
 }
 const next={...old,plan,progress,rest:!!old.rest,started:Object.values(progress).some(n=>n>0)};
 if(!result(next).complete)next.bonus=false;
 return next;
}
export function totals(foods){const keys=["kcal","protein","carbs","fat","fiber","sugar","sodium","potassium","calcium","iron","vitc"];return Object.fromEntries(keys.map(k=>[k,{value:foods.reduce((sum,f)=>sum+(Number.isFinite(f.nutrients?.[k])?f.nutrients[k]*f.grams/100:0),0),missing:foods.filter(f=>!Number.isFinite(f.nutrients?.[k])).length}]))}
export function summarizeRows(rows){const map={};for(const r of rows){if(!map[r.uid])map[r.uid]={uid:r.uid,name:r.name,total:0,days:{}};const p=map[r.uid];if(!p.days[r.date]){p.days[r.date]=r;p.total+=r.points;}}return Object.values(map).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name))}

// V10: Sunday–Saturday weekly quest data, separate from legacy daily history.
export const weeklyDocId=key=>"week-"+weekStart(key);
export const sameGoal=(a,b)=>a.id===b.id&&a.unit===b.unit&&String(a.name).trim().toLowerCase()===String(b.name).trim().toLowerCase();
export function normalizeWeeklyGoal(name,target,unit,step,goalId=id(),minimum="",repsPerSet=""){
 const label=String(name??"").trim();if(!label)throw Error("Enter an exercise name.");
 if(!["reps","sets","min","sec","check"].includes(unit))throw Error("Select a valid unit.");
 const n=Number(target),m=unit==="check"||String(minimum??"").trim()===""?0:Number(minimum),max=unit==="check"?7:700000;
 if(!Number.isSafeInteger(n)||n<1||n>max)throw Error(label+": weekly target must be a whole number from 1 to "+max.toLocaleString()+".");
 if(!Number.isInteger(m)||m<0||m>n)throw Error(label+": daily minimum must be between zero and the weekly target.");
 const g={id:goalId,name:label.slice(0,70),target:n,minimum:unit==="check"?0:m,unit,step:unit==="check"?1:normalizeStep(step)};
 if(unit==="sets"&&String(repsPerSet??"").trim()!==""){const r=Number(repsPerSet);if(!Number.isInteger(r)||r<1||r>10000)throw Error(label+": reps per set must be 1–10,000.");g.repsPerSet=r;}
 return g;
}
export function weeklyPlan(profile){
 if(Array.isArray(profile.weeklyPlan)&&profile.weeklyPlan.length)return clone(profile.weeklyPlan);
 // Keep the existing numbers, not an unsolicited multiplication of workload.
 return (profile.plan||defaultPlan()).map(g=>normalizeWeeklyGoal(g.name,g.unit==="check"?1:Math.max(1,Number(g.target)||1),g.unit,Number(g.step)||1,g.id,Number(g.minimum)<g.target?Math.max(0,Number(g.minimum)||0):0,g.repsPerSet??""));
}
export function dayAmount(record,date,g){const amount=Number(record?.logs?.[date]?.[g.id])||0;return Math.max(0,amount);}
export function weeklyAmount(record,g){return weekDays(record.week).reduce((sum,k)=>sum+dayAmount(record,k,g),0)}
export function weeklyResult(record){
 if(!record?.plan?.length)return {base:0,bonus:0,total:0,complete:false,done:0};
 const fs=record.plan.map(g=>Math.max(0,Math.min(1,weeklyAmount(record,g)/g.target))),complete=fs.every(x=>x===1);
 const base=complete?100:Math.min(99,Math.floor(100*fs.reduce((a,b)=>a+b,0)/fs.length)),bonus=complete&&record.bonus?20:0;
 return {base,bonus,total:base+bonus,complete,done:fs.filter(x=>x===1).length};
}
export function makeWeek(profile,key,legacy={}){
 const start=weekStart(key),record={kind:"weekly-v10",week:start,plan:weeklyPlan(profile),logs:{},dayStates:{},bonus:false,legacyBaseline:0};
 // Import matching current-week legacy logs once; leave their original documents untouched.
 for(const k of weekDays(start)){
  const old=legacy[k];if(!old)continue;
  if(old.rest)record.dayStates[k]="rest";
  else if(result(old).complete)record.dayStates[k]="done";
  if(old.rest)continue;
  for(const g of record.plan){
   const match=old.plan?.find(p=>sameGoal(p,g));
   const amount=Number(old.progress?.[g.id])||0;
   if(match&&amount>0){record.logs[k]??={};record.logs[k][g.id]=g.unit==="check"?1:amount;}
  }
 }
 record.legacyBaseline=weeklyResult(record).total;
 return record;
}
export function replanWeek(record,plan){
 const next={...clone(record),plan:clone(plan)};delete next.lastAction;next.fills={};
 const compatible=new Set(plan.filter(g=>record.plan.some(old=>sameGoal(old,g))).map(g=>g.id));
 for(const day of Object.keys(next.logs||{}))next.logs[day]=Object.fromEntries(Object.entries(next.logs[day]).filter(([id])=>compatible.has(id)));
 if(!weeklyResult(next).complete)next.bonus=false;
 return next;
}
export function remainingDays(record,today){
 return weekDays(record.week).filter(k=>k>=today&&record.dayStates?.[k]!=="rest"&&record.dayStates?.[k]!=="done");
}
export function weeklyXP(records,legacy={}){
 return xp(legacy)+Object.values(records).reduce((sum,w)=>sum+Math.max(0,weeklyResult(w).total-(Number(w.legacyBaseline)||0)),0);
}
export function weeklyStreak(records,key){
 let k=weekStart(key),n=0;if(!weeklyResult(records[k]).complete)k=shiftDay(k,-7);
 while(weeklyResult(records[k]).complete){n++;k=shiftDay(k,-7)}return n;
}
export function splitRecords(rows){
 const days={},weeks={};for(const [key,d] of Object.entries(rows)){
  if(key.startsWith("week-")&&d.kind==="weekly-v10"&&d.week===key.slice(5))weeks[d.week]=d;
  else if(/^\d{4}-\d{2}-\d{2}$/.test(key))days[key]=d;
 }return {days,weeks};
}

// V11: checkbox completion, reversible logs, and approved competition plans.
// The step is a personal logging preference, not part of the scoring agreement.
export function competitionPlan(plan){
 return (plan||[]).map(g=>({id:String(g.id),name:String(g.name),unit:g.unit,target:Number(g.target),minimum:Number(g.minimum)||0,repsPerSet:g.unit==="sets"?Number(g.repsPerSet)||0:0}));
}
export const sameCompetitionPlan=(a,b)=>JSON.stringify(competitionPlan(a))===JSON.stringify(competitionPlan(b));
export function restorePlan(plan,oldPlan=[]){
 return competitionPlan(plan).map(g=>normalizeWeeklyGoal(g.name,g.target,g.unit,oldPlan.find(x=>sameGoal(x,g))?.step||(g.unit==="min"||g.unit==="sec"?5:1),g.id,g.minimum,g.repsPerSet||""));
}
export function changeWorkout(w,date,g,action){
 const goal=w.plan.find(x=>sameGoal(x,g));if(!goal)throw Error("Workout changed. Try again.");
 if(!weekDays(w.week).includes(date))throw Error("Select a day in this week.");
 const prior=dayAmount(w,date,goal),total=weeklyAmount(w,goal),rest=w.dayStates?.[date]==="rest";
 const before={logs:clone(w.logs||{}),fills:clone(w.fills||{}),bonus:!!w.bonus};
 w.logs??={};w.fills??={};
 const put=(d,v)=>{w.logs[d]??={};w.logs[d][goal.id]=Math.max(0,v)};
 if(goal.unit==="check"&&action==="check"){
  if(rest&&!prior)return w;put(date,prior?0:1);
 }else if(action==="check"){
  if(total<goal.target){
   if(rest)return w;
   const added=goal.target-total;put(date,prior+added);w.fills[goal.id]={date,added};
  }else{
   const fill=w.fills[goal.id];
   if(fill){put(fill.date,Math.max(0,dayAmount(w,fill.date,goal)-fill.added));delete w.fills[goal.id]}
   // If manually logged counts already complete the goal, remove only enough
   // to make it incomplete, newest logs first. The UI confirms this correction.
   let remove=Math.max(0,weeklyAmount(w,goal)-goal.target+1);
   for(const d of weekDays(w.week).reverse()){
    if(!remove)break;
    const n=dayAmount(w,d,goal),take=Math.min(n,remove);if(take)put(d,n-take);remove-=take;
   }
  }
 }else if(action==="plus"&&!rest){
  const next=Math.min(700000,prior+goal.step);put(date,next);
  if(total<goal.target&&total+next-prior>=goal.target)w.fills[goal.id]={date,added:next-prior};
 }else if(action==="minus"&&prior){
  const next=Math.max(0,prior-goal.step);put(date,next);
  if(w.fills[goal.id]?.date===date)w.fills[goal.id].added=Math.max(0,w.fills[goal.id].added-(prior-next));
  if(weeklyAmount(w,goal)<goal.target)delete w.fills[goal.id];
 }
 if(JSON.stringify(before.logs)!==JSON.stringify(w.logs)||JSON.stringify(before.fills)!==JSON.stringify(w.fills))w.lastAction=before;
 if(!weeklyResult(w).complete)w.bonus=false;
 return w;
}
export function undoWorkout(w){
 if(!w.lastAction)return w;
 w.logs=clone(w.lastAction.logs);w.fills=clone(w.lastAction.fills);w.bonus=!!w.lastAction.bonus;delete w.lastAction;return w;
}
export function eligibleScores(rows,agreements,key){
 return rows.filter(r=>r.date===key&&agreements[r.uid]?.approved?.revision===r.revision&&typeof r.revision==="string");
}
export function competitionResult(rows){
 if(rows.length<2)return {outcome:"No contest",winners:[]};
 const sorted=[...rows].sort((a,b)=>b.points-a.points);
 if(sorted[0].points===0)return {outcome:"No contest",winners:[]};
 const winners=sorted.filter(x=>x.points===sorted[0].points);
 return {outcome:winners.length>1?"Tie":"Winner",winners};
}
export function personalBests(records,key){
 const all=Object.values(records).filter(w=>w.week<=key),prior=all.filter(w=>w.week<key);
 const bestScore=Math.max(0,...all.map(w=>weeklyResult(w).total));
 let longest=0;for(const w of all)longest=Math.max(longest,weeklyStreak(records,w.week));
 return {bestScore,longest,completed:all.filter(w=>weeklyResult(w).complete).length,
 goals:(records[key]?.plan||[]).map(g=>({name:g.name,unit:g.unit,current:weeklyAmount(records[key],g),best:Math.max(0,...prior.map(w=>{const same=w.plan.find(x=>sameGoal(x,g)&&(x.unit!=="sets"||(x.repsPerSet||0)===(g.repsPerSet||0)));return same?weeklyAmount(w,same):0}))}))};
}
