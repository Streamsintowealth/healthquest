// User-created avatars: editable original portrait builder, or a small uploaded photo.
export const AVATAR_LIMIT=24000;
export const avatarChoices={
 skin:[["Warm fair","#f2c59c"],["Golden tan","#d89a60"],["Warm brown","#b8794b"],["Deep brown","#79503a"],["Rich dark","#4c3025"],["Neutral medium","#bb866c"]],
 hair:[["Short / fade","short"],["Natural curls","curly"],["Long locs","locs"],["Braids","braids"],["Close crop","crop"],["Bald","bald"]],
 hairColor:[["Black","#201d1a"],["Dark brown","#473125"],["Chestnut","#895332"],["Copper","#b15b3b"],["Silver","#b9bbc0"],["Blond","#d0ac6b"]],
 top:[["Emerald","#247f61"],["Gold","#b48a37"],["Charcoal","#263236"],["Ocean","#306f9b"],["Berry","#874d73"],["Ivory","#ded5bd"]],
 backdrop:[["Forest","#1d5043"],["Sunset","#ad6c37"],["Slate","#475767"],["Plum","#634b75"],["Sky","#5e879c"],["Sand","#b09562"]],
 facialHair:[["None","none"],["Beard","beard"],["Goatee","goatee"]],
 accessory:[["None","none"],["Glasses","glasses"],["Headband","headband"],["Stud earrings","earrings"]]
};
export const defaultAvatarPrefs=Object.fromEntries(Object.entries(avatarChoices).map(([k,v])=>[k,v[0][1]]));
export function validPrefs(s){return Object.fromEntries(Object.entries(avatarChoices).map(([k,v])=>[k,v.some(x=>x[1]===s?.[k])?s[k]:v[0][1]]))}
export function validAvatar(s){return typeof s==="string"&&s.length<=AVATAR_LIMIT&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s)?s:""}
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function rounded(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function encode(canvas){for(const q of [.82,.7,.56,.42,.3]){const s=canvas.toDataURL("image/jpeg",q);if(validAvatar(s))return s}throw Error("Avatar could not be compressed. Choose a different image.")}
function makeCanvas(){const c=document.createElement("canvas");c.width=160;c.height=160;return c}
export function drawAvatar(raw){const p=validPrefs(raw),c=makeCanvas(),g=c.getContext("2d",{alpha:false}),cx=80;
 const grad=g.createLinearGradient(12,5,149,158);grad.addColorStop(0,p.backdrop);grad.addColorStop(1,"#10271f");g.fillStyle=grad;g.fillRect(0,0,160,160);ellipse(g,80,68,61,61,"#ffffff12");
 if(p.hair==="locs"||p.hair==="braids"){for(let i=0;i<9;i++){const x=36+i*11;rounded(g,x,20,12,104,6,p.hairColor);if(p.hair==="braids"){g.strokeStyle="#ffffff22";g.lineWidth=2;for(let y=39;y<111;y+=9){g.beginPath();g.moveTo(x+2,y);g.lineTo(x+10,y+5);g.stroke()}}}}
 // Shoulders, neck and face.
 ellipse(g,cx,163,66,49,p.top);rounded(g,65,94,30,42,13,p.skin);
 ellipse(g,47,74,9,13,p.skin);ellipse(g,113,74,9,13,p.skin);
 ellipse(g,cx,69,37,46,p.skin);
 ellipse(g,80,75,32,38,"#ffffff08");
 if(p.hair!=="bald"){g.fillStyle=p.hairColor;g.beginPath();g.ellipse(80,44,39,p.hair==="crop"?23:31,0,Math.PI,Math.PI*2);g.lineTo(118,54);g.quadraticCurveTo(108,42,96,43);g.quadraticCurveTo(64,32,43,55);g.closePath();g.fill();
  if(p.hair==="curly"){for(let i=0;i<13;i++){const x=43+(i%7)*12,y=i<7?31:22;ellipse(g,x,y,12,12,p.hairColor)}}
  if(p.hair==="locs"||p.hair==="braids"){for(let i=0;i<8;i++){const x=44+i*10;rounded(g,x,21,10,35,5,p.hairColor);if(p.hair==="braids"){g.strokeStyle="#ffffff28";g.lineWidth=1.5;for(let y=27;y<50;y+=7){g.beginPath();g.moveTo(x+2,y);g.lineTo(x+8,y+4);g.stroke()}}}}}
 // eyebrows, eyes, nose and smile.
 g.strokeStyle=p.hairColor;g.lineWidth=3;g.lineCap="round";for(const x of [64,96]){g.beginPath();g.moveTo(x-7,58);g.quadraticCurveTo(x,55,x+7,58);g.stroke();ellipse(g,x,67,7,4.4,"#f5ebdc");ellipse(g,x,67,3.5,3.5,"#262120");ellipse(g,x+1,66,1,1,"#fff")}
 g.strokeStyle="#51392955";g.lineWidth=2;g.beginPath();g.moveTo(80,70);g.lineTo(77,80);g.quadraticCurveTo(82,83,85,80);g.stroke();
 if(p.facialHair==="beard"){g.fillStyle=p.hairColor;g.beginPath();g.moveTo(47,81);g.quadraticCurveTo(53,107,80,111);g.quadraticCurveTo(107,107,113,81);g.quadraticCurveTo(103,84,95,88);g.quadraticCurveTo(80,83,65,88);g.quadraticCurveTo(57,84,47,81);g.fill()}else if(p.facialHair==="goatee"){ellipse(g,80,103,12,7,p.hairColor);rounded(g,68,85,24,3,2,p.hairColor)}
 g.strokeStyle=p.facialHair==="beard"?"#e1b8a1":"#653c38";g.lineWidth=2;g.beginPath();g.moveTo(70,92);g.quadraticCurveTo(80,99,90,92);g.stroke();
 if(p.accessory==="glasses"){g.strokeStyle="#1c2423";g.lineWidth=3;for(const x of [64,96]){g.beginPath();g.roundRect(x-12,60,24,15,5);g.stroke()}g.beginPath();g.moveTo(76,66);g.lineTo(84,66);g.stroke()}
 if(p.accessory==="headband"){rounded(g,43,41,74,11,4,p.top)}
 if(p.accessory==="earrings"){ellipse(g,46,83,3,3,"#fbd886");ellipse(g,114,83,3,3,"#fbd886")}
 // Collar.
 g.strokeStyle="#ffffff33";g.lineWidth=3;g.beginPath();g.arc(80,107,22,0.22,Math.PI-.22);g.stroke();
 return encode(c);
}
export async function photoAvatar(file){if(!file||!file.type.startsWith("image/"))throw Error("Choose an image file.");if(file.size>20*1024*1024)throw Error("Choose a photo smaller than 20 MB.");
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h);if(!side)throw Error("Image could not be opened.");const c=makeCanvas(),g=c.getContext("2d",{alpha:false});g.fillStyle="#173b2e";g.fillRect(0,0,160,160);g.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,160,160);return encode(c)}finally{URL.revokeObjectURL(url)}}
