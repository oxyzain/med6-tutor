import {useEffect,useRef,useState} from "react"
import {AudioLines,BookOpen,Check,Cloud,LoaderCircle,LockKeyhole} from "lucide-react"
import {type Item} from "./shelf"
import {type Book} from "./lesson"
import {accepted,currentVoice,permit,stopRead} from "./speech"
import {loadPuter,puterSession} from "./puter"
import {prepareTutor} from "./recordings"

type Tutor=NonNullable<Book["tutor"]>
type SetupProps={source:Item,scope:string,finish:(item:Item)=>void,back:()=>void}
type API=Awaited<ReturnType<typeof loadPuter>>
export default function TutorSetup({source,scope,finish,back}:SetupProps){
 const {book}=source,repair=book.tutor
 const [engine,pick]=useState<Tutor["engine"]>(repair?.engine||"local")
 const [mode,select]=useState<Tutor["mode"]>(repair?.mode||"audio")
 const [consent,agree]=useState(false),[license,allow]=useState(accepted)
 const [personal,usePersonal]=useState(false)
 const [sdk,set]=useState<API>(),[working,progress]=useState(""),[error,warn]=useState("")
 const ctrl=useRef<AbortController|null>(null)
 const cloud=engine==="puter"
 const clips=book.steps.reduce((n,s)=>n+s.points.length,0)
 const count=(repair?0:book.steps.length)+(mode==="audio"?clips:0)
 useEffect(()=>()=>{ctrl.current?.abort()},[])
 async function start(){
  if(ctrl.current)return
  const ticket=ctrl.current=new AbortController(),signal=ticket.signal
  const report=(s:string)=>{if(!signal.aborted)progress(s)}
  warn("")
  try{
   if(cloud&&!sdk){
    report("أحمّل أداة Puter بدون إرسال نص…")
    const api=await loadPuter(consent)
    if(!signal.aborted)set(api)
    return
   }
   const tutor:Tutor=repair||{version:1,engine,mode,sourceId:book.id,voice:cloud?"Charon":currentVoice()}
   report(cloud?"أتحقّق من الجلسة والحصّة المجانية…":"أحضّر القارئ…")
   if(!cloud){
    if(!license)throw Error("اقرأ شروط القارئ قبل التفعيل.")
    permit(true);stopRead();window.dispatchEvent(new Event("m6-reader"))
   }
   const provider=cloud?await puterSession(sdk!,signal,consent,personal):undefined
   const result=await prepareTutor(source,scope,tutor,signal,report,provider)
   if(!signal.aborted)finish(result)
  }catch(e){
   if(!signal.aborted)warn(e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"تعذّر الاتصال. النسخة المحلية باقية.")
  }finally{
   if(ctrl.current===ticket){ctrl.current=null;progress("")}
  }
 }
 function choose(v:Tutor["engine"]){
  pick(v);usePersonal(false);agree(false);warn("");select("audio")
 }
 return <section className="setup stack">
 <div><b dir="auto">{book.title}</b><p>{book.steps.length} أجزاء · {clips} نقاط على السبّورة</p></div>
 {working?<><div className="filled" role="status"><LoaderCircle className="spin"/> {working}</div>
 <p>خَلِّ الصفحة مفتوحة. إذا توقّفت، المقاطع المحفوظة تبقى على الجهاز.</p>
 <button className="secondary" onClick={()=>{ctrl.current?.abort();ctrl.current=null;progress("");warn("توقّف التحضير. الطلب الجاري عند المزوّد ممكن يكتمل.")}}>إيقاف التحضير</button></>:<>
 {!repair&&<div className="pair">
 <button className="secondary" aria-pressed={!cloud} onClick={()=>choose("local")}><AudioLines/>قارئ محلّي</button>
 <button className="secondary" aria-pressed={cloud} onClick={()=>choose("puter")}><Cloud/>شرح Puter</button></div>}
 {cloud?<>{!repair&&<div className="pair">
 <button className="secondary" aria-pressed={mode==="audio"} onClick={()=>{select("audio");agree(false)}}><AudioLines/>شرح وصوت</button>
 <button className="secondary" aria-pressed={mode==="text"} onClick={()=>{select("text");agree(false)}}><BookOpen/>نص فقط</button></div>}
 <p>{repair?"نرسل نص الإلقاء الناقص للصوت.":"نرسل عنوان كل فقرة وسطورها إلى Puter للشرح عبر GPT-4.1 mini."} {mode==="audio"&&!repair&&"نرسل النص المُشكّل إلى Gemini لتحضير الصوت ويّا الشرح."} ما نرسل الملف الأصلي أو الملاحظات. لا تستخدم بيانات مرضى.</p>
 <small>بحد أقصى {count} طلب توليد في هالمحاولة من الحصّة المتاحة. إذا ما تأكدنا من نوع الحساب أو الرصيد، يتوقّف التحضير. لا توافق على أي ترقية. النطق العراقي تجريبي.</small>
 <small>نحاول فتح جلسة ضيف. إذا طلب Puter تسجيل الدخول، تگدر تغلق النافذة وتكمّل محلياً. ما نستخدم حسابك الشخصي إلا بإذنك.</small>
 <label><input type="checkbox" checked={personal} onChange={e=>{usePersonal(e.target.checked);agree(false);warn("")}}/>اختياري · أسمح بحساب Puter مجاني موجود عندي، وأؤكد ما بيه اشتراك أو رصيد مشترى.</label>
 <label><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>أوافق على إرسال هالنص واستخدام الحصّة المجانية فقط.</label>
 </>:<>
 <p>ينحفظ صوت كل نقطة على هذا الجهاز. القارئ يقرأ المصدر ويّا توجيه عراقي مُشكّل. يختلف عن تسجيلات الشقيقة، وما يرسل نصّك للخارج.</p>
 {!accepted()&&<><small>أوّل تفعيل يحمّل حوالي ١١٧ ميغابايت من ضمنها نموذج من Hugging Face.</small>
 <label><input type="checkbox" checked={license} onChange={e=>allow(e.target.checked)}/><span>أوافق على <a href="./speech-license.txt" target="_blank" rel="noreferrer">شروط القارئ</a> للدراسة فقط، بدون نصيحة طبية أو تفسير نتائج شخصية.</span></label></>}
 </>}
 {error&&<div role="alert" className="alert">{error} الدرس الأصلي وملاحظاتك باقية.</div>}
 <button className="primary" disabled={cloud?!consent:!license} onClick={start}>
 {cloud&&!sdk?<><LockKeyhole/>تهيئة Puter</>:<><Check/>{error?"استئناف التحضير":repair?"استكمال الصوت الناقص":cloud?(personal?"تحضير بحسابي المجاني":"بدء جلسة ضيف وتحضير الدرس"):"تحضير الدرس بصوت محلّي"}</>}</button>
 <button className="secondary" onClick={back}>{repair?"ارجع للدرس":"اكتفِ بالنسخة المحلية"}</button>
 <small>التسجيلات تبقى بهالمتصفّح ولا تدخل بملف النسخة الاحتياطية. {repair?"":"الشرح الجديد ينحفظ بنسخة منفصلة."}</small>
 </>}
 </section>
}
