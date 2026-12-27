// Generic per-100g estimates, rounded; not an exact brand or recipe analysis.
// kcal, protein g, carbohydrate g, fat g, fiber g, total sugar g, sodium mg,
// potassium mg, calcium mg, iron mg, vitamin C mg. Missing values are null.
export const nutrientFields=[
 ["kcal","Energy","kcal"],["protein","Protein","g"],["carbs","Carbohydrates","g"],["fat","Fat","g"],["fiber","Fiber","g"],["sugar","Total sugar","g"],["sodium","Sodium","mg"],["potassium","Potassium","mg"],["calcium","Calcium","mg"],["iron","Iron","mg"],["vitc","Vitamin C","mg"]
];
const data=[
["Banana, raw",89,1.1,22.8,.3,2.6,12.2,1,358,5,.3,8.7],
["Apple with skin, raw",52,.3,13.8,.2,2.4,10.4,1,107,6,.1,4.6],
["Orange, raw",47,.9,11.8,.1,2.4,9.4,0,181,40,.1,53.2],
["Blueberries, raw",57,.7,14.5,.3,2.4,10,1,77,6,.3,9.7],
["Strawberries, raw",32,.7,7.7,.3,2,4.9,1,153,16,.4,58.8],
["Avocado, raw",160,2,8.5,14.7,6.7,.7,7,485,12,.6,10],
["Broccoli, raw",34,2.8,6.6,.4,2.6,1.7,33,316,47,.7,89.2],
["Carrot, raw",41,.9,9.6,.2,2.8,4.7,69,320,33,.3,5.9],
["Spinach, raw",23,2.9,3.6,.4,2.2,.4,79,558,99,2.7,28.1],
["Tomato, raw",18,.9,3.9,.2,1.2,2.6,5,237,10,.3,13.7],
["Potato, baked",93,2.5,21.2,.1,2.2,1.2,10,535,15,1.1,9.6],
["Sweet potato, baked",90,2,20.7,.2,3.3,6.5,36,475,38,.7,19.6],
["White rice, cooked",130,2.7,28.2,.3,.4,.1,1,35,10,.2,0],
["Brown rice, cooked",123,2.7,25.6,1,.6,.2,4,86,3,.6,0],
["Oatmeal, cooked with water",71,2.5,12,.15+1.4,1.7,.3,49,61,9,.9,0],
["Rolled oats, dry",379,13.2,67.7,6.5,10.1,1,6,362,52,4.3,0],
["Whole wheat bread",247,13,41,4.2,6.9,6,400,254,107,2.5,0],
["Pasta, cooked",158,5.8,30.9,.9,1.8,.6,1,44,7,1.3,0],
["Chicken breast, cooked skinless",165,31,0,3.6,0,0,74,256,15,1,0],
["Salmon, cooked",206,22,0,12.4,0,0,61,384,15,.3,0],
["Ground beef, 90% lean cooked",230,28,0,12,0,0,78,318,18,2.7,0],
["Egg, hard-boiled",155,12.6,1.1,10.6,0,1.1,124,126,50,1.2,0],
["Black beans, cooked unsalted",132,8.9,23.7,.5,8.7,.3,1,355,27,2.1,0],
["Lentils, cooked unsalted",116,9,20.1,.4,7.9,1.8,2,369,19,3.3,1.5],
["Chickpeas, cooked",164,8.9,27.4,2.6,7.6,4.8,7,291,49,2.9,1.3],
["Greek yogurt, plain nonfat",59,10.2,3.6,.4,0,3.2,36,141,110,.1,0],
["Whole milk",61,3.2,4.8,3.3,0,5,43,132,113,.03,0],
["Almonds, unsalted",579,21.2,21.6,49.9,12.5,4.4,1,733,269,3.7,0],
["Peanut butter, smooth",588,25,20,50,6,9,459,649,43,1.9,0],
["Olive oil",884,0,0,100,0,0,2,1,1,.6,0],
["Tofu, firm",144,17.3,2.8,8.7,2.3,.6,14,237,683,2.7,0],
["Water",0,0,0,0,0,0,null,null,null,null,0]
];
export const localFoods=data.map(([name,...values])=>({name,nutrients:Object.fromEntries(nutrientFields.map(([key],i)=>[key,values[i]??null])),source:"Generic estimate (per 100 g)"}));
export const blankNutrients=()=>Object.fromEntries(nutrientFields.map(([k])=>[k,null]));
const ids={kcal:1008,protein:1003,carbs:1005,fat:1004,fiber:1079,sugar:2000,sodium:1093,potassium:1092,calcium:1087,iron:1089,vitc:1162};
export async function searchUSDA(query,key="DEMO_KEY"){const url=new URL("https://api.nal.usda.gov/fdc/v1/foods/search");url.searchParams.set("api_key",key||"DEMO_KEY");url.searchParams.set("query",query);url.searchParams.set("pageSize","12");const response=await fetch(url,{signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});if(!response.ok)throw new Error("USDA lookup unavailable ("+response.status+"). Try another query, use your API key, or enter label values.");const data=await response.json();return (data.foods||[]).map(f=>{const nutrients=blankNutrients();for(const [k,num] of Object.entries(ids)){const n=f.foodNutrients?.find(n=>n.nutrientId===num);if(n&&Number.isFinite(n.value)&&n.value>=0)nutrients[k]=n.value;}if(nutrients.kcal===null){const alt=f.foodNutrients?.find(n=>[2047,2048].includes(n.nutrientId)&&n.unitName?.toLowerCase()==="kcal");if(alt&&Number.isFinite(alt.value))nutrients.kcal=alt.value;}return{name:f.description,nutrients,source:"USDA FoodData Central #"+f.fdcId}})}
