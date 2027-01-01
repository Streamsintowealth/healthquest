// V20: private food journal. No targets, calorie budgets, XP or competition effects.
// Approximate offline reference values per 100 g; preparation/brand varies.
import {weekStart} from "./model.js?v=14";
export const NUTRIENTS=[
 ["kcal","Calories","kcal"],["protein","Protein","g"],["carbs","Carbohydrates","g"],["fat","Fat","g"],
 ["fiber","Fiber","g"],["sugar","Total sugars","g"],["sodium","Sodium","mg"],["potassium","Potassium","mg"],["calcium","Calcium","mg"],["iron","Iron","mg"],["vitC","Vitamin C","mg"],["vitD","Vitamin D","µg"],["vitA","Vitamin A","µg RAE"],["b12","Vitamin B12","µg"]
];
export const MEALS=["Breakfast","Lunch","Dinner","Snack","Other"];
const rows=`
Chicken breast, cooked|Protein|140|165|31|0|3.6|0|0|74|256|15|1.0
Chicken thigh, cooked|Protein|100|209|26|0|11|0|0|95|223|12|1.3
Turkey breast, cooked|Protein|100|147|30|0|2|0|0|99|239|14|1.1
Lean ground beef, cooked|Protein|100|217|26|0|12|0|0|75|318|18|2.6
Steak, cooked|Protein|120|250|26|0|16|0|0|60|300|15|2.5
Pork loin, cooked|Protein|100|196|29|0|8|0|0|57|350|8|0.9
Salmon, cooked|Protein|120|206|22|0|12|0|0|61|384|15|0.3
Tuna, canned in water, drained|Protein|100|116|26|0|0.8|0|0|338|237|11|1.2
Shrimp, cooked|Protein|100|99|24|0.2|0.3|0|0|111|259|70|0.5
Cod, cooked|Protein|120|105|23|0|0.9|0|0|78|244|16|0.5
Egg, hard boiled|Protein|50|155|12.6|1.1|10.6|0|1.1|124|126|50|1.2
Egg white, cooked|Protein|33|52|11|0.7|0.2|0|0.7|166|163|7|0.1
Tofu, firm|Protein|100|144|17.3|2.8|8.7|2.3|0.6|14|237|683|2.7
Tempeh, cooked|Protein|100|195|20|7.6|11.4|?|?|14|401|96|2.1
Lentils, cooked|Legumes|150|116|9|20.1|0.4|7.9|1.8|2|369|19|3.3
Black beans, cooked|Legumes|150|132|8.9|23.7|0.5|8.7|0.3|1|355|27|2.1
Chickpeas, cooked|Legumes|150|164|8.9|27.4|2.6|7.6|4.8|7|291|49|2.9
Kidney beans, cooked|Legumes|150|127|8.7|22.8|0.5|6.4|0.3|1|403|28|2.9
Edamame, cooked|Legumes|100|121|11.9|8.9|5.2|5.2|2.2|6|436|63|2.3
White rice, cooked|Grains & starch|150|130|2.7|28.2|0.3|0.4|0.1|1|35|10|0.2
Brown rice, cooked|Grains & starch|150|123|2.7|25.6|1|1.6|0.2|4|86|3|0.6
Quinoa, cooked|Grains & starch|150|120|4.4|21.3|1.9|2.8|0.9|7|172|17|1.5
Oatmeal, cooked with water|Grains & starch|234|71|2.5|12|1.5|1.7|0.3|49|70|9|0.9
Rolled oats, dry|Grains & starch|40|379|13.2|67.7|6.5|10.1|1|6|362|52|4.3
Pasta, cooked|Grains & starch|140|158|5.8|30.9|0.9|1.8|0.6|1|44|7|1.3
Whole wheat bread|Grains & starch|28|247|13|41|3.4|7|5.7|400|230|107|2.5
White bread|Grains & starch|28|266|8.9|49.4|3.3|2.7|5|490|126|144|3.6
Corn tortilla|Grains & starch|26|218|5.7|44.6|2.9|6.3|0.9|45|186|81|1.2
Flour tortilla|Grains & starch|48|312|8.3|52|8.3|3.3|2.1|735|125|125|3.4
Potato, baked with skin|Grains & starch|173|93|2.5|21|0.1|2.2|1.2|10|535|15|1.1
Sweet potato, baked|Grains & starch|130|90|2|20.7|0.2|3.3|6.5|36|475|38|0.7
Plantain, cooked|Grains & starch|120|116|0.8|31|0.2|2.3|14|5|465|3|0.6
Apple, raw with skin|Fruit|182|52|0.3|13.8|0.2|2.4|10.4|1|107|6|0.1
Banana, raw|Fruit|118|89|1.1|22.8|0.3|2.6|12.2|1|358|5|0.3
Orange, raw|Fruit|131|47|0.9|11.8|0.1|2.4|9.4|0|181|40|0.1
Grapes, raw|Fruit|150|69|0.7|18.1|0.2|0.9|15.5|2|191|10|0.4
Strawberries, raw|Fruit|150|32|0.7|7.7|0.3|2|4.9|1|153|16|0.4
Blueberries, raw|Fruit|148|57|0.7|14.5|0.3|2.4|10|1|77|6|0.3
Mango, raw|Fruit|165|60|0.8|15|0.4|1.6|13.7|1|168|11|0.2
Pineapple, raw|Fruit|165|50|0.5|13.1|0.1|1.4|9.9|1|109|13|0.3
Watermelon, raw|Fruit|152|30|0.6|7.6|0.2|0.4|6.2|1|112|7|0.2
Avocado, raw|Fruit|75|160|2|8.5|14.7|6.7|0.7|7|485|12|0.6
Broccoli, cooked|Vegetables|100|35|2.4|7.2|0.4|3.3|1.4|41|293|40|0.7
Spinach, raw|Vegetables|30|23|2.9|3.6|0.4|2.2|0.4|79|558|99|2.7
Kale, raw|Vegetables|67|35|2.9|4.4|1.5|4.1|1|53|348|254|1.6
Carrots, raw|Vegetables|80|41|0.9|9.6|0.2|2.8|4.7|69|320|33|0.3
Cucumber, raw|Vegetables|100|15|0.7|3.6|0.1|0.5|1.7|2|147|16|0.3
Tomato, raw|Vegetables|123|18|0.9|3.9|0.2|1.2|2.6|5|237|10|0.3
Bell pepper, red, raw|Vegetables|100|31|1|6|0.3|2.1|4.2|4|211|7|0.4
Green beans, cooked|Vegetables|100|35|1.9|7.9|0.3|3.2|3.6|1|146|44|0.7
Cauliflower, raw|Vegetables|100|25|1.9|5|0.3|2|1.9|30|299|22|0.4
Cabbage, raw|Vegetables|100|25|1.3|5.8|0.1|2.5|3.2|18|170|40|0.5
Onion, raw|Vegetables|80|40|1.1|9.3|0.1|1.7|4.2|4|146|23|0.2
Mushrooms, raw|Vegetables|100|22|3.1|3.3|0.3|1|2|5|318|3|0.5
Milk, whole|Dairy & alternatives|244|61|3.2|4.8|3.3|0|5|43|132|113|0
Milk, 2%|Dairy & alternatives|244|50|3.3|4.8|2|0|5.1|47|140|120|0
Greek yogurt, plain nonfat|Dairy & alternatives|170|59|10.2|3.6|0.4|0|3.2|36|141|110|0.1
Plain yogurt, whole milk|Dairy & alternatives|170|61|3.5|4.7|3.3|0|4.7|46|155|121|0.1
Cottage cheese, 2%|Dairy & alternatives|113|82|11.1|3.4|2.3|0|2.7|321|104|103|0.1
Cheddar cheese|Dairy & alternatives|28|403|25|1.3|33|0|0.5|621|98|721|0.7
Almond milk, unsweetened fortified|Dairy & alternatives|244|15|0.4|0.6|1.2|0.2|0|65|67|184|0.3
Soy milk, unsweetened|Dairy & alternatives|244|33|2.9|1.7|1.6|0.4|0.6|43|120|120|0.5
Almonds, raw|Nuts & fats|28|579|21.2|21.6|49.9|12.5|4.4|1|733|269|3.7
Walnuts|Nuts & fats|28|654|15.2|13.7|65.2|6.7|2.6|2|441|98|2.9
Peanuts, dry roasted, unsalted|Nuts & fats|28|587|24.4|21.3|49.7|8.4|4.9|6|634|58|1.6
Peanut butter, smooth|Nuts & fats|32|588|25|20|50|6|9.2|459|649|43|1.9
Chia seeds|Nuts & fats|12|486|16.5|42.1|30.7|34.4|0|16|407|631|7.7
Olive oil|Nuts & fats|14|884|0|0|100|0|0|2|1|1|0.6
Butter, salted|Nuts & fats|14|717|0.9|0.1|81.1|0|0.1|643|24|24|0
Hummus|Prepared foods|30|166|7.9|14.3|9.6|6|0.3|379|228|38|2.4
Pizza, cheese, regular crust|Prepared foods|107|266|11.4|33.3|9.7|2.3|3.6|598|172|188|2.5
Hamburger patty and bun|Prepared foods|150|254|13|26|11|1.5|4|430|205|90|2.5
French fries|Prepared foods|100|312|3.4|41.4|15|3.8|0.3|210|579|18|0.8
Macaroni and cheese, prepared|Prepared foods|200|158|5.9|18.8|6.6|0.8|2.8|310|96|101|0.8
Chicken noodle soup, prepared|Prepared foods|245|40|2.7|4.4|1.3|0.4|0.6|343|55|12|0.3
Orange juice, unsweetened|Drinks|248|45|0.7|10.4|0.2|0.2|8.4|1|200|11|0.2
Coffee, black, brewed|Drinks|237|1|0.1|0|0|0|0|2|49|2|0
Tea, unsweetened|Drinks|237|1|0|0.3|0|0|0|3|37|0|0
Water|Drinks|240|0|0|0|0|0|0|?|?|?|?
Honey|Other|21|304|0.3|82.4|0|0.2|82.1|4|52|6|0.4
Dark chocolate, 70–85%|Other|28|598|7.8|45.9|42.6|10.9|24|20|715|73|11.9
`;
// Selected approximate vitamins per 100g. Other records remain unknown.
const vitamins={
 "Apple, raw with skin":{vitC:4.6,vitA:3},"Banana, raw":{vitC:8.7,vitA:3},"Orange, raw":{vitC:53.2,vitA:11},"Grapes, raw":{vitC:3.2,vitA:3},"Strawberries, raw":{vitC:58.8,vitA:1},"Blueberries, raw":{vitC:9.7,vitA:3},"Mango, raw":{vitC:36.4,vitA:54},"Pineapple, raw":{vitC:47.8,vitA:3},"Watermelon, raw":{vitC:8.1,vitA:28},"Avocado, raw":{vitC:10,vitA:7},
 "Broccoli, cooked":{vitC:64.9,vitA:77},"Spinach, raw":{vitC:28.1,vitA:469},"Kale, raw":{vitC:93.4,vitA:241},"Carrots, raw":{vitC:5.9,vitA:835},"Tomato, raw":{vitC:13.7,vitA:42},"Bell pepper, red, raw":{vitC:127.7,vitA:157},"Cauliflower, raw":{vitC:48.2,vitA:0},"Sweet potato, baked":{vitC:19.6,vitA:961},"Potato, baked with skin":{vitC:9.6,vitA:1},
 "Egg, hard boiled":{vitD:2.2,vitA:149,b12:1.1},"Salmon, cooked":{vitD:13.1,b12:2.8,vitA:69},"Chicken breast, cooked":{vitA:6,b12:0.3},"Lean ground beef, cooked":{b12:2.6},"Milk, whole":{vitA:46,b12:0.45},"Greek yogurt, plain nonfat":{b12:0.75},"Cheddar cheese":{vitA:265,b12:0.83}
};
const keys=NUTRIENTS.map(x=>x[0]);
export const FOOD_LIBRARY=Object.freeze(rows.trim().split("\n").map((line,i)=>{
 const [name,category,portion,...values]=line.split("|");
 return Object.freeze({id:"ref-"+i,name,category,portion:Number(portion),basis:"100g",source:"Offline reference estimate",nutrients:{...Object.fromEntries(keys.map((k,j)=>[k,values[j]===undefined||values[j]==="?"?null:Number(values[j])])),...(vitamins[name]||{})}});
}));
export const FOOD_CATEGORIES=[...new Set(FOOD_LIBRARY.map(f=>f.category))];
function norm(s){return String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
export function searchFoods(query,category="All",limit=30){
 const words=norm(query).split(" ").filter(Boolean);
 return FOOD_LIBRARY.filter(f=>(category==="All"||f.category===category)&&words.every(w=>norm(f.name+" "+f.category).includes(w))).slice(0,limit);
}
const cleanNum=x=>x===null||x===undefined||(typeof x==="string"&&!x.trim())?null:Number.isFinite(Number(x))&&Number(x)>=0&&Number(x)<=10000000?Number(x):null;
export function normalizeNutrients(values){return Object.fromEntries(keys.map(k=>[k,cleanNum(values?.[k])]))}
export function scaleNutrients(nutrients,multiplier){
 return Object.fromEntries(keys.map(k=>[k,nutrients?.[k]==null?null:Math.round(Number(nutrients[k])*multiplier*1000)/1000]));
}
export function normalizeFoodEntry(raw,date,id){
 if(!/^[A-Za-z0-9_-]{6,80}$/.test(id))throw Error("Invalid entry ID.");
 const name=String(raw.name||"").trim().slice(0,100);
 if(!name)throw Error("Enter a food name.");
 const amount=Number(raw.amount),basis=raw.basis==="serving"?"serving":"100g";
 if(!Number.isFinite(amount)||amount<=0||amount>(basis==="100g"?10000:100))throw Error("Enter a positive portion amount within the shown range.");
 const nutrients=normalizeNutrients(raw.nutrients);
 if(keys.every(k=>nutrients[k]===null))throw Error("Enter at least one known nutrient value. Blank values stay unknown.");
 const meal=MEALS.includes(raw.meal)?raw.meal:"Other";
 const source=["Offline reference estimate","USDA FoodData Central","Manual label or estimate"].includes(raw.source)?raw.source:"Manual label or estimate";
 return {id,date,name,meal,amount,basis,nutrients,source,fdcId:Number.isInteger(Number(raw.fdcId))&&Number(raw.fdcId)>0?Number(raw.fdcId):null,detail:String(raw.detail||"").slice(0,120)};
}
export const entryNutrients=e=>scaleNutrients(e.nutrients,e.basis==="100g"?e.amount/100:e.amount);
export function foodEntries(w,date){return Array.isArray(w?.nutrition?.[date])?w.nutrition[date]:[]}
function assertDate(w,date,today){const parsed=new Date(date+"T12:00:00Z");if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||weekStart(date)!==w.week||date>today)throw Error("Choose a valid date that has arrived.")}
export function saveFood(w,date,today,raw,id,edit=false){
 assertDate(w,date,today);const list=foodEntries(w,date),item=normalizeFoodEntry(raw,date,id),i=list.findIndex(e=>e.id===id);
 if(edit&&i<0)throw Error("Food entry no longer exists.");
 if(i<0&&list.length>=60)throw Error("This day has 60 entries. Edit or remove one before adding more.");
 const next=[...list];if(i>=0)next[i]=item;else next.push(item);
 w.nutrition={...(w.nutrition||{}),[date]:next};return w;
}
export function removeFood(w,date,today,id){
 assertDate(w,date,today);w.nutrition={...(w.nutrition||{}),[date]:foodEntries(w,date).filter(e=>e.id!==id)};return w;
}
export function nutritionTotals(entries){
 const vals=Object.fromEntries(keys.map(k=>[k,{value:0,known:0,total:entries.length}]));
 for(const e of entries){const ns=entryNutrients(e);for(const k of keys)if(ns[k]!==null){vals[k].value+=ns[k];vals[k].known++}}
 return vals;
}
// US Department of Agriculture FoodData Central search field mapping.
// Only supported units and actual provided values; missing values remain unknown.
const mapping={kcal:[1008,2047,2048],protein:[1003],carbs:[1005],fat:[1004],fiber:[1079],sugar:[2000,1063],sodium:[1093],potassium:[1092],calcium:[1087],iron:[1089],vitC:[1162],vitD:[1114],vitA:[1106],b12:[1178]};
export function mapUSDA(food){
 const fdcId=Number(food?.fdcId);
 if(!Number.isInteger(fdcId)||fdcId<=0||!String(food?.description||"").trim())return null;
 const list=Array.isArray(food.foodNutrients)?food.foodNutrients:[];
 const values={};
 for(const [k,label,unit] of NUTRIENTS){
  const expected=unit==="µg RAE"||unit==="µg"?"ug":unit.toLowerCase();
  const n=mapping[k].map(id=>list.find(x=>Number(x.nutrientId)===id)).find(x=>x&&String(x.unitName||"").toLowerCase().replace(/μ|µ/g,"u")===expected&&cleanNum(x.value)!==null);
  values[k]=n?cleanNum(n.value):null;
 }
 if(keys.every(k=>values[k]===null))return null;
 return {id:"fdc-"+fdcId,fdcId,name:String(food.description).slice(0,100),category:"Online",portion:100,basis:"100g",source:"USDA FoodData Central",detail:String(food.dataType||"USDA result").slice(0,120),nutrients:values};
}
export async function searchUSDA(query,signal,fetcher=globalThis.fetch){
 const q=String(query||"").trim().slice(0,100);if(q.length<2)throw Error("Enter at least two characters.");
 // The public demo key is deliberately limited; no private key or account data.
 const params=new URLSearchParams({api_key:"DEMO_KEY",query:q,pageSize:"15",});
 const response=await fetcher("https://api.nal.usda.gov/fdc/v1/foods/search?"+params,{signal,credentials:"omit",referrerPolicy:"no-referrer"});
 if(response.status===429)throw Error("USDA's public demo lookup is rate limited. Use the offline library or enter label values.");
 if(!response.ok)throw Error("Online lookup unavailable. Use the offline library or manual entry.");
 const json=await response.json();return (json.foods||[]).map(mapUSDA).filter(Boolean);
}

// V20.1: use saved portions for quick logging, without changing stored schema.
export function portionChoices(basis,reference){
 const base=Number(reference)>0?Number(reference):basis==="serving"?1:100;
 return [.5,1,1.5,2].map(mult=>({mult,amount:Math.round(base*mult*100)/100})).filter(p=>p.amount>=.01&&p.amount<=(basis==="serving"?100:10000));
}
export function recentFoods(records,date,limit=6){
 const groups=new Map();
 for(const w of Object.values(records||{}))for(const [d,list] of Object.entries(w.nutrition||{})){
  if(d>date||!Array.isArray(list))continue;
  for(const entry of list){
   const key=JSON.stringify([entry.name,entry.basis,entry.nutrients,entry.source,entry.fdcId]);
   const old=groups.get(key);
   if(!old)groups.set(key,{entry,date:d,count:1});
   else {old.count++;if(d>=old.date){old.entry=entry;old.date=d}}
  }
 }
 return [...groups.values()].sort((a,b)=>b.count-a.count||b.date.localeCompare(a.date)).slice(0,limit).map(x=>x.entry);
}
export function previousMeals(records,date,limit=8){
 return Object.values(records||{}).flatMap(w=>Object.entries(w.nutrition||{}))
  .filter(([d,entries])=>d<date&&Array.isArray(entries)&&entries.length)
  .sort(([a],[b])=>b.localeCompare(a))
  .flatMap(([d,entries])=>MEALS.map(meal=>({date:d,meal,entries:entries.filter(e=>e.meal===meal)})).filter(g=>g.entries.length))
  .slice(0,limit);
}
export function repeatMeal(w,date,today,entries,ids){
 if(!Array.isArray(entries)||!entries.length||entries.length!==ids.length||new Set(ids).size!==ids.length)throw Error("Choose a meal to repeat.");
 // Work on a copy so invalid portions or the 60-entry limit cannot partially copy a meal.
 const next={...w,nutrition:{...(w.nutrition||{})}};
 entries.forEach((e,i)=>saveFood(next,date,today,e,ids[i]));
 return next;
}
