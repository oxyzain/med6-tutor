import {caseTitle,casePages,recordedCase} from "./seminar"
import {lectureSource,type LectureSource} from "./lecture-source"
import TutorSetup from "./TutorSetup"
import {discardRecordings} from "./recordings"
import {digits,splitLectureText} from "./lecture"
import {reference} from "./teach"
"use client"
import {useEffect,useState,useRef,useMemo,type ReactNode} from "react"
import {BookOpen,CloudUpload,Info,Library,Link2,FileText,CheckCircle2,Play,GraduationCap,Headphones,
 ClipboardPaste,LockKeyhole,Layers3,PenLine,BookMarked,Menu,Mic,MicOff,Check,Pause,RotateCcw,Bookmark,X,Plus,
 Stethoscope,Volume2,LoaderCircle,Search,ClipboardCheck,CloudCheck,Trash2,Sun,Moon,Copy,Download,FolderOpen,MonitorSmartphone,Files,Hand,Lightbulb,NotebookPen,FileUp,CircleHelp,Brain,MessageCircle,Square,Eye,EyeOff,ScanText,Keyboard,CalendarCheck2,Link2Off} from 'lucide-react'
import Chalk from "./Chalk"
import Board,{type Playback} from "./Board"
import Clinic from "./Clinic"
import Cards from "./Cards"
import MicCheck from "./MicCheck"
import {useReader} from "./Reader"
import {readLecture} from "./ingest"
import {prepare,explain} from "./prepare"
import {evidence,personal} from "./answers"
import {readingAid} from "./vocalized"
import {doctor} from "./doctor"
import {accepted,glossary,unlock} from "./speech"
import {sources,byStep,migraine} from "./migraine"
import {clean,hear,command} from "./tutor"
import {mark,recommend,challenge,dayAt,dateOf,overview} from "./practice"
import {fresh,type Study} from "./lesson"
import {privatePreview,backup,hydrate,type Shelf,type Item} from "./shelf"
import {useShelf} from "./useShelf"
import Meaning from "./Meaning"
type Mode="home"|"lesson"
type Pane="tutor"|"help"|"link"|"library"|"index"|"paste"|"cards"|"clinic"|"quiz"|"review"|"account"|"note"|"source"|"mic"|"delete"|"revoke"|"restore"|"reference"|"privacy"|"tools"|"feedback"|"leave"
const titles:Record<Pane,string>={tutor:"تحضير الدرس عبر Puter",help:"شلون أستخدم السبّورة؟",link:"رابط مكتبتي الخاص",library:"مكتبتي",index:"فهرس المحاضرة",paste:"ألصق نص المحاضرة",cards:"بطاقات المراجعة",clinic:"المحاكي السريري",quiz:"اختبر نفسك",review:"مراجعتي",account:"الحفظ والخصوصية",note:"ملاحظاتي",source:"النص الأصلي",mic:"المايك",delete:"حذف المحاضرة",revoke:"إلغاء الرابط",restore:"استرجاع المكتبة",reference:"مصادر الدرس",privacy:"الخصوصية",tools:"أدوات الدراسة",feedback:"تحديث المكتبة",leave:"الخروج من المكتبة"}
const formats=".pdf,.pptx,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
const template=(s:string)=>s.replace(/\s+/g," ").trim()
function How({onPress,label="مساعدة"}:{onPress:()=>void,label?:string}){return <button title={label} aria-label={label} className="how" onClick={onPress}><Info/></button>}
function Dialog({name,close,children}:{name:string,close:()=>void,children:ReactNode}){
 const el=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=el.current!;if(!node.open)node.showModal()
 const old=document.body.style.overflow;document.body.style.overflow="hidden"
 return()=>{node.close();document.body.style.overflow=old}
 },[])
 return <dialog ref={el} className="sheet" aria-labelledby="sheetTitle" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget){const a=el.current!.getBoundingClientRect();if(e.clientX<a.x||e.clientY<a.y||e.clientX>a.right||e.clientY>a.bottom)close()}}}>
 <div className="shead"><h2 id="sheetTitle">{name}</h2><button onClick={close} aria-label="إغلاق"><X/></button></div><div className="stack sbody">{children}</div></dialog>
}
function textErr(e:unknown){return e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"ما اكتمل تحضير المحاضرة. جرّب ملف أوضح أو الصق النص."}
export default function Classroom(){
 const lib=useShelf(),{rows,active}=lib.shelf
 const current=rows.find(x=>x.book.id===active)||rows[0],{book,study}=current
 const orig=book.id==="migraine",at=study.at,step=book.steps[at],n=book.steps.length
 const [mode,page]=useState<Mode>("home"),[panel,modal]=useState<Pane|null>(null),[night,dark]=useState(false),[wide,enlarge]=useState(false)
 const [search,query]=useState(""),[pasted,paste]=useState(""),[label,name]=useState(""),[err,warn]=useState(""),[working,progress]=useState(""),[drag,hover]=useState(false)
 const [showRecall,revealRecall]=useState(false)
 const [simple,plain]=useState(false),[marked,select]=useState(""),[answer,choose]=useState(-1),[confidence,rate]=useState(-1),[revealed,reveal]=useState(false)
 const [result,feedback]=useState(""),[msg,say]=useState(""),[typed,edit]=useState(""),[heard,listen]=useState(""),[listening,mic]=useState(false)
 const [dest,target]=useState(-1),[toDelete,remove]=useState(""),[hint,tip]=useState(""),[linkVisible,display]=useState(false),[copied,copyState]=useState(false)
 const [loaded,restore]=useState<Shelf|null>(null),[autoSpeak,startAudio]=useState(false)
 const [recordVersion,refreshTracks]=useState(0)
 const [draft,setDraft]=useState<LectureSource>()
 const repair=!draft&&book.tutor?.engine==="puter"&&book.tutor.mode==="audio"&&book.tutor.voice==="Charon"
 const busy=!!working||lib.busy
 const input=useRef<HTMLInputElement>(null),restoreInput=useRef<HTMLInputElement>(null),cancel=useRef<AbortController|null>(null),audio=useRef<Playback>(null),recognize=useRef<null|(()=>void)>(null)
 const beforeAnswer=useRef<{study:Study,advanced:boolean}|null>(null)
 const last=useRef<(v:string)=>void>(()=>{}),toast=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const reader=useReader(),guided=recommend(study,at),shown=simple||guided==="guide"&&!revealed
 const rec=doctor(book,at,shown),key=book.id+"-"+at
 const generated=privatePreview&&book.tutor?.engine==="puter"
 const analysis=useMemo(()=>generated?null:explain(step),[step,generated])
 const advanced=guided==="deep"&&book.tutor?.engine!=="puter"
 // Keep the question stable when the answer changes the learner's level.
 const quiz=useMemo(()=>({question:challenge(book,at,advanced),advanced}),[book,at,panel])
 const qa=quiz.question
 const caseBook=useMemo(()=>privatePreview?recordedCase(rows):undefined,[rows])
 const stats=useMemo(()=>overview(rows.map(x=>x.book),Object.fromEntries(rows.map(x=>[x.book.id,{study:x.study,time:x.time}]))),[rows])
 const my=rows.filter(r=>r.book.id!=="migraine")
 const lastBook=rows.find(r=>r.book.id===active&&r.time)||rows.find(r=>r.time)
 const status=lib.localErr?"تعذّر الحفظ على الجهاز":lib.key?(lib.error?"راجع المزامنة":lib.pending||lib.dirty?"بانتظار المزامنة":"مكتبة مرتبطة"):"على هذا الجهاز"
 const names=rows.filter(row=>clean(row.book.title+" "+row.book.subject).includes(clean(search)))
 const where=orig?"درس تجريبي":book.tutor?.engine==="puter"?"شرح Puter · راجعه ويّا المصدر":privatePreview?"درس محفوظ":"من محاضرتك · ترتيب محلي"
 const done=study.seen.includes(at)
 const screens=mode==="lesson"
 function update(b:Partial<Study>,id=book.id){
 lib.change(s=>({...s,rows:s.rows.map(r=>r.book.id===id?{...r,time:Date.now(),study:{...r.study,...b}}:r)}))
 }
 function message(s:string){say(s);clearTimeout(toast.current);toast.current=setTimeout(()=>say(""),4200)}
 function stopMic(){recognize.current?.();recognize.current=null;mic(false);listen("")}
 function pause(){audio.current?.pause();reader.stop()}
 function reset(){
 stopMic();pause();feedback("");edit("");plain(false);reveal(false);target(-1);enlarge(false);choose(-1);rate(-1)
 }
 function open(p:Pane|null){
 if(p!=="tutor")setDraft(undefined)
 if(privatePreview&&p==="link")p="account"
 if(p){pause();stopMic()}
 query("");warn("");display(false);copyState(false);modal(p)
 if(p==="quiz"){choose(-1);rate(-1);revealRecall(false)}
 if(p==="index")select("")
 }
 function help(k:string){tip(k);open("help")}
 function close(){if(busy)return;open(null)}
 const goHome=()=>{reset();open(null);page("home");window.scrollTo(0,0)}
 function enter(row:Item,i=row.study.at,speak=false){
 reset();open(null);page("lesson")
 const pos=Math.min(Math.max(0,i),row.book.steps.length-1)
 lib.change(s=>({...s,active:row.book.id,rows:s.rows.map(r=>r.book.id!==row.book.id?r:{...r,time:Date.now(),study:{...r.study,at:pos}})}))
 if(speak){unlock();startAudio(true)}
 window.scrollTo(0,0)
 }
 function go(i:number){if(i>=0&&i<n)enter(current,i)}
 function visit(){if(!done)update({seen:[...study.seen,at]})}
 useEffect(()=>{try{dark(localStorage.getItem("med6-theme")==="night")}catch{}
 const hide=()=>{if(document.hidden)stopMic()}
 const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")enlarge(false)}
 document.addEventListener("visibilitychange",hide);window.addEventListener("keydown",escape)
 return()=>{clearTimeout(toast.current);cancel.current?.abort();stopMic();document.removeEventListener("visibilitychange",hide);window.removeEventListener("keydown",escape)}
 },[])
 useEffect(()=>{
 if(lib.launch&&!lib.busy&&!lib.failed){
 if(lib.key&&current.time){page("lesson");message("كملنا من مكانك. باقي المحاضرات بـ «مكتبتي».")}
 lib.ackLaunch()
 }
 },[lib.launch,lib.busy,lib.failed])
 useEffect(()=>{if(autoSpeak&&screens){startAudio(false);audio.current?.resume()}},[autoSpeak,screens,key,shown])
 function setTheme(){try{localStorage.setItem("med6-theme",night?"day":"night")}catch{}dark(!night)}
 function importLecture(pages:string[],title:string){
 if(!privatePreview){add(prepare(pages,title));return}
 if(my.length>=499)throw Error("المكتبة ممتلئة. وفّر مكان للدرس قبل التحضير.")
 const source=lectureSource(pages,title)
 setDraft(source);open("tutor")
 }
 function add(item:Item){
 if(my.length>=499)throw Error("وصلت حد المكتبة. احتفظ بنسخة وافرغ مكان قبل رفع المزيد.")
 const twin=my.find(r=>JSON.stringify(r.book.tutor)===JSON.stringify(item.book.tutor)&&r.book.title===item.book.title&&r.book.steps.length===item.book.steps.length&&r.book.steps.every((s,i)=>s.term===item.book.steps[i].term&&s.page===item.book.steps[i].page&&s.passage===item.book.steps[i].passage&&(!item.book.tutor||JSON.stringify(s.delivery)===JSON.stringify(item.book.steps[i].delivery))))
 if(twin&&!!twin.book.steps[0].evidence===!!item.book.steps[0].evidence){enter(twin);message("هاي المحاضرة موجودة. كمّلت من آخر مكان.");return}
 if(my.some(r=>r.book.title===item.book.title)){item.book.title=item.book.title.slice(0,95)+" · "+(my.length+1)}
 reset();modal(null);page("lesson");lib.change(s=>({active:item.book.id,rows:[item,...s.rows]}));window.scrollTo(0,0)
 if(!privatePreview&&accepted()&&!item.book.tutor)startAudio(true)
 }
 function tryCase(){
  if(caseBook){enter(caseBook);return}
  try{importLecture(casePages,caseTitle)}
  catch(e){warn(textErr(e))}
 }
 useEffect(()=>{
  if(!privatePreview||lib.busy||lib.failed)return
  const url=new URL(location.href)
  const sample=url.searchParams.get("sample")
  if(sample!=="palpitations"&&sample!=="migraine")return
  url.searchParams.delete("sample")
  history.replaceState(null,"",url.pathname+url.search+url.hash)
  if(sample==="migraine"){
   const demo=rows.find(row=>row.book.id==="migraine")
   if(demo)enter(demo)
   return
  }
  tryCase()
 },[lib.busy,lib.failed])
 async function prepareFile(files?:FileList|null){
 if(!files?.length||busy)return
 if(files.length>1){warn("اختَر محاضرة وحدة بالمرّة.");return}
 const f=files[0],ctrl=new AbortController()
 cancel.current=ctrl;progress("أفتح الملف…");warn("");stopMic();pause();modal(null)
 if(!privatePreview&&accepted())unlock()
 try{
 const data=await readLecture(f,progress,ctrl.signal)
 if(ctrl.signal.aborted)return
 progress(privatePreview?"أرتّب نص المحاضرة للمراجعة…":"أرتّب السبّورة والأسئلة…")
 await new Promise(requestAnimationFrame)
 if(!ctrl.signal.aborted)importLecture(data,f.name)
 }catch(e){if(!ctrl.signal.aborted){warn(textErr(e));page("home")}}
 finally{if(cancel.current===ctrl){progress("");cancel.current=null}}
 }
 function abort(){cancel.current?.abort();cancel.current=null;progress("");message("ألغيت القراءة. ما انضاف شي.")}
 function submitText(){
 try{warn("");if(!privatePreview&&accepted())unlock();importLecture(splitLectureText(pasted),label||"");if(!privatePreview){paste("");name("")}}catch(e){warn(textErr(e))}
 }
 async function loadBackup(f:File){
 try{
 if(f.size>18000000)throw Error()
 const imported=hydrate(JSON.parse(await f.text()))
 restore(imported);open("restore")
 }catch{warn("اختَر ملف النسخة الاحتياطية من السبّورة.")}
 }
 function merge(){
 if(!loaded)return
 const freshOnes=loaded.rows.filter(r=>!rows.some(v=>v.book.id===r.book.id))
 const items=rows.map(r=>{
 const other=loaded.rows.find(j=>j.book.id===r.book.id)
 return other&&other.time>r.time?other:r
 })
 if(freshOnes.length+items.length>500){warn("المكتبة المدموجة تتجاوز حدّ الحفظ. ما غيّرنا شي.");return}
 lib.change(s=>({...s,rows:[...freshOnes,...items]}));restore(null);open("library")
 }
 function ask(text:string){
 const v=text.trim().slice(0,600)
 if(!v)return
 edit("");pause();feedback("");target(-1)
 switch(command(v)){
 case 'simple':plain(true);reveal(true);startAudio(orig||!privatePreview&&!book.tutor&&accepted());return
 case 'stop':message("وگفت الشرح.");return
 case 'resume':audio.current?.resume();return
 case 'repeat':audio.current?.restart();return
 case 'slow':audio.current?.slow();return
 case 'quiz':open("quiz");return
 case 'next':if(at+1<n)go(at+1);else open("index");return
 case 'prev':go(at-1);return
 case 'draw':enlarge(true);return
 }
 if(personal(v)){feedback("للدراسة فقط. ما أشخّص حالة شخصية. اسألني عن مصطلح من المحاضرة.");return}
 const hit=evidence(book,at,v)
 if(!hit){feedback("ما لگيت جواب واضح بالنص. جرّب تكتب المصطلح مثل ما موجود بالمحاضرة.");return}
 feedback(hit.copy);target(hit.idx)
 if(!privatePreview&&accepted()&&!hit.voice)reader.speak({text:"اسمع الجواب من نص المحاضرة.\n"+hit.copy})
 }
 last.current=ask
 function toggleMic(){
 if(recognize.current)return stopMic()
 unlock();pause()
 recognize.current=hear(v=>last.current(v),pause,s=>{feedback(s);open("mic")},stopMic,true,listen)
 mic(!!recognize.current)
 }
 function answerQuiz(i:number){
 if(answer>=0)return
 beforeAnswer.current={study,advanced:quiz.advanced}
 choose(i)
 update(mark(study,at,i,1,qa,quiz.advanced,step))
 }
 function remember(c:number){
 if(answer<0||confidence>=0)return
 rate(c)
 const prev=beforeAnswer.current
 if(prev)update(mark(prev.study,at,answer,c,qa,prev.advanced,step))
 }
 function toggleStar(){update({stars:study.stars.includes(at)?study.stars.filter(x=>x!==at):[...study.stars,at]})}
 async function copyLink(){
 try{await navigator.clipboard.writeText(lib.link);copyState(true)}
 catch{display(true)}
 }
 const cloudButton=<button className="saveStatus" onClick={()=>open("link")}>{lib.key?<CloudCheck/>:<LockKeyhole/>}{status}</button>
 const upload=(small=false)=><button className={small?"primary":"primary importAction"} onClick={()=>input.current?.click()} disabled={busy}><FileUp/>{small?"ارفع محاضرة":"اختَر ملف المحاضرة"}</button>
 function rowLink(r:Item,canDelete=false){
 const {book:b,study:s}=r
 return <div className="studentRow" key={b.id}>
 <button onClick={()=>enter(r)}><span className="cover">{b.id==="migraine"?<Brain/>:<FileText/>}</span><span><b dir="auto">{b.title}</b><small>{b.id==="migraine"?"درس تجريبي · ":""}{b.steps.length} أجزاء · {s.seen.length} مكتملة</small><span className="slim"><i style={{width:s.seen.length/b.steps.length*100+"%"}}/></span></span><span className="continue">{r.time?"كمّل":"ابدأ"}<Play/></span></button>
 {canDelete&&b.id!=="migraine"&&<button className="smallBtn" aria-label={"حذف "+b.title} onClick={()=>{remove(b.id);open("delete")}}><Trash2/></button>}</div>
 }
 const quickLinks=<div className="miniActions"><button onClick={()=>open("cards")}><Layers3/>البطاقات</button><button onClick={()=>open("note")}><NotebookPen/>ملاحظاتي</button><button onClick={()=>open("review")}><CalendarCheck2/>المراجعة</button>{orig&&<button onClick={()=>open("clinic")}><Stethoscope/>حالات سريرية</button>}</div>
 return <div className={"app student"+(night?" night":"")+(wide?" focused":"")} dir="rtl">
 <input className="fileHidden" ref={input} aria-label="ملف المحاضرة" type="file" accept={formats} onChange={e=>{const el=e.currentTarget;prepareFile(el.files);el.value=""}}/>
 <input className="fileHidden" ref={restoreInput} aria-label="ملف الاسترجاع" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)loadBackup(f);e.target.value=""}}/>
 <header className="topline"><div className="wrap headerinner">
 <button onClick={goHome} className="wordmark" aria-label="Med6 Tutor الرئيسية" dir="ltr"><img src="./favicon.svg" alt="" width="39" height="39"/><b>Med6 <span>Tutor</span></b></button>
 <div className="headNav">
 <button onClick={goHome} className={screens?"":"here"}>الرئيسية</button>
 <button onClick={()=>open("library")}><Library/>مكتبتي</button>
 <button className="quickRev" onClick={()=>open("review")}><CalendarCheck2/>مراجعتي{stats.due.length>0&&<b>{stats.due.length}</b>}</button>
 </div>
 <div className="spacer"></div>
 <button className="smallBtn" aria-label={night?"المظهر الفاتح":"المظهر الداكن"} onClick={setTheme}>{night?<Sun/>:<Moon/>}</button>
 <button className="topHelp" aria-label="المساعدة" onClick={()=>help(screens?"lesson":"start")}><Info/><span>مساعدة</span></button>
 </div></header>
 <main className="wrap">
 {lib.busy&&<div role="status" className="busybox"><LoaderCircle className="spin"/>أفتح المكتبة…</div>}
 {lib.failed&&!lib.busy?<div className="stack card4 failure"><h2>ما انفتحت المكتبة</h2><p>{lib.failed}</p><button className="primary" onClick={lib.retry}>أعيد المحاولة</button><button className="secondary" onClick={lib.leave}>مكتبتي المحلية</button></div>:!lib.busy&&<>
 {lib.error&&<div className="banner" role="alert">{lib.error} <button onClick={()=>open("link")}>راجع الحفظ</button></div>}
 {lib.localErr&&<div className="banner" role="alert">مساحة الجهاز أو إعدادات المتصفّح منعت الحفظ. <button onClick={()=>backup(lib.shelf)}>نزّل نسخة</button></div>}
 {working?<section className="card4 busybox" role="status"><LoaderCircle className="spin"/><h2>{working}</h2><p>{privatePreview?"بعد القراءة تگدر تراجع النص قبل تسجيل الدخول.":"بعد القراءة تنفتح السبّورة تلقائياً."}</p><button className="secondary" onClick={abort}>إلغاء</button></section>:!screens?<div className="landing">
 <section className="welcome">
 <div className="greet"><span className="flag4"><GraduationCap/>{privatePreview?"سبّورة الطب · تجربة خاصة":"سبّورة الطب"}</span><h1>شنو ندرس اليوم؟</h1>
 <p>{privatePreview?"اسمع درس الشقيقة مباشرة، أو ارفع محاضرتك وراجع النص قبل ما تربط حساب Puter.":"اختَر محاضرتك، ونرتّبها إلك على السبّورة ويّا شرح وأسئلة لكل جزء."}</p></div>
 <button className="introHelp" onClick={()=>help("start")}><Info/>أوّل مرّة هنا؟</button>
 </section>
 <section className={privatePreview?"entryGrid startWithBoard":"entryGrid"}>
 <div className={"dropbox"+(drag?" hover":"")} onDragOver={e=>{e.preventDefault();hover(true)}} onDragLeave={()=>hover(false)} onDrop={e=>{e.preventDefault();hover(false);prepareFile(e.dataTransfer.files)}}>
 <div className="edgeHelp"><How onPress={()=>help("upload")} label="مساعدة رفع المحاضرة"/></div>
 <div className="paperPile"><span/><span/><CloudUpload/></div>
 <h2>ارفع محاضرتك</h2>
 <p>اسحب الملف هنا أو اختاره من جهازك</p>
 {upload()}
 <small dir="ltr">PDF · PowerPoint · Word · TXT · صور</small>
 <div className="orText"><button onClick={()=>open("paste")}><ClipboardPaste/>أو ألصق نص المحاضرة</button></div>
 <div className="protected"><LockKeyhole/>{privatePreview?"التحضير بحساب Puter · نرسل النص بعد إذنك":"بدون حساب · الملف يبقى بجهازك"}</div>
 </div>
 <section className="card4 demo4"><div className="demoLabel"><div><span className="try">{privatePreview?"درس جاهز · بدون حساب Puter":"جرّب قبل الرفع"}</span><h2>الشقيقة <bdi>Migraine</bdi></h2></div><How onPress={()=>help("sample")} label="عن الدرس التجريبي"/></div>
 <button className="sampleBoard" onClick={()=>enter(rows.find(r=>r.book.id==="migraine")!,0,true)} aria-label="تشغيل مثال الشقيقة">
 <Chalk at={0} step={migraine.steps[0]} stage={-1} original/></button>
 <div className="demoEnd"><button className={privatePreview?"primary":"secondary"} onClick={()=>enter(rows.find(r=>r.book.id==="migraine")!,0,true)}><Play fill="currentColor"/>جرّب الشرح</button><span><Headphones/>صوت عراقي · ٨ أجزاء</span></div>
 </section>
 </section>
 {privatePreview&&<div className="labAction caseEntry"><div><b>حالة الخفقان <bdi>Palpitations</bdi></b>
 <p>{caseBook?"افتح الدرس المحفوظ من آخر نقطة وقفت بيها.":"مثال تدريبي من صفحتين. راجع النص قبل تحضير الشرح والصوت عبر Puter."}</p></div>
 <button className="secondary" onClick={tryCase}><BookOpen/>{caseBook?"كمّل حالة الخفقان":"جرّب حالة الخفقان"}</button></div>}
 {err&&!panel&&<div role="alert" className="alert">{err} <button onClick={()=>open("paste")}>ألصق النص</button></div>}
 {my.length>0||lastBook?<div className="recent"><div className="counter"><h2>كمّل من وين وصلت</h2><button onClick={()=>open("library")}>كل المحاضرات</button></div>
 {rows.filter(r=>r.time).sort((a,b)=>b.time-a.time).slice(0,3).map(r=>rowLink(r))}</div>:null}
 {privatePreview?<div className="connectBox"><LockKeyhole/><div><h3>مكتبتك على هذا الجهاز</h3><p>ترجع لدروسك وتقدّمك من نفس المتصفّح. احتفظ بنسخة قبل ما تمسح بياناته.</p></div><button className="connectBtn" onClick={()=>open("account")}>خيارات الحفظ</button></div>:<div className="connectBox"><span className="round4">{lib.key?<CloudCheck/>:<MonitorSmartphone/>}</span>
 <div><h3>{lib.key?"مكتبتك مرتبطة":"تدرس بأكثر من جهاز؟"}</h3><p>{lib.key?"استعمل رابطك الخاص حتى ترجع للدروس والتقدّم.":"دروسك تنحفظ بهالمتصفّح. سوِّ رابط خاص حتى تفتحها من جهاز ثاني."}</p></div>
 <button className="connectBtn" onClick={()=>open("link")}><Link2/>رابط مكتبتي</button></div>}
 </div>:<div className="studyRoom">
 <div className="route4"><button onClick={()=>open("library")}><Library/>مكتبتي</button><span>/</span><b dir="auto">{book.title}</b><span className="roomSpace"/>{cloudButton}</div>
 <div className="lessonHead"><div><small>{where}{!orig&&step.page&&<> · صفحة <bdi>{step.page}</bdi></>}</small>
 <h1 dir="auto">{book.title}</h1></div>
 <div className="btnGroup"><button className="secondary" onClick={()=>open("index")}><Menu/>فهرس الدرس</button><How onPress={()=>help("lesson")} label="مساعدة السبّورة"/></div></div>
 <div className="counter lessonProgress"><strong>الجزء {at+1} من {n}</strong><span className="slim"><i style={{width:((at+1)/n)*100+"%"}}/></span><small>{study.seen.length} مكتملة</small></div>
 {!!current.skipped?.length&&<div className="banner"><ScanText/>ما طلع نص كافي من {current.skipped.length} صفحات. <button onClick={()=>open("source")}>تفاصيل</button></div>}
 {privatePreview&&!orig&&step.evidence&&<div className="labAction">
 <b>{book.tutor?.engine==="puter"?"شرح عبر Puter":"محاضرة محفوظة"}</b>
 <button className="secondary" onClick={()=>{if(!repair&&my.length>=499){message("المكتبة ممتلئة. وفّر مكان للدرس قبل التحضير.");return}open("tutor")}}><Headphones/>{repair?"فحص واستكمال الصوت":"تحضير عبر Puter"}</button></div>}
 <div className="studyColumns">
 <div className="mainBoard">
 <Board key={key+"-"+shown+"-"+recordVersion} scope={lib.id} tutor={book.tutor} simple={shown} nextStep={book.steps[at+1]} track={rec?.url||""} speech={shown?step.simple:step.explain} variant={orig?"دكتور عراقي · صوت مولّد":privatePreview?(repair&&!shown?"Gemini عبر Puter":"نصّ الدرس"):"شرح صوتي اختياري"} original={orig} at={at} count={n} step={step} storage={"ink4-"+lib.id+"-"+key} mark={study.stars.includes(at)} onMark={toggleStar} onEnd={visit} onGo={go} halt={!!panel} wide={wide} onWide={()=>enlarge(!wide)} control={audio}/>
 <div className="nav4"><button className="secondary" disabled={at<=0} onClick={()=>go(at-1)}>السابق</button>
 <button className="simplify" onClick={()=>{pause();plain(!shown);reveal(true);if(orig||!privatePreview&&!book.tutor&&accepted())startAudio(true)}}><Lightbulb/>{shown?"الشرح الكامل":"ما فهمت"}</button>
 <button className="primary" onClick={()=>{visit();if(at+1<n)go(at+1);else open("review")}}>{at+1<n?"الجزء التالي":"أنهي الدرس"}</button></div>
 </div>
 <section className="card4 narration">
 <div className="counter"><h2><BookOpen/>{shown?"بكلام أبسط":"شرح الفقرة"}</h2><How onPress={()=>help("explain")} label="عن الشرح"/></div>
 {guided==="guide"&&!revealed&&<b className="guide">بسّطناها حسب آخر محاولة</b>}
 <div className="content4">
 {orig?<p>{rec?.text||(shown?step.simple:step.explain)}</p>:!analysis?
 <>{(shown?step.simple:step.explain).split("\n").map((line,i)=><p className="fact4" dir="auto" lang="ar-IQ" key={i}>{line}</p>)}
 {[...new Set(step.passage?.match(/\b[A-Z]{2,7}\b/g))].filter(k=>Object.hasOwn(glossary,k)).map(k=>
 <p className="meaning4" dir="ltr" key={k}><b>{k}</b> · {glossary[k]}</p>)}</>:step.evidence?<>{(shown?step.simple:step.explain).split("\n").map((line,i)=><p className="fact4" key={i}>{line}</p>)}
 {analysis.abbr.map(t=><p className="meaning4" dir="ltr" key={t}><b>{t}</b> · {glossary[t]}</p>)}
 <Meaning key={key} lines={analysis.list}/></>:<>
 <div className="focusNote"><b>{analysis.aim}</b><p>{analysis.ask}</p></div>
 {shown?<><p className="arabicSmall">خلّ نثبت سطر واحد. اقراه، بعدين حاول تگوله من ذاكرتك.</p><p dir="auto">{step.simple.split("\n")[1]||step.simple}</p></>:<>
 {analysis.lead&&<p className="arabicSmall" dir="rtl">{analysis.lead}</p>}
 {analysis.parts.length>0?analysis.parts.map((v,i)=><div className="split4" key={i}><strong>{analysis.labels[i]}</strong><p dir="auto">{v}</p></div>):null}
 {analysis.list.slice(analysis.parts.length?1:0).map((line,i)=><p className="fact4" key={i} dir="auto">{line}</p>)}</>}
 {analysis.abbr.map(t=><p className="meaning4" dir="ltr" key={t}><b>{t}</b> · {glossary[t]}</p>)}
 <Meaning key={key+shown} lines={shown?[step.simple.split("\n")[1]||step.simple]:analysis.list}/>
 </>}
 </div>
 {orig&&<details key={key+"-"+shown} className="tutorText"><summary>نصّ التسجيل بالتشكيل</summary><p lang="ar-IQ">{readingAid[shown?"e":"h"][at]}</p></details>}
 {step.delivery&&!shown&&<details className="tutorText"><summary>نصّ الإلقاء بالتشكيل</summary>{step.delivery.map((d,i)=><div key={i}><small>{i+1} · {({calm:"هادئ",firm:"حازم",serious:"جادّ",playful:"مَرِح"})[d.tone]}</small><p dir="rtl" lang="ar-IQ">{d.speech}</p></div>)}</details>}
 <button className="source4" onClick={()=>open(orig?"reference":"source")}><FileText/>{orig?"مصادر الدرس":step.evidence?"الدليل · "+reference(step.page!,step.evidence.lines):"النص الأصلي · صفحة "+step.page}</button>
 <div className="splitBtns"><button className="primary" onClick={()=>open("quiz")}><ClipboardCheck/>{advanced?"سؤال أصعب":"اختبرني"}</button>
 <button className="secondary" onClick={()=>open("tools")}><Layers3/>الأدوات</button></div>
 </section>
 </div>
 <section className="card4 ask4"><div className="counter">
 <h2><MessageCircle/>اسأل عن الدرس</h2><How label="مساعدة السؤال والصوت" onPress={()=>help("ask")}/></div>
 <form className="liveAsk" onSubmit={e=>{e.preventDefault();stopMic();unlock();ask(typed)}}>
 <button type="button" className={"secondary"+(listening?" listening":"")} onClick={toggleMic} aria-label={listening?"إيقاف المايك":"افتح المايك"}>{listening?<MicOff/>:<Mic/>}</button>
 <input placeholder="اكتب مصطلح من المحاضرة…" value={typed} dir="auto" onChange={e=>edit(e.target.value)} aria-label="سؤالك" maxLength={600}/>
 <button className="primary" disabled={!typed.trim()}>اسأل</button></form>
 {listening&&<p role="status">{heard||"أسمعك… گول «على كيفك»، «وگف» أو «ما فهمت»."}</p>}
 <div className="counter littleLine"><small>الجواب من نص الدرس. الإملاء ممكن يستخدم خدمة المتصفّح.</small><button onClick={()=>open("mic")}>فحص المايك</button></div>
 {result&&<div className="filled" role="status"><p dir="auto">{result}</p>
 {dest>=0&&dest!==at&&<button className="simplify" onClick={()=>go(dest)}>افتح الجزء {dest+1}</button>}
 {!privatePreview&&dest>=0&&!orig&&!reader.busy&&<button className="simplify" onClick={()=>reader.speak({text:result})}><Volume2/>اسمع الجواب</button>}
 </div>}{reader.panel}</section>
 <div className="moreRow"><button onClick={goHome}><Plus/>محاضرة جديدة</button><button onClick={()=>open("review")}><BookMarked/>مراجعتي</button></div>
 </div>}
 {!working&&<div className="end4"><button onClick={()=>open("account")}><LockKeyhole/> الحفظ والخصوصية</button><span>للدراسة فقط · راجع المعلومات بمصدرك</span><span dir="ltr">Med6 Tutor</span></div>}
 </>}
 </main>
 {msg&&<div className="toast4" role="status">{msg}</div>}
 {panel&&<Dialog name={titles[panel]} close={close} key={panel}>
 {panel==="tutor"&&privatePreview&&(draft||!orig)&&<TutorSetup scope={lib.id} source={draft||book} repair={repair?current:undefined} back={close} finish={item=>{
  if(item===current){refreshTracks(n=>n+1);close();message("فحصنا تسجيلات الدرس على الجهاز.");return}
  add(item);setDraft(undefined);paste("");name("")
 }}/>}
 {panel==="library"&&<>
 <div className="counter"><b>{my.length} محاضرات خاصة</b><How onPress={()=>help("library")} label="مساعدة المكتبة"/></div>
 <input type="search" placeholder="دوّر على محاضرة…" aria-label="البحث بمكتبتي" value={search} onChange={e=>query(e.target.value)}/>
 {names.length?names.slice().sort((a,b)=>b.time-a.time).map(r=>rowLink(r,true)):<p>ماكو محاضرة بهالاسم.</p>}
 {upload(true)}
 <button className="secondary" onClick={()=>open("review")}><CalendarCheck2/>مراجعتي</button>
 <div className="pair">{!privatePreview&&<button className="secondary" onClick={()=>open("link")}><Link2/>رابط مكتبتي</button>}<button className="secondary" onClick={()=>open("account")}>خيارات الحفظ</button></div>
 </>}
 {panel==="index"&&<>
 <div className="counter"><b dir="auto">{book.title}</b><button onClick={()=>select(marked?"":"only")} className="simplify"><Bookmark/>{marked?"كل الأجزاء":"المحفوظات"}</button></div>
 <input type="search" aria-label="ابحث بالمحاضرة" placeholder="رقم صفحة أو مصطلح…" value={search} onChange={e=>query(e.target.value)}/>
 {marked&&study.stars.length===0&&<p>اضغط علامة الحفظ يم عنوان الجزء حتى تلگاه هنا.</p>}
 {book.steps.map((s,i)=>({s,i})).filter(({s,i})=>(!marked||study.stars.includes(i))&&(!search||(/^\d+$/.test(digits(search))?s.page===digits(search):clean(s.title+" "+s.term+" "+s.passage+" "+s.points.join(" ")).includes(clean(search))))).map(({s,i})=>
 <button key={i} onClick={()=>go(i)} className={"indexLine"+(i===at?" active":"")}><small>{i+1}</small><b dir="auto">{s.title}</b><span>ص {s.page}</span>{study.seen.includes(i)&&<CheckCircle2/>}</button>)}
 </>}
 {panel==="paste"&&<><p>ألصق النص. إذا تريده يحتفظ بأرقام الصفحات، اكتب [صفحة ١٢] بسطر مستقل قبل نص كل صفحة.</p><input placeholder="عنوان المحاضرة (اختياري)" aria-label="عنوان المحاضرة" maxLength={95} value={label} onChange={e=>name(e.target.value)}/><textarea aria-label="نص المحاضرة" placeholder="نص المحاضرة…" rows={8} dir="auto" value={pasted} onChange={e=>paste(e.target.value)} maxLength={650000}/><button className="primary" disabled={!pasted.trim()} onClick={submitText}>ابدأ الشرح</button></>}
 {panel==="mic"&&<><MicCheck before={()=>{pause();stopMic()}} fill={edit} expanded/><p>راجع نص السؤال قبل ترسله.</p><button className="primary" onClick={close}>ارجع للسؤال</button></>}
 {panel==="quiz"&&<>
 <div className="counter"><b>الجزء {at+1} · {quiz.advanced?"تحدّي":"تثبيت الفكرة"}</b><How onPress={()=>help("quiz")} label="مساعدة الاختبار"/></div>
 <h3 dir="auto" className="question4">{qa.question}</h3>
 {qa.evidence?.kind==="self"&&!showRecall?<button className="primary" onClick={()=>revealRecall(true)}>اكشف الجواب</button>:<>
 {qa.evidence?.kind==="self"&&answer<0&&<p className="filled" dir="auto">{qa.why}</p>}
 {qa.options.map((option,i)=><button className={"pick4 "+(answer>=0?i===qa.answer?"correct":i===answer?"incorrect":"":"")} key={i} onClick={()=>answerQuiz(i)} disabled={answer>=0}><span>{String.fromCharCode(i+65)}</span><b dir="auto">{option}</b>{answer>=0&&i===qa.answer&&<Check/>}</button>)}
 {answer>=0&&<><div className="filled" role="status"><strong>{qa.evidence?.kind==="self"?"تقييمك مسجّل.":answer===qa.answer?"صح.":"راجع هالنقطة."}</strong><p dir="auto">{qa.why}</p>{step.evidence&&<button className="simplify" onClick={()=>open("source")}>راجع الدليل بالمحاضرة</button>}</div>
 {confidence<0?<><b>شكد متأكّد من جوابك؟</b><div className="chips">{["خمنت","متردّد","متأكّد"].map((t,i)=><button key={i} onClick={()=>remember(i)}>{t}</button>)}</div></>:<p>موعد المراجعة {dateOf(study.reviews![at].due)}</p>}
 <button className="primary" onClick={()=>at+1<n?go(at+1):open("review")}>{at+1<n?"الجزء التالي":"شوف المراجعة"}</button></>}</>}
 </>}
 {panel==="tools"&&<>{quickLinks}<button className="secondary" onClick={()=>open("mic")}><Mic/>فحص المايك وتفريغ السؤال</button><button className="secondary" onClick={()=>open("index")}><BookOpen/>فهرس المحاضرة</button></>}
 {panel==="note"&&<><p>ملاحظتك تنحفظ ويّا هالجزء.</p><textarea aria-label="ملاحظاتي" rows={6} dir="auto" maxLength={5000} placeholder="اكتب اللي تريد ترجعله…" value={study.notes[at]||""} onChange={e=>update({notes:{...study.notes,[at]:e.target.value}})}/><button className="primary" onClick={close}>تم</button></>}
 {panel==="cards"&&<Cards book={book} study={study} apply={update} go={go}/>}
 {panel==="clinic"&&<Clinic study={study} save={(i,score)=>{const old=rows.find(r=>r.book.id==="migraine")!.study.cases||{};update({cases:{...old,[i]:{day:dayAt(),score,attempts:(old[i]?.attempts||0)+1}}},"migraine")}} jump={i=>enter(rows.find(r=>r.book.id==="migraine")!,i)}/>}
 {panel==="source"&&<><h3>المقاطع المستخرجة من صفحة {step.page}</h3>{book.steps.filter(part=>part.page===step.page).map((part,i)=><section key={i}>
 {part.evidence&&<b dir="auto">{part.term}</b>}
 {part.passage?.split("\n").map((line,j)=><p key={j} className={part===step?"raw4 filled":"raw4"} dir="auto">
 {part.evidence&&<small>سطر {part.evidence.lines[j]} · </small>}{line}</p>)}
 </section>)}
 <small>أرقام السطور تخصّ النص المستخرج. راجع الرسم والجداول والأرقام بالملف الأصلي.</small>
 {!!current.skipped?.length&&<p>صفحات ما طلع منها نص كافي · {current.skipped.join("، ")}</p>}</>}
 {panel==="reference"&&<>{byStep[at].map(i=><a className="rowlink" key={i} href={sources[i][1]} target="_blank" rel="noreferrer">{sources[i][0]}</a>)}</>}
 {panel==="review"&&<>
 <div className="counter"><b>اليوم {stats.due.length} · تحتاج تثبيت {stats.weak.length}</b><How label="مساعدة المراجعة" onPress={()=>help("quiz")}/></div>
 {stats.items.length===0?<p>بعد ما جاوبت على سؤال. افتح أي جزء واضغط «اختبرني» حتى نرتّب مراجعتك.</p>:stats.items.map(r=><button className="indexLine" key={r.book.id+r.i} onClick={()=>enter(rows.find(x=>x.book.id===r.book.id)!,r.i)}><span>{r.ok?<CheckCircle2/>:<RotateCcw/>}</span><b dir="auto">{r.book.title} · {r.step.title}</b><small>{r.late?"اليوم":dateOf(r.due)}</small></button>)}
 <button className="primary" onClick={()=>enter(current)}>ارجع للدرس</button>
 <button className="secondary" onClick={()=>open("cards")}>بطاقات المحاضرة الحالية</button>
 <button className="secondary" onClick={()=>open("clinic")}><Stethoscope/>عيادة الصداع</button>
 </>}
 {panel==="link"&&<>
 {lib.key?<><div className="linkState"><CloudCheck/><h3>{status}</h3></div>
 <p>الرابط يرجّعك لآخر جزء درسته. تلگى كل محاضراتك بـ «مكتبتي». قبل ما تنتقل لجهاز ثاني، انتظر ظهور «مكتبة مرتبطة».</p>
 <div className="banner">أي شخص يحصل على الرابط يگدر يقرأ، يغيّر أو يحذف المكتبة. لا تنشره للطلاب.</div>
 <button className="primary" disabled={lib.pending||lib.dirty} onClick={copyLink}>{copied?<Check/>:<Copy/>}{copied?"نسخت رابط مكتبتي":"انسخ رابط مكتبتي"}</button>
 <button className="simplify" onClick={()=>display(!linkVisible)}>{linkVisible?<EyeOff/>:<Eye/>}{linkVisible?"اخفِ الرابط":"أظهر الرابط الخاص"}</button>
 {linkVisible&&<textarea aria-label="رابط مكتبتي" readOnly dir="ltr" value={lib.link} rows={4} onFocus={e=>e.currentTarget.select()}/>}
 {lib.error&&<div className="alert" role="alert">{lib.error}</div>}
 {lib.conflict?<><p>الحفظ بجهازين بنفس الوقت ما يكتب فوق تعديلاتك. نزّل النسخة المحلية قبل ما تسترجع آخر نسخة من الرابط.</p><button className="secondary" onClick={()=>backup(lib.shelf)}>نزّل المحلية</button><button className="secondary" onClick={()=>open("feedback")}>استرجع آخر تحديث</button></>:<>
 <button className="secondary" disabled={lib.pending} onClick={()=>lib.dirty?lib.sync():lib.retry()}>{lib.dirty?"زامن الآن":"تحديث من الرابط"}</button>
 {lib.dirty&&lib.error&&<button className="secondary" onClick={()=>backup(lib.shelf)}>نزّل نسخة من تعديلات هذا الجهاز</button>}
 <button className="secondary" disabled={lib.pending||lib.dirty} onClick={()=>open("leave")}>خروج من المكتبة المرتبطة</button>
 <button className="dangerBtn" disabled={lib.pending} onClick={()=>open("revoke")}><Link2Off/>ألغِ الرابط</button></>}
 </>:<>
 <div className="linkState"><LockKeyhole/><h3>مكتبة بدون تسجيل</h3></div>
 <p>حالياً تنحفظ دروسك بهذا المتصفّح فقط. إذا تريد تفتحها بجهاز ثاني، أنشئ رابط للمكتبة مرّة وحدة.</p>
 <p>نشفّر نص الدروس والأسئلة والملاحظات والتقدّم على جهازك ونحفظ النسخة المشفّرة بالخادم. الملف الأصلي والرسم اليدوي ما ينتقلن.</p>
 <div className="banner">الرابط مثل كلمة السر. أي شخص عنده الرابط يگدر يفتح مكتبتك ويعدّلها أو يحذفها. لا تشاركه ولا تحط بيانات مرضى.</div>
 <button className="primary" disabled={busy} onClick={lib.connect}><Link2/>أنشئ رابط خاص واحفظ مكتبتي</button>
 {lib.error&&<div className="alert" role="alert">{lib.error}</div>}
 <button className="secondary" disabled={busy} onClick={close}>أبقى على هالجهاز</button>
 <small>جهاز مشترك؟ احتفظ بنسخة، وبعدها امسح بيانات الموقع. إذا ضاع الرابط وما عندك جهاز مرتبط، ما نكدر نسترجعه.</small>
 </>}
 </>}
 {panel==="account"&&<>
 <p>الملفات تفتح محلياً. البيانات تنحفظ بنفس المتصفّح، وإذا تمسح بياناته أو تستخدم التصفّح الخاص ممكن تفقدها. {privatePreview?"حساب Puter للتحضير فقط. ما ينقل محاضراتك وملاحظاتك بين الأجهزة.":"مكتبة الرابط منفصلة عن المكتبة المحلية الأولى."}</p>
 {!privatePreview&&<button className="primary" onClick={()=>open("link")}><Link2/>رابط مكتبتي الخاص</button>}
 <button className="secondary" onClick={()=>backup(lib.shelf)}><Download/>نزّل نسخة احتياطية</button>
 <button className="secondary" onClick={()=>restoreInput.current?.click()}><FolderOpen/>استرجع من ملف</button>
 <small>النسخة الاحتياطية ملف مقروء يحتوي على النصوص والتقدّم. {privatePreview&&"تسجيلات Charon ورسومات القلم تبقى على هالجهاز. "}احفظه بمكان آمن.</small>
 <details className="engine"><summary>الخصوصية والصوت</summary><div className="stack"><p>{privatePreview?"التجربة محصورة بحسابك. تحضير الدروس يحتاج حساب Puter. نرسل النص بعد موافقتك فقط.":"ما نحتاج تسجيل بحساب ChatGPT ولا صلاحيات عليه."} الدروس ما تنعرض لزوار الموقع. {privatePreview?"الصوت الجديد من Gemini ويستهلك من حصّة حسابك بعد موافقتك.":"التنزيل الاختياري للترجمة أو الصوت يجيب نماذج من Hugging Face، والملف يبقى بجهازك."} إملاء المتصفّح المباشر ممكن يرسل الصوت لخدمة الإملاء. تگدر تكتب سؤالك أو تستعمل التفريغ المحلي من فحص المايك.</p>
 <p>كل من يستخدم نفس المتصفّح يگدر يرجع للمكتبة المفتوحة. لا ترفع معلومات مرضى أو ملفات ما عندك حق تستخدمها. الدراسة ما تغني عن رأي الطبيب أو المادة الأصلية.</p></div></details>
 <button className="secondary" onClick={()=>open("library")}><Library/>إدارة المحاضرات</button>
 </>}
 {panel==="restore"&&loaded&&<><p>راح نضيف {loaded.rows.filter(r=>!rows.find(b=>b.book.id===r.book.id)).length} محاضرات. إذا الدرس موجود راح نعتمد النسخة الأحدث.</p>
 <button className="primary" onClick={merge}>ادمج المكتبتين</button><button className="secondary" onClick={close}>إلغاء</button></>}
 {panel==="delete"&&<><p>تريد تحذف «{rows.find(r=>r.book.id===toDelete)?.book.title}» ويّا ملاحظاتها وتقدّمها من المكتبة الحالية؟</p>
 <button className="dangerBtn" onClick={()=>{reset();const sourceId=rows.find(r=>r.book.id===toDelete)?.book.tutor?.sourceId||toDelete
 if(!rows.some(r=>r.book.id!==toDelete&&r.book.tutor?.sourceId===sourceId))void discardRecordings(lib.id,sourceId).catch(()=>message("تعذّر مسح التسجيلات على الجهاز."))
 lib.change(v=>({...v,active:v.active===toDelete?"migraine":v.active,rows:v.rows.filter(r=>r.book.id!==toDelete)}));if(active===toDelete)page("home");open("library")}}>احذف المحاضرة</button><button className="secondary" onClick={()=>open("library")}>إلغاء</button></>}
 {panel==="revoke"&&<><p>تنحذف نسخة الخادم ويوقف الرابط على كل الأجهزة. تندمج دروس هالجهاز بمكتبتك المحلية، والنسخ اللي نزلتها قبل تبقى عندك.</p><button className="dangerBtn" onClick={async()=>{await lib.remove();open("account")}}>ألغِ الرابط واحذف النسخة المرتبطة</button><button className="secondary" onClick={()=>open("link")}>إلغاء</button></>}
 {panel==="feedback"&&<><p>راح تستبدل تعديلاتك غير المزامَنة بهالجهاز بالنسخة اللي على الرابط.</p><button className="secondary" onClick={()=>backup(lib.shelf)}>نزّل نسخة أولاً</button><button className="primary" onClick={()=>{goHome();lib.retry()}}>استرجع نسخة الرابط</button></>}
 {panel==="leave"&&<><p>تأكد إنك حافظ رابطك أولاً. نرجع للمكتبة المحلية ونشيل الارتباط من هذا المتصفّح.</p><button className="secondary" onClick={()=>open("link")}>ارجع للرابط</button><button className="primary" onClick={()=>{goHome();lib.leave()}}>تسجيل الخروج</button></>}
 {panel==="help"&&<>
 <div className="helpFocus"><Info/><p>{({
 start:"أنت بالرئيسية. إذا تحب تجرّب، اضغط «جرّب الشرح» وراح تسمع أول فقرة من درس الشقيقة.",
 sample:"هاي محاضرة جاهزة حتى تتعرّف على السبّورة بدون ما ترفع أي ملف. بيها شرح عراقي مسجّل وأسئلة وحالات تدريبية.",
 upload:privatePreview?"اختَر الملف وراجع النص، ثم سجّل الدخول إلى Puter بحساب مجاني. وافق على النص والصوت بشكل منفصل. الحد ٤٠ ميغابايت و٢٥٠ صفحة.":"اضغط «اختَر ملف المحاضرة» وحدّد ملف واحد. ينفتح الدرس مباشرة ونستخرج النص ونرتبه. الحد ٤٠ ميغابايت و٢٥٠ صفحة. الملفات المصوّرة تحتاج وقت أكثر. صدّر الشرائح المصوّرة كملف PDF.",
 lesson:"أنت على السبّورة. اقرا الفقرة أو اضغط تشغيل. اكتب بالقلم إذا تحب، وجرّب «اختبرني». «الجزء التالي» ينقلك، و«الفهرس» يرجّعك لأي صفحة.",
 explain:generated?"الشرح اللي تقراه من Gemma. «ما فهمت» يعرض تبسيط مكتوب، و«الدليل» يفتح سطور المحاضرة. افتح نصّ الإلقاء حتى تراجع التشكيل.":orig&&privatePreview?"هذا شرح الشقيقة الأصلي. اضغط رقم النقطة حتى ترجع إلها، و«ما فهمت» يفتح شرح ثاني بصوت الدكتور.":"الشرح يرتّب جمل المحاضرة ويحدّد شنو تركّز عليه. تگدر تترجم النص الإنجليزي محلياً. «ما فهمت» يختصر الفكرة. افتح النص الأصلي حتى تتأكّد.",
 ask:generated?"اكتب مصطلح من الدرس حتى تشوف الشرح المحفوظ ويّا سطره من المحاضرة. البحث ما يرسل سؤالك إلى Puter.":"اكتب المصطلح بنفس لغة الدرس. نبحث بالنص ونرجّع أقرب فقرة. إذا المايك مدعوم، افتحه وگول «وگّف» أو «ما فهمت». المايك ما يفتح من نفسه.",
 quiz:"جاوب وبعدين قيّم ثقتك. الأخطاء ترجع باچر، واللي تضبطه يبتعد موعده تدريجياً. من «مراجعتي» تلگى الموعد ونقاط الضعف.",
 library:privatePreview?"دروسك وتقدمك تنحفظ على هالجهاز. تگدر تنزّل نسخة من خيارات الحفظ.":"دروسك وتقدّمك هنا. اختَر اسم درس حتى تكمّل. استخدم «رابط مكتبتي» إذا تريد تفتح نفس المكتبة بجهاز ثاني."
 } as Record<string,string>)[hint]}</p></div>
 <div className="guideSteps">{[["اختَر محاضرة","ملف مقروء أو نص من ملاحظاتك."],["ادرس على السبّورة",privatePreview?"الشرح بحساب Puter. تختار النص أو الصوت العراقي عند التحضير.":"كل جزء إله شرح ونقاط. الصوت اختياري بأوّل استخدام."],["اختبر نفسك","جاوب وارجع لأخطائك من «مراجعتي»."]].map(([l,v],i)=><div key={i}><span>{i+1}</span><div><b>{l}</b><p>{v}</p></div></div>)}</div>
 <button className="primary" onClick={close}>فهمت</button><button className="simplify" onClick={()=>open("account")}>شلون تنحفظ دروسي؟</button>
 </>}
 {err&&<div className="alert" role="alert">{err}</div>}
 </Dialog>}
 </div>
}
