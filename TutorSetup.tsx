import {useEffect,useRef,useState} from "react"
import {AudioLines,BookOpen,Check,Cloud,LoaderCircle,LockKeyhole} from "lucide-react"
import {type Item} from "./shelf"
import {type Book} from "./lesson"
import {accepted,currentVoice,permit,stopRead} from "./speech"
import {loadPuter,puterSession,puterTeacher} from "./puter"
import {publicOffer} from "./puter-offer"
import {prepareTutor} from "./recordings"
import {localCaseStep,matchesCase,packedCase} from "./seminar"

type Tutor=NonNullable<Book["tutor"]>
type SetupProps={source:Item,scope:string,finish:(item:Item)=>void,back:()=>void}
type API=Awaited<ReturnType<typeof loadPuter>>
export default function TutorSetup({source,scope,finish,back}:SetupProps){
 const {book}=source,repair=book.tutor
 const [engine,pick]=useState<Tutor["engine"]>(repair?.engine||"local")
 const [mode,select]=useState<Tutor["mode"]>(repair?.mode||"audio")
 const [consent,agree]=useState(false),[license,allow]=useState(accepted)
 const [personal,setPersonal]=useState(false)
 const [priced,setPriced]=useState(false),[connect,setConnect]=useState(false),[linked,setLinked]=useState(false)
 const [sdk,set]=useState<API>(),[working,progress]=useState(""),[error,warn]=useState("")
 const ctrl=useRef<AbortController|null>(null)
 const cloud=engine==="puter"&&!repair
 const sound=mode==="audio"
 const legacy=!!repair&&repair.voice==="Charon"
 const clips=book.steps.reduce((n,s)=>n+s.points.length,0)
 const ready=!cloud||linked
 const isCase=matchesCase(book.steps)
 const example=packedCase&&isCase&&engine==="local"&&(!repair||repair.voice==="M1"&&
  book.steps.every(s=>JSON.stringify(s.delivery)===JSON.stringify(localCaseStep(s)?.delivery)))
 useEffect(()=>()=>{ctrl.current?.abort()},[])
 async function start(){
  if(ctrl.current||legacy)return
  const ticket=ctrl.current=new AbortController(),signal=ticket.signal
  const report=(s:string)=>{if(!signal.aborted)progress(s)}
  warn("")
  try{
   if(cloud&&!priced){
    report("أفحص سعر النموذج من كتالوج Puter…")
    await publicOffer(signal)
    if(!signal.aborted)setPriced(true)
    return
   }
   if(cloud&&!sdk){
    report("أحمّل أداة الربط بدون إرسال المحاضرة…")
    const api=await loadPuter(connect)
    if(!signal.aborted)set(api)
    return
   }
   if(cloud&&!linked){
    report("أتحقّق من جلسة Puter والحصّة…")
    await puterSession(sdk!,signal,connect,personal)
    if(!signal.aborted)setLinked(true)
    return
   }
   const tutor:Tutor=repair||{version:1,engine,mode,sourceId:book.id,voice:example?"M1":currentVoice()}
   if(sound&&!example){
    if(!license)throw Error("اقرأ شروط القارئ قبل التفعيل.")
    permit(true);stopRead();window.dispatchEvent(new Event("m6-reader"))
   }
   const provider=cloud?puterTeacher(sdk!,signal,consent,personal):undefined
   const result=await prepareTutor(source,scope,tutor,signal,report,provider,example)
   if(!signal.aborted)finish(result)
  }catch(e){
   if(!signal.aborted){
    if(cloud&&linked){setLinked(false);agree(false)}
    warn(e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"تعذّر الاتصال. النسخة المحلية باقية.")
   }
  }finally{
   if(ctrl.current===ticket){ctrl.current=null;progress("")}
  }
 }
 function choose(v:Tutor["engine"]){
  pick(v);setPersonal(false);agree(false);setPriced(false);setConnect(false);setLinked(false);warn("");select("audio")
 }
 const disabled=legacy||(ready?(sound&&!example&&!license||cloud&&!consent):priced&&!connect)
 const action=cloud&&!priced?"فحص السعر بدون تسجيل":cloud&&!sdk?"تهيئة Puter":cloud&&!linked?
   (personal?"ربط حسابي المجاني":"محاولة ربط ضيف"):repair?"استكمال الصوت الناقص":cloud?
   (sound?"تحضير شرح Puter بصوت محلّي":"تحضير الشرح النصّي"):example?"افتح الحالة المسموعة":"تحضير الدرس بصوت محلّي"
 return <section className="setup stack">
 <div><b dir="auto">{book.title}</b><p>{book.steps.length} أجزاء · {clips} نقاط على السبّورة</p></div>
 {working?<><div className="filled" role="status"><LoaderCircle className="spin"/> {working}</div>
 <p>خَلِّ الصفحة مفتوحة. إذا توقّفت، المقاطع المحفوظة تبقى على الجهاز.</p>
 <button className="secondary" onClick={()=>{ctrl.current?.abort();ctrl.current=null;progress("");warn("توقّف التحضير. الطلب الجاري عند المزوّد ممكن يكتمل.")}}>إيقاف التحضير</button></>:<>
 {!repair&&<div className="pair">
 <button className="secondary" aria-pressed={!cloud} onClick={()=>choose("local")}><AudioLines/>قارئ محلّي</button>
 <button className="secondary" aria-pressed={cloud} onClick={()=>choose("puter")}><Cloud/>شرح Puter</button></div>}
 {cloud?<><div className="pair">
 <button className="secondary" aria-pressed={sound} onClick={()=>{select("audio");agree(false)}}><AudioLines/>صوت محلّي</button>
 <button className="secondary" aria-pressed={!sound} onClick={()=>{select("text");agree(false)}}><BookOpen/>نص فقط</button></div>
 <p>الشرح من Gemma 4 31B عبر Puter وGoogle. {sound&&"القارئ يلفظ النص المُشكّل على جهازك. "}ما نستخدم صوت سحابي أو نموذج بديل.</p>
 {!priced?<small>الفحص يطلب قائمة الأسعار فقط من Puter. ما يفتح تسجيل دخول، وما يرسل الدرس.</small>:<>
 <div role="status" className="filled"><Check/>سعر النموذج صفر وقت الفحص. نعيد التحقّق قبل كل فقرة.</div>
 {!linked?<><small>الربط اختياري. نافذة Puter ممكن تطلب تسجيل دخول وتستخدم تحليلات خارجية. إذا طلبت ترقية أو بيانات دفع، أغلقها وكمّل محليّاً.</small>
 <label><input type="checkbox" checked={personal} onChange={e=>{setPersonal(e.target.checked);setConnect(false);warn("")}}/>أستخدم حساب Puter مجاني موجود، بدون اشتراك أو رصيد مشترى. إذا تركتها نحاول كضيف فقط.</label>
 <label><input type="checkbox" checked={connect} onChange={e=>setConnect(e.target.checked)}/>أوافق على تحميل أداة Puter وربط الجلسة بدون إرسال المحاضرة.</label></>:<>
 <small>الحدّ الأعلى {book.steps.length} طلب شرح. نرسل العنوان وسطور كل فقرة بعد موافقتك. الملف الأصلي والملاحظات تبقى هنا. لا تستخدم بيانات مرضى.</small>
 <label><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>أوافق على إرسال نص الفقرات إلى Puter وGoogle للشرح بالنموذج المجاني المحدّد.</label>
 </>}</>}
 </>:legacy?<p>تسجيل قديم من Gemini. يبقى الصوت الموجود محفوظ، وما نطلب صوت سحابي جديد. للتحضير المحلّي افتح الدرس الأصلي.</p>:
 <p>{repair?"نراجع المقاطع المحفوظة ونحضّر الناقص على الجهاز.":isCase?"حالة تدريبية بشرح عراقي مكتوب ومُشكّل. تختبر بيها الفرق بين كلام المريض وقراءة التخطيط.":"القارئ يقرأ المصدر ويّا توجيه عراقي مُشكّل. يختلف عن تسجيلات الشقيقة، وما يرسل نصّك للخارج."}</p>}
 {example&&<small>التسجيل مُحضّر مسبقاً بالقارئ المحلّي. ينفتح بدون تنزيل محرّك الصوت أو تسجيل الدخول إلى Puter.</small>}
 {ready&&sound&&!legacy&&!example&&!accepted()&&<><small>أوّل تفعيل يحمّل حوالي ١١٧ ميغابايت من ضمنها نموذج من Hugging Face.</small>
 <label><input type="checkbox" checked={license} onChange={e=>allow(e.target.checked)}/><span>أوافق على <a href="./speech-license.txt" target="_blank" rel="noreferrer">شروط القارئ</a> للدراسة فقط، بدون نصيحة طبية أو تفسير نتائج شخصية.</span></label></>}
 {error&&<div role="alert" className="alert">{error} الدرس الأصلي وملاحظاتك باقية.</div>}
 {!legacy&&<button className="primary" disabled={disabled} onClick={start}>
 {ready?<Check/>:<LockKeyhole/>}{action}</button>}
 <button className="secondary" onClick={back}>{repair?"ارجع للدرس":"اكتفِ بالنسخة المحلية"}</button>
 <small>التسجيلات تبقى بهالمتصفّح ولا تدخل بملف النسخة الاحتياطية. {repair?"":"الشرح الجديد ينحفظ بنسخة منفصلة."}</small>
 </>}
 </section>
}
