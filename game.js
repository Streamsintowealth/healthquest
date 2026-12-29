// Original, short, non-musical game earcons. No downloaded media or autoplay.
// A user gesture unlocks Web Audio on mobile; a saved account preference controls it.
let ctx=null,lastAt=0,disabled=false;
export function unlockGameAudio(){
 if(disabled)return;
 try{
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  ctx??=new Audio();
  if(ctx.state==="suspended")void ctx.resume().catch(()=>{});
 }catch{disabled=true}
}
const SOUNDS={
 xp:[[0,620,.075,.075,"sine"],[.045,930,.075,.028,"triangle"]],
 goal:[[0,540,.11,.09,"triangle"],[.085,830,.13,.07,"sine"],[.14,1100,.13,.04,"sine"]],
 combo:[[0,670,.12,.08,"triangle"],[.065,950,.10,.065,"sine"],[.14,1320,.14,.04,"sine"]],
 bonus:[[0,880,.10,.06,"sine"],[.06,1320,.13,.045,"triangle"]],
 quest:[[0,440,.14,.08,"triangle"],[.1,660,.16,.09,"sine"],[.2,880,.24,.07,"triangle"],[.23,1320,.28,.035,"sine"]],
 level:[[0,520,.12,.075,"triangle"],[.09,780,.14,.08,"sine"],[.19,1040,.17,.08,"triangle"],[.28,1560,.26,.04,"sine"]],
 chest:[[0,360,.10,.08,"triangle"],[.08,720,.12,.07,"triangle"],[.16,1080,.16,.055,"sine"],[.22,1440,.25,.04,"sine"]],
 victory:[[0,450,.17,.075,"triangle"],[.12,720,.18,.07,"sine"],[.24,1080,.30,.07,"triangle"],[.27,1440,.33,.045,"sine"]],
 select:[[0,740,.07,.055,"sine"]]
};
export function playGameSound(type,enabled=true){
 if(!enabled||!ctx||ctx.state!=="running")return;
 try{
  const now=ctx.currentTime;
  if(type==="xp"&&now-lastAt<.09)return;
  lastAt=now;
  const master=ctx.createGain();master.gain.value=.58;master.connect(ctx.destination);
  const events=SOUNDS[type]||SOUNDS.select;
  for(const [delay,hz,len,volume,wave] of events){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=now+delay+.006;
   osc.type=wave;osc.frequency.setValueAtTime(hz,t);gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(volume,t+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,t+len);
   osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+len+.018);
   osc.onended=()=>{try{osc.disconnect();gain.disconnect()}catch{}};
  }
  setTimeout(()=>{try{master.disconnect()}catch{}},950);
 }catch{}
}
