// V19: optional personal quests. No changes to the workout or mystery scoring.
// Data is stored only in the authenticated user's existing weekly record.
import {weekDays,weekStart,shiftDay} from "./model.js?v=14";
export const SIDE_GROUPS=["Upper body","Lower body","Core","Cardio","Full body","Recovery"];
const catalog=[
 ["pushups","Push-ups","Upper body","reps","strength",5],
 ["pullups","Pull-ups","Upper body","reps","strength",1],
 ["dips","Dips","Upper body","reps","strength",1],
 ["chinups","Chin-ups","Upper body","reps","strength",1],
 ["shouldertaps","Shoulder taps","Upper body","reps","strength",5],
 ["squats","Squats","Lower body","reps","strength",5],
 ["lunges","Lunges","Lower body","reps","strength",5],
 ["calfraises","Calf raises","Lower body","reps","strength",5],
 ["stepups","Step-ups","Lower body","reps","strength",5],
 ["glutebridges","Glute bridges","Lower body","reps","strength",5],
 ["crunches","Crunches","Core","reps","strength",5],
 ["legraises","Leg raises","Core","reps","strength",5],
 ["plank","Plank","Core","sec","strength",5],
 ["situps","Sit-ups","Core","reps","strength",5],
 ["deadbugs","Dead bugs","Core","reps","strength",5],
 ["walking","Walking","Cardio","min","gentle",5],
 ["running","Running","Cardio","min","impact",5],
 ["cycling","Cycling","Cardio","min","cardio",5],
 ["jumpingjacks","Jumping jacks","Cardio","reps","impact",5],
 ["jumprope","Jump rope","Cardio","min","impact",1],
 ["burpees","Burpees","Full body","reps","impact",1],
 ["mountainclimbers","Mountain climbers","Full body","reps","strength",5],
 ["bearcrawls","Bear crawls","Full body","sec","strength",5],
 ["thrusters","Thrusters","Full body","reps","strength",1],
 ["jumpingsquats","Jumping squats","Full body","reps","impact",1],
 ["stretching","Stretching","Recovery","min","gentle",1],
 ["yoga","Gentle yoga","Recovery","min","gentle",5],
 ["mobility","Mobility","Recovery","min","gentle",1],
 ["balance","Balance practice","Recovery","sec","gentle",5],
 ["breathing","Breathing exercises","Recovery","min","gentle",1]
];
export const SIDE_CATALOG=Object.freeze(catalog.map(([id,name,group,unit,kind,step])=>Object.freeze({id,name,group,unit,kind,step})));
export const SIDE_UNITS={reps:"reps",min:"minutes",sec:"seconds",sets:"sets"};
export const SIDE_MAX_ACTIVE=3;
const int=(x,min,max)=>Number.isInteger(Number(x))&&Number(x)>=min&&Number(x)<=max;
const selectedExercise=(id)=>SIDE_CATALOG.find(x=>x.id===id);
export function sideExercise(id){return selectedExercise(id)||{id:"custom",name:"Custom challenge",group:"Custom",unit:"reps",kind:"strength",step:1}}
export function sideQuests(w){return Array.isArray(w?.sideQuests)?w.sideQuests.filter(q=>q&&typeof q.id==="string"&&Array.isArray(q.dates)&&q.dates.length&&int(q.target,1,10000)&&int(q.step,1,10000)):[]}
export function sideProgress(q){
 const completed=q.dates.filter(d=>sideAmount(q,d)>=q.target).length;
 const done=q.dates.reduce((sum,d)=>sum+Math.min(q.target,sideAmount(q,d)),0),total=q.target*q.dates.length;
 return {done,total,percent:Math.min(100,Math.floor(100*done/total)),completed,complete:completed===q.dates.length};
}
export const sideAmount=(q,date)=>Math.min(q.target,Math.max(0,Number(q.logs?.[date])||0));
export const sideLockEnd=q=>q.scope==="weekly"?shiftDay(weekStart(q.dates[0]),6):q.dates.at(-1);
export function sideStatus(q,today){
 if(q.retired)return "retired";
 if(sideProgress(q).complete)return "complete";
 if(today>sideLockEnd(q))return "ended";
 return "active";
}
export function activeSideCount(w,today){return sideQuests(w).filter(q=>!q.retired&&today<=sideLockEnd(q)).length}
export function normalizeSideQuest(raw,day,week){
 if(weekStart(day)!==week)throw Error("Start a challenge in the current week.");
 const cat=selectedExercise(raw.exercise);
 const unit=cat?.unit||raw.unit;
 if(!Object.hasOwn(SIDE_UNITS,unit))throw Error("Choose a unit.");
 const name=cat?.name||String(raw.name||"").trim();
 if(!name||name.length>60)throw Error("Enter a challenge name (maximum 60 characters).");
 if(!int(raw.target,1,10000))throw Error("Enter a whole-number target from 1 to 10,000.");
 if(!int(raw.step,1,10000))throw Error("Enter a positive whole-number quick-add amount.");
 const scope=raw.scope==="daily"?"daily":raw.scope==="weekly"?"weekly":null;
 if(!scope)throw Error("Choose a daily or weekly lock.");
 const dates=scope==="daily"?[day]:[...new Set(Array.isArray(raw.dates)?raw.dates:[])].sort();
 const valid=weekDays(week);
 if(!dates.length||dates.some(d=>d<day||!valid.includes(d)))throw Error("Select at least one remaining day this week.");
 return {exercise:cat?.id||"custom",name,group:cat?.group||"Custom",unit,kind:cat?.kind||"strength",scope,target:Number(raw.target),step:Math.min(Number(raw.step),Number(raw.target)),dates,created:day,logs:{},retired:false};
}
export function addSideQuest(w,raw,today,id){
 if(!/^[a-zA-Z0-9_-]{6,80}$/.test(id))throw Error("Invalid quest identifier.");
 const list=sideQuests(w);
 if(list.some(q=>q.id===id))return w; // idempotent transaction retry
 if(activeSideCount(w,today)>=SIDE_MAX_ACTIVE)throw Error("Up to 3 locked quests at a time. End one or wait for its lock to expire.");
 if(list.length>=35)throw Error("Weekly side quest limit reached. New quests open Sunday.");
 const q=normalizeSideQuest(raw,today,w.week);
 if(list.some(x=>!x.retired&&today<=sideLockEnd(x)&&(x.exercise===q.exercise&&q.exercise!=="custom"||x.name.toLowerCase()===q.name.toLowerCase())))throw Error("This exercise already has a locked side quest.");
 w.sideQuests=[...list,{...q,id}];return w;
}
export function changeSideQuest(w,id,date,action,value,today){
 const list=sideQuests(w),q=list.find(x=>x.id===id);
 if(!q)throw Error("Challenge not found.");
 if(q.retired)throw Error("This challenge was ended for recovery.");
 if(action==="retire"){
  if(sideProgress(q).complete)throw Error("Completed challenges are preserved in history.");
  q.retired=true;q.retiredOn=today;
 }else if(action==="interval"){
  if(today>sideLockEnd(q))throw Error("This challenge has ended.");
  if(!int(value,1,q.target))throw Error("Choose a whole number between 1 and your target.");
  q.step=Number(value);
 }else{
  if(!q.dates.includes(date)||date>today)throw Error("Log only a scheduled day that has arrived.");
  const old=sideAmount(q,date);
  let next=old;
  if(action==="plus")next=Math.min(q.target,old+q.step);
  else if(action==="minus")next=Math.max(0,old-q.step);
  else if(action==="check")next=old>=q.target?Math.max(0,old-(Number(q.fills?.[date])||q.target)):q.target;
  else if(action==="set"){if(!int(value,0,q.target))throw Error("Enter an amount from zero to the daily target.");next=Number(value)}
  else throw Error("Invalid action.");
  q.logs={...(q.logs||{}),[date]:next};q.fills={...(q.fills||{})};
  if(action==="check"&&old<q.target)q.fills[date]=q.target-old;
  else delete q.fills[date];
 }
 w.sideQuests=list;return w;
}
export function sideStats(weeks){
 const all=Object.values(weeks).flatMap(w=>sideQuests(w)),completed=all.filter(q=>!q.retired&&sideProgress(q).complete);
 const count=completed.length,days=completed.reduce((n,q)=>n+q.dates.length,0),categories=new Set(completed.map(q=>q.group)).size;
 return {count,days,categories,badges:[["✦","First side quest","1 completed",count>=1],["⚔","Quest seeker","5 completed",count>=5],["🏅","Quest veteran","20 completed",count>=20],["🌟","Versatile","5 categories",categories>=5],["🏆","Side quest master","50 completed",count>=50]]};
}
// Suggestions are intentionally conservative and never infer ability from BMI.
// Input is a recently completed *comfortable total session*, not a max-effort
// test. The extra allowance is reduced by the existing session. Pain, injury,
// unknown capacity, and under-18 users get no exercise-dose recommendation.
export function sideRecommendation({age,capacity,already=0,experience,limited,exercise}){
 const cat=sideExercise(exercise),unit=cat.unit;
 if(age!==""&&age!=null&&!int(age,18,120))return {ok:false,message:"Adult suggestions only. Choose activity with appropriate professional guidance."};
 if(limited)return {ok:false,message:"Skip automatic targets when you have pain, an injury, medical restrictions, or uncertainty about safety. Choose a suitable activity with a healthcare professional."};
 if(cat.id==="custom")return {ok:false,message:"For custom movements, enter a target you already tolerate comfortably. No automatic dose is calculated."};
 if(!int(capacity,1,10000)||!int(already,0,10000))return {ok:false,message:"Enter a recent, comfortable total and the amount already planned. No max-effort test is needed."};
 const factor=experience==="advanced"?.75:experience==="regular"?.65:.5;
 // Conservative session cap for this optional extra, not a claim about an
 // individual's maximum. 1–3 sets of 8–12 reps is common adult guidance.
 // High-impact movements and equipment-dependent work get smaller caps.
 const cap=cat.unit==="reps"?(cat.kind==="impact"?12:36):cat.unit==="sec"?60:cat.kind==="impact"?10:cat.kind==="gentle"?20:30;
 const max=Math.min(cap,Math.floor(Number(capacity)*factor))-Number(already);
 if(max<1)return {ok:false,message:"Your existing workout uses the suggested allowance. No extra repetitions or time are recommended."};
 const target=Math.max(1,Math.min(max,Math.floor(Number(capacity)*.75)));
 const light=Math.max(1,Math.floor(target*.6)),moderate=target;
 return {ok:true,unit,light,moderate,days:cat.kind==="strength"||cat.kind==="impact"?2:cat.kind==="cardio"?3:5,message:"Conservative planning estimate from your recent comfortable capacity, after your existing workout. Not a medical prescription. Rest when needed; never make up missed volume."};
}
export function suggestedDates(today,kind,count=2){
 const dates=weekDays(weekStart(today)).filter(d=>d>=today);
 const stride=kind==="strength"||kind==="impact"?2:1;
 return dates.filter((_,i)=>i%stride===0).slice(0,Math.max(1,count));
}
export const APP_UPDATE_VERSION=20.1;
export const UPDATE_NOTES=[
 {version:20.1,title:"Nutrition journal simplified",items:["Calories and macros at a glance, with other nutrients under Advanced.","Search, choose a portion and log; quickly repeat foods and meals.","Your existing data and workout competition stay unchanged."]},
 {version:20,title:"Nutrition journal",items:["Search common foods, adjust portions or enter nutrition labels.","Log meals privately and view daily nutrients and history.","No nutrition points or changes to fitness competition."]},
 {version:19,title:"Side Quest Arena",items:["Lock optional daily or weekly challenges from 30 exercises or your own.","Choose conservative personalized targets and track progress privately.","New version notices and a compact home shortcut."]},
 {version:18,title:"Mind & Body Quest",items:["Weekly puzzles and workout-unlocked clues.","156 mysteries, archive and intellectual achievements."]},
 {version:17,title:"Compact Game Dashboard",items:["Compact weekly race, circular workouts, and Rewards and Progress tabs."]}
];
