import {modelId,providerId,requireZeroPrice,publicOffer} from "./puter-offer"
import {privatePreview} from "./shelf"
import {instructions,sourceFor,validateTeaching,outputFormat} from "./teaching-plan"
import type {Step} from "./lesson"

type Account={is_temp?:boolean,subscribed?:boolean,paid_storage?:number}
type API={
 auth:{
  isSignedIn:()=>boolean
  signIn:(options:{attempt_temp_user_creation:boolean})=>Promise<unknown>
  getUser:()=>Promise<Account>
  getMonthlyUsage:()=>Promise<{allowanceInfo?:{remaining:number,monthUsageAllowance:number}}>
 }
 ai:{
  chat:(messages:{role:string,content:string}[],options:Record<string,unknown>)=>Promise<{message?:{content?:unknown}}>
  listModels:(provider:string)=>Promise<unknown[]>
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
  script.onload=()=>{clearTimeout(timer);if(typeof window.puter?.ai?.chat==="function"&&typeof window.puter.ai.listModels==="function"&&window.puter.auth)resolve(window.puter);else fail()}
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
  request.then(v=>{finish();resolve(v)},e=>{finish();reject(puterError(e))})
 })
}
export function puterError(e:unknown){
 const obj=e as {status?:number,code?:string,error?:{code?:string}}
 const code=obj?.error?.code||obj?.code
 if(obj?.status===402||code==="insufficient_funds")return Error("الحصّة مو متاحة. توقّفنا بدون شراء أو ترقية.")
 if(obj?.status===401||["token_missing","auth_required","authentication_required","invalid_token"].includes(code||""))
  return Error("جلسة Puter غير متاحة. ما راح نعيد الطلب تلقائيّاً.")
 if(code==="card_verification_required"||code==="phone_verification_required")
  return Error("Puter طلب تحقّق إضافي. أغلِق النافذة. لا تضيف بيانات دفع.")
 if(obj?.status===429||code==="rate_limit_exceeded")return Error("وصلنا حدّ الطلبات. توقّفنا بدون إعادة تلقائيّة.")
 return Error("تعذّر إكمال طلب Puter. الدرس الأصلي محفوظ. تگدر تكمّل على الجهاز.")
}
// Never promote a guest attempt to personal access. An existing free account requires
// separate permission and a declaration of no purchased credits (not exposed by this API).
export function checkAccount(user:Account,allowPersonal=false){
 const guest=user?.is_temp===true&&(user.subscribed===undefined||user.subscribed===false)
 const personal=allowPersonal&&user?.is_temp===false&&user.subscribed===false
 if(!(guest||personal)||user.subscribed===true||(user.paid_storage!==undefined&&user.paid_storage!==0))
  throw Error("ما تأكّدنا من جلسة مجانية مسموحة. توقّفنا قبل إرسال النص.")
}
export function checkAllowance(info?:{remaining:number,monthUsageAllowance:number}){
 if(!info||!Number.isFinite(info.remaining)||!Number.isFinite(info.monthUsageAllowance)||
   info.remaining<=0||info.monthUsageAllowance<=0||info.remaining>info.monthUsageAllowance)
  throw Error("ما قدرنا نتأكّد من الحصّة المجانية. توقفنا قبل التوليد.")
}
async function check(api:API,signal:AbortSignal,personal:boolean){
 signal.throwIfAborted()
 if(!privatePreview||!api.auth.isSignedIn())throw Error("جلسة Puter غير متاحة. ما أرسلنا نص جديد.")
 const user=await bounded(api.auth.getUser(),signal,18000)
 checkAccount(user,personal)
 const meter=await bounded(api.auth.getMonthlyUsage(),signal,18000)
 checkAllowance(meter?.allowanceInfo)
 signal.throwIfAborted()
}
// Call directly from a tap after loading the SDK so Safari can open its authorization window.
export async function puterSession(api:API,signal:AbortSignal,consent:boolean,personal=false){
 if(!privatePreview||!consent)throw Error("نحتاج موافقتك أولاً.")
 signal.throwIfAborted()
 if(!api.auth.isSignedIn()){
  try{await bounded(api.auth.signIn({attempt_temp_user_creation:!personal}),signal,75000)}
  catch{throw Error("ما اكتملت المصادقة مع Puter. ما أرسلنا المحاضرة. تگدر تكمّل محلياً.")}
 }
 await check(api,signal,personal)
 requireZeroPrice(await bounded(api.ai.listModels(providerId),signal,20000))
}
function readAnswer(content:unknown){
 if(typeof content==="string")return content
 if(Array.isArray(content)&&content.every(v=>v?.type==="text"&&typeof v.text==="string"))
  return content.map(v=>v.text).join("")
 throw Error("Puter ما رجّع شرح نصّي. ما اعتمدنا جواب ناقص.")
}
export function chatOptions(signal:AbortSignal){
 return {model:modelId,provider:providerId,fallback:false,stream:false,max_tokens:3000,temperature:0.25,signal,outputFormat}
}
// Open the popup from an explicit tap. A later tap starts processing the lesson.
export function puterTeacher(api:API,signal:AbortSignal,consent:boolean,personal=false){
 if(!privatePreview||!consent)throw Error("ما عدنا موافقة لإرسال النصّ.")
 return {
  async teach(step:Step){
   await check(api,signal,personal)
   const models=await bounded(api.ai.listModels(providerId),signal,20000)
   requireZeroPrice(models)
   // The SDK caches listModels. Require a fresh anonymous quote too.
   await publicOffer(signal)
   signal.throwIfAborted()
   if(!api.auth.isSignedIn())throw Error("انتهت جلسة Puter قبل إرسال الفقرة.")
   const result=await bounded(api.ai.chat([
    {role:"system",content:instructions},
    {role:"user",content:JSON.stringify(sourceFor(step))}
   ],chatOptions(signal)),signal,125000)
   return validateTeaching(step,readAnswer(result.message?.content))
  }
 }
}
