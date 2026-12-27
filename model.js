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
 const next={...clone(record),plan:clone(plan)};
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
