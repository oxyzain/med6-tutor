import {trustedWeb,privateConnection,type WebPuter} from "./private-puter"
import {voiceModel,requireSpeechBudget} from "./free-allowance"
import {modelId,providerId,publicOffer} from "./puter-offer"
import {privatePreview} from "./shelf"
import {instructions,sourceFor,validateTeaching,outputFormat,vocalized} from "./teaching-plan"
import type {Delivery} from "./lesson"
import type {SourceStep} from "./lecture-source"

type Account={uuid?:string,username?:string,is_temp?:boolean,subscribed?:boolean,paid_storage?:number}
type API=WebPuter
declare global {interface Window {puter?:API}}
let loading:Promise<API>|undefined
export function loadPuter(consent:boolean):Promise<API>{
 if(!privatePreview||!consent)throw Error("Puter متاح بعد الموافقة في التجربة الخاصة فقط.")
 if(loading)return loading
 loading=new Promise<API>((resolve,reject)=>{
  const script=document.createElement("script")
  const fail=()=>{clearTimeout(timer);script.remove();reject(Error("تعذّر تحميل Puter. ما أرسلنا نص المحاضرة."))}
  const timer=setTimeout(fail,20000)
  if(window.top!==window.self||Array.from(new URL(location.href).searchParams.keys()).some(k=>/^puter[._]/i.test(k)))return fail()
  Object.assign(window,{puter_socket_enabled:false})
  script.src="./puter-2.6.5.js"
  script.referrerPolicy="no-referrer"
  script.onload=()=>{clearTimeout(timer);try{resolve(trustedWeb(window.puter))}catch{fail()}}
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
 if(e instanceof Error&&/[ء-ي]/.test(e.message))return e
 const code=typeof obj?.error==="string"?obj.error:obj?.error?.code||obj?.code
 if(code==="popup_blocked")return Error("المتصفّح منع نافذة Puter. افتحها من زر تسجيل الدخول.")
 if(code==="auth_window_closed"||code==="auth_timeout")return Error("ما اكتمل تسجيل الدخول. ما أرسلنا نص المحاضرة.")
 if(obj?.status===402||code==="insufficient_funds"||code==="subscription_required")return Error("الحصّة مو متاحة. توقّفنا بدون شراء أو ترقية.")
 if(obj?.status===401||["token_missing","auth_required","authentication_required","invalid_token"].includes(code||""))
  return Error("جلسة Puter غير متاحة. ما راح نعيد الطلب تلقائيّاً.")
 if(code==="card_verification_required"||code==="phone_verification_required")
  return Error("Puter طلب تحقّق إضافي. أغلِق النافذة. لا تضيف بيانات دفع.")
 if(obj?.status===429||code==="rate_limit_exceeded")return Error("وصلنا حدّ الطلبات. توقّفنا بدون إعادة تلقائيّة.")
 return Error("تعذّر إكمال طلب Puter. توقّف التحضير. ما أعدنا إرسال الطلب.")
}
// Always check the server-side account identity, including on resumed jobs.
export function checkAccount(user:Account,expected?:string){
 if(!user?.uuid||typeof user.uuid!=="string"||!user.uuid.trim()||user.is_temp!==false||user.subscribed!==false||
    (user.paid_storage!==undefined&&user.paid_storage!==0))
  throw Error("نحتاج حساب Puter شخصي مجاني، بدون اشتراك أو رصيد مشتَرى.")
 if(expected!==undefined&&expected!==user.uuid)
  throw Error("تغيّر حساب Puter. توقّف التحضير. أكّد الحساب مرّة ثانية.")
 return user.uuid
}
export function checkAllowance(info?:{remaining:number,monthUsageAllowance:number}){
 if(!info||!Number.isFinite(info.remaining)||!Number.isFinite(info.monthUsageAllowance)||
   info.remaining<=0||info.monthUsageAllowance<=0||info.remaining>info.monthUsageAllowance)
  throw Error("ما قدرنا نتأكّد من الحصّة المجانية. توقّف التحضير.")
}
async function check(api:API,signal:AbortSignal,connection:ReturnType<typeof privateConnection>,expected?:string){
 signal.throwIfAborted()
 if(!privatePreview||!api.auth.isSignedIn())throw Error("جلسة Puter غير متاحة. ما أرسلنا نص جديد.")
 const user=await bounded(connection.user(),signal,18000)
 const uuid=checkAccount(user,expected)
 const meter=await bounded(connection.meter(),signal,20000)
 checkAllowance(meter)
 connection.same()
 return {uuid,name:user.username||"حساب Puter",...meter}
}
// Call directly from a tap after loading the SDK so Safari can open its authorization window.
export async function puterSession(api:API,signal:AbortSignal,consent:boolean,switchAccount=false,
 onPhase?:(phase:"popup"|"account")=>void){
 if(!privatePreview||!consent)throw Error("نحتاج موافقتك أولاً.")
 signal.throwIfAborted()
 if(switchAccount||!api.auth.isSignedIn()){
  onPhase?.("popup")
  await bounded(api.auth.signIn({attempt_temp_user_creation:false,request_auth:true}),signal,300000)
 }
 const connection=privateConnection(api,signal)
 onPhase?.("account")
 const account=await check(api,signal,connection)
 await bounded(connection.quote(),signal,20000)
 return account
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
export const speechModel=voiceModel
export function speechOptions(tone:Delivery["tone"]){
 const direction={
  playful:"A small smile and a light, quick question. Never laugh at the patient.",
  firm:"Brief, precise and respectful. Stress the contrast or the negation, then pause. Never shout.",
  serious:"Sober and measured. Slow down on risks, units, doses and warnings. No humor.",
  calm:"Explain one clue at a time. Give the student a short thinking pause after each question."
 }
 return {provider:"gemini",model:speechModel,voice:"Charon",
  instructions:"Read only the exact supplied script. You are a male Iraqi medical lecturer from Baghdad speaking naturally to one student. Keep the same warm, clear voice throughout. Follow the vowel marks, use colloquial Iraqi pronunciation including گ and چ, and avoid formal Arabic case endings. Keep clinical English fluent. Never paraphrase or omit numbers or negations. "+direction[tone]}
}
// Only accept in-memory SDK audio. Never follow a provider-supplied external URL.
export async function speechBlob(src:string,signal:AbortSignal){
 if(!src||!/^(?:blob:|data:(?:audio\/[\w.+-]+|application\/octet-stream)?;base64,)/i.test(src))
  throw Error("ما استلمنا ملف صوت من Puter.")
 try{
  const r=await fetch(src,{signal,credentials:"omit",redirect:"error"})
  if(!r.ok)throw Error("فشل استلام التسجيل.")
  const bytes=new Uint8Array(await r.arrayBuffer())
  const tag=(i:number)=>String.fromCharCode(...bytes.subarray(i,i+4))
  if(bytes.length<100||bytes.length>16*1024*1024||tag(0)!=="RIFF"||tag(8)!=="WAVE")
   throw Error("تسجيل Gemini غير صالح.")
  return new Blob([bytes],{type:"audio/wav"})
 }finally{if(src.startsWith("blob:"))URL.revokeObjectURL(src)}
}
export type Session=Awaited<ReturnType<typeof puterSession>>
export type Approval={freeAccount:boolean,sendText:boolean,useAllowance:boolean}
export function puterTeacher(api:API,signal:AbortSignal,session:Session,approval:Approval){
 if(!privatePreview||!session?.uuid||!approval.freeAccount||!approval.sendText)
  throw Error("نحتاج تأكيد حساب مجاني وموافقة على إرسال النصّ.")
 const uuid=session.uuid,audio=approval.useAllowance
 const connection=privateConnection(api,signal)
 const verify=()=>check(api,signal,connection,uuid)
 return {
  async teach(step:SourceStep){
   await verify()
   await bounded(connection.quote(),signal,20000)
   await publicOffer(signal)
   signal.throwIfAborted()
   const result=await bounded(connection.chat([
    {role:"system",content:instructions},
    {role:"user",content:JSON.stringify(sourceFor(step))}
   ],chatOptions(signal)),signal,150000)
   await verify()
   return validateTeaching(step,readAnswer(result.message?.content))
  },
  async synth(d:Delivery){
   if(!audio||!vocalized(d.speech))
    throw Error("توقّفنا قبل طلب الصوت. تأكّد من موافقة الحصّة والتشكيل وتوفّر Gemini.")
   const costs=await bounded(connection.rates(),signal,20000)
   requireSpeechBudget(await verify(),costs)
   signal.throwIfAborted()
   const recording=await bounded(connection.record(d.speech,speechOptions(d.tone)),signal,150000)
   const blob=await speechBlob(recording?.src,signal)
   await verify()
   return blob
  }
 }
}
