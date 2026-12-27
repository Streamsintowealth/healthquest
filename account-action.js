import {firebaseConfig} from "./firebase-config.js";
const $=id=>document.getElementById(id);
const status=(title,message)=>{$("actionTitle").textContent=title;$("actionMessage").textContent=message};
const params=new URLSearchParams(location.search),mode=params.get("mode"),code=params.get("oobCode"),key=params.get("apiKey");
// Remove the one-time action code from visible URL/history; never forward it.
history.replaceState(null,"",location.pathname);
function fail(e){console.warn("Account action failed:",e?.code||"unknown");$("resetForm").hidden=true;$("recoverSubmit").hidden=true;status("Link unavailable","The link may have expired or already been used. Return to Health Quest and request a new email if necessary.")}
async function main(){
 if(!firebaseConfig.apiKey||!firebaseConfig.projectId){status("Setup required","Your Firebase configuration is missing. Contact the website owner.");return}
 if(!code||!["verifyEmail","resetPassword","recoverEmail","verifyAndChangeEmail"].includes(mode)||key&&key!==firebaseConfig.apiKey){status("Invalid account link","Open the most recent account email from Health Quest.");return}
 try{
 const base="https://www.gstatic.com/firebasejs/11.10.0/",[a,F]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js")]);
 const app=a.initializeApp(firebaseConfig),auth=F.getAuth(app);
 // Wait for existing Firebase auth persistence before signing out or verifying.
 await auth.authStateReady();
 const redirect=async kind=>{await F.signOut(auth);location.replace(new URL("./?signin="+kind,location.href).href)};
 if(mode==="verifyEmail"||mode==="verifyAndChangeEmail"){
  await F.applyActionCode(auth,code);status("Email verified!","Redirecting you to the sign-in screen…");await redirect("verified");return;
 }
 if(mode==="resetPassword"){
  await F.verifyPasswordResetCode(auth,code);status("Choose a new password","Enter and confirm your new password.");$("resetForm").hidden=false;
  $("resetForm").onsubmit=async e=>{e.preventDefault();const pass=$("newPassword").value,confirm=$("confirmPassword").value;if(pass!==confirm){status("Choose a new password","Your passwords do not match.");return}
   $("resetSubmit").disabled=true;try{await F.confirmPasswordReset(auth,code,pass);status("Password updated","Redirecting you to sign in…");await redirect("reset")}catch(e){status("Password update failed",e?.code==="auth/weak-password"?"Choose a stronger password.":"This link may be expired. Request a new reset email.");$("resetSubmit").disabled=false}};
  return;
 }
 const info=await F.checkActionCode(auth,code);status("Restore your email address","If you did not request an email change, confirm below to restore your earlier email address.");$("recoverSubmit").hidden=false;
 $("recoverSubmit").onclick=async()=>{$("recoverSubmit").disabled=true;try{await F.applyActionCode(auth,code);if(info?.data?.email){try{await F.sendPasswordResetEmail(auth,info.data.email,{url:new URL("./?signin=return",location.href).href,handleCodeInApp:false})}catch{}}status("Email restored","Redirecting to sign in…");await redirect("restored")}catch(e){fail(e)}};
 }catch(e){fail(e)}
}
main();
