import type {Delivery} from "./lesson"
import {privatePreview} from "./shelf"
import {instructions,sourceFor,validateTeaching} from "./teaching-plan"
import type {Step} from "./lesson"

type API={
 auth:{
  isSignedIn:()=>boolean
  signIn:(options:{attempt_temp_user_creation:true})=>Promise<unknown>
  getUser:()=>Promise<{is_temp?:boolean}>
  getMonthlyUsage:()=>Promise<{allowanceInfo?:{remaining:number,monthUsageAllowance:number}}>
 }
 ai:{
  chat:(messages:{role:string,content:string}[],options:Record<string,unknown>)=>Promise<{message?:{content?:unknown}}>
  txt2speech:(text:string,options:Record<string,unknown>)=>Promise<HTMLAudioElement>
 }
}
declare global {interface Window {puter?:API}}
let loading:Promise<API>|undefined
export function loadPuter(consent:boolean):Promise<API>{
 if(!privatePreview||!consent)throw Error("Puter متاح بعد الموافقة في التجربة الخاصة فقط.")
 if(loading)return loading
 loading=new Promise<API>((resolve,reject)=>{
  const script=document.createElement("script")
  const fail=()=>{clearTimeout(timer);script.remove();reject(Error("تعذّر تحميل Puter. ما أرسلنا نص المحاضرة."))}
  const timer=setTimeout(fail,20000)
  script.src="https://js.puter.com/v2/"
  script.referrerPolicy="no-referrer"
  script.onload=()=>{clearTimeout(timer);if(window.puter?.ai&&window.puter.auth)resolve(window.puter);else fail()}
  script.onerror=fail
  document.head.appendChild(script)
 }).catch(error=>{loading=undefined;throw error})
 return loading
}
async function bounded<T>(request:Promise<T>,signal:AbortSignal,ms:number):Promise<T>{
 signal.throwIfAborted()
 return new Promise<T>((resolve,reject)=>{
  const finish=()=>{clearTimeout(timer);signal.removeEventListener("abort",cancel)}
  const cancel=()=>{finish();reject(signal.reason)}
  const timer=setTimeout(()=>{finish();reject(Error("انتهى وقت الانتظار. قد يكتمل الطلب الجاري عند المزوّد. ما أعدنا إرساله."))},ms)
  signal.addEventListener("abort",cancel,{once:true})
  request.then(v=>{finish();resolve(v)},()=>{finish();reject(Error("ما اكتمل طلب Puter. تحقّق من توفّر جلسة الضيف والحصّة المجانية. ماكو دفع أو إعادة تلقائية."))})
 })
}
export function freeGuest(temporary:unknown,info?:{remaining:number,monthUsageAllowance:number}){
 if(temporary!==true)throw Error("التجربة تقبل جلسة ضيف مؤقتة فقط. أوقفنا الطلب قبل استخدام أي حساب شخصي.")
 if(!info||!Number.isFinite(info.remaining)||!Number.isFinite(info.monthUsageAllowance)||
   info.remaining<=0||info.monthUsageAllowance<=0||info.remaining>info.monthUsageAllowance)
  throw Error("ما قدرنا نتأكّد من الحصّة المجانية. توقفنا قبل التوليد.")
}
async function check(api:API,signal:AbortSignal){
 signal.throwIfAborted()
 if(!privatePreview||!api.auth.isSignedIn())throw Error("جلسة الضيف غير متاحة. ما أرسلنا نص جديد.")
 const user=await bounded(api.auth.getUser(),signal,18000)
 if(user?.is_temp!==true)throw Error("Puter ما وفّر جلسة ضيف مؤقتة. ما راح نستخدم حسابك الشخصي.")
 const meter=await bounded(api.auth.getMonthlyUsage(),signal,18000)
 freeGuest(user.is_temp,meter?.allowanceInfo)
 signal.throwIfAborted()
}
// Call directly from a tap after loading the SDK so Safari can open its authorization window.
export async function guestSession(api:API,signal:AbortSignal,consent:boolean){
 if(!privatePreview||!consent)throw Error("نحتاج موافقتك أولاً.")
 signal.throwIfAborted()
 if(!api.auth.isSignedIn())await bounded(api.auth.signIn({attempt_temp_user_creation:true}),signal,75000)
 await check(api,signal)
 return {
  async teach(step:Step){
   await check(api,signal)
   const result=await bounded(api.ai.chat([
    {role:"system",content:instructions},
    {role:"user",content:JSON.stringify(sourceFor(step))}
   ],{model:"gpt-4.1-mini",stream:false,max_tokens:3000,temperature:0.25}),signal,125000)
   return validateTeaching(step,result.message?.content)
  },
  async synth(d:Delivery){
   await check(api,signal)
   const performance={playful:"Warm, slight smile on the mnemonic, no laughter.",firm:"Brief, crisp emphasis on the contrast. Never shout.",serious:"Precise and sober. Slow down before a number, unit or negation.",calm:"Calm, patient, pause after the question."}
   const audio=await bounded(api.ai.txt2speech(d.speech,{
    provider:"gemini",model:"gemini-3.8-flash-lite-tts",voice:"Charon",
    instructions:"Read only the exact script as a male Iraqi medical lecturer speaking conversational Baghdadi Arabic. Clear Iraqi گ and چ, no formal case endings. Pronounce English medical terms accurately. "+performance[d.tone]
   }),signal,130000)
   if(!audio?.src||!(/^(?:data:audio\/|blob:)/.test(audio.src)))throw Error("ما رجع تسجيل صوتي محلي من Puter.")
   try{
    const result=await fetch(audio.src,{signal})
    if(!result.ok)throw Error("تعذّر استلام التسجيل.")
    return await result.blob()
   }finally{if(audio.src.startsWith("blob:"))URL.revokeObjectURL(audio.src)}
  }
 }
}
