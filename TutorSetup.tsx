import {useEffect,useRef,useState} from "react"
import {AudioLines,BookOpen,Check,LoaderCircle,LockKeyhole} from "lucide-react"
import type {Item} from "./shelf"
import type {LectureSource} from "./lecture-source"
import {loadPuter,puterSession,puterTeacher,type Session} from "./puter"
import {publicOffer} from "./puter-offer"
import {prepareTutor} from "./recordings"

type SetupProps={source:LectureSource,repair?:Item,scope:string,finish:(item:Item)=>void,back:()=>void}
type API=Awaited<ReturnType<typeof loadPuter>>
export default function TutorSetup({source,repair,scope,finish,back}:SetupProps){
 const [sound,setSound]=useState(!!repair)
 const [connect,setConnect]=useState(false),[free,confirmFree]=useState(false)
 const [consent,agree]=useState(false),[speech,allowSpeech]=useState(false)
 const [priced,setPriced]=useState(false),[account,link]=useState<Session>()
 const [sdk,set]=useState<API>(),[working,progress]=useState(""),[error,warn]=useState("")
 const ctrl=useRef<AbortController|null>(null)
 const clips=source.steps.reduce((n,s)=>n+s.points.length,0)
 useEffect(()=>()=>{ctrl.current?.abort()},[])
 function resetApproval(){
  link(undefined);confirmFree(false);agree(false);allowSpeech(false)
 }
 function choose(audio:boolean){
  setSound(audio);agree(false);allowSpeech(false);warn("")
 }
 function cancel(){
  ctrl.current?.abort();ctrl.current=null
  progress("");resetApproval()
  warn("توقّف التحضير. الطلب الجاري ممكن يكتمل عند المزوّد.")
 }
 async function start(change=false){
  if(ctrl.current)return
  const ticket=ctrl.current=new AbortController(),signal=ticket.signal
  const report=(s:string)=>{if(!signal.aborted)progress(s)}
  warn("")
  try{
   if(!priced){
    report("أفحص سعر نموذج الشرح…")
    await publicOffer(signal)
    if(!signal.aborted)setPriced(true)
    return
   }
   if(!sdk){
    report("أجهّز تسجيل الدخول بدون إرسال المحاضرة…")
    const api=await loadPuter(connect)
    if(!signal.aborted)set(api)
    return
   }
   if(!account||change){
    resetApproval()
    report("أتحقّق من حساب Puter والحصّة…")
    const result=await puterSession(sdk,signal,connect,change)
    if(!signal.aborted)link(result)
    return
   }
   if(!free||!consent||(sound&&!speech))throw Error("أكّد الحساب وموافقتك قبل التحضير.")
   const provider=puterTeacher(sdk,signal,account,{freeAccount:free,sendText:consent,useAllowance:sound&&speech})
   const result=await prepareTutor(source,scope,account.uuid,sound?"audio":"text",signal,report,provider,repair)
   if(!signal.aborted)finish(result)
  }catch(e){
   if(!signal.aborted){
    resetApproval()
    warn(e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"ما اكتمل التحضير. توقّفنا بدون إعادة الطلب.")
   }
  }finally{
   if(ctrl.current===ticket){ctrl.current=null;progress("")}
  }
 }
 const disabled=account?(!free||!consent||sound&&!speech):priced&&!connect
 const action=!priced?"فحص السعر قبل تسجيل الدخول":!sdk?"تهيئة Puter":!account?
  (sdk.auth.isSignedIn()?"تأكيد حساب Puter":"تسجيل الدخول إلى Puter"):
  repair?"استكمال تسجيلات Gemini":sound?"حضّر الشرح والصوت":"حضّر الشرح النصّي"
 return <section className="setup stack">
 <div><b dir="auto">{source.title}</b><p>{source.steps.length} أجزاء · {clips} نقاط على السبّورة</p></div>
 {working?<><div className="filled" role="status"><LoaderCircle className="spin"/> {working}</div>
 <button className="secondary" onClick={cancel}>إيقاف التحضير</button></>:<>
 <details className="engine sourcePreview"><summary>{repair?"راجع نصّ التسجيل":"راجع نص المحاضرة"}</summary>
 {!!source.skipped?.length&&<p className="skipped">صفحات بدون نص كافي · {source.skipped.join("، ")}</p>}
 {source.steps.map((step,i)=><section key={i} data-page={step.page}><b dir="auto">{step.term}</b>
 <p dir="auto">{repair?repair.book.steps[i].delivery?.map(d=>d.speech).join("\n"):step.passage}</p></section>)}</details>
 {!priced?<><p>سجّل بحساب Puter مجاني لتحضير النص عبر Gemma 4 31B. صوت Gemini · Charon اختياري بعد فحص رصيد الشراء والحصّة.</p>
 <small>الفحص يطلب قائمة الأسعار فقط. ما يفتح تسجيل دخول وما يرسل المحاضرة.</small></>:<>
 {!account?<><div role="status" className="filled"><Check/>سعر نموذج الشرح صفر وقت الفحص. الصوت يستهلك من حصّتك.</div>
 <small>نحمّل أداة الربط من هالصفحة. نافذة الدخول الرسمية تابعة لـ Puter وممكن تستخدم تحليلات خارجية. إذا طُلب دفع أو ترقية، أغلقها.</small>
 <label><input type="checkbox" checked={connect} onChange={e=>setConnect(e.target.checked)}/>أوافق على ربط حسابي بـ Puter بدون إرسال المحاضرة.</label></>:<>
 <div role="status" className="filled"><Check/><bdi>{account.name}</bdi> · المتبقّي من الحصّة {Math.floor(100*account.remaining/account.monthUsageAllowance)}٪</div>
 {!repair&&<div className="pair">
 <button className="secondary" aria-pressed={sound} onClick={()=>choose(true)}><AudioLines/>شرح وصوت عراقي</button>
 <button className="secondary" aria-pressed={!sound} onClick={()=>choose(false)}><BookOpen/>شرح نصّي</button></div>}
 <small>{repair?"نرسل نصّ المقاطع الناقصة فقط.":"نرسل عناوين الفقرات وسطورها إلى Puter وGoogle للشرح، بحد أقصى "+source.steps.length+" طلب."} الملف وملاحظاتك تبقى هنا. لا تستخدم بيانات مرضى.</small>
 <label><input type="checkbox" checked={free} onChange={e=>confirmFree(e.target.checked)}/>أؤكّد أن هذا الحساب مجاني، بدون اشتراك أو رصيد مشتَرى.</label>
 <label><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>أوافق على إرسال النص إلى Puter وGoogle لهذا الدرس.</label>
 {sound&&<><small>صوت Gemini · Charon يستهلك من الحصّة حتى لو فشل بعض الطلبات. نتحقّق من الحصّة قبل كل مقطع. ممكن ما تكفي حتى لطلب قصير. إذا ما ثبت إنّ الرصيد المشترى صفر والحصّة تكفي للحجز الكامل، نوقف قبل إرسال المقطع.</small>
 <label><input type="checkbox" checked={speech} onChange={e=>allowSpeech(e.target.checked)}/>أوافق على تسجيل النص المُشكّل من حصّتي المجانية، بحدّ أقصى {clips} مقاطع.</label></>}
 </>}
 </>}
 {error&&<div role="alert" className="alert">{error}</div>}
 <button className="primary" disabled={disabled} onClick={()=>start()}>
 {account?<Check/>:<LockKeyhole/>}{action}</button>
 {sdk&&connect&&sdk.auth.isSignedIn()&&<button className="secondary" onClick={()=>start(true)}>تبديل حساب Puter</button>}
 <button className="secondary" onClick={back}>إلغاء</button>
 <small>{repair?"تبقى التسجيلات الموجودة محفوظة.":"ينضاف الدرس إلى مكتبتك بعد اكتمال التحضير فقط."} التسجيلات تبقى بهالمتصفّح.</small>
 </>}
 </section>
}
