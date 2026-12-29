"use client"
import {useEffect,useRef,useState} from "react"
import {AudioWaveform,Mic,Square,Trash2,FileAudio2} from "lucide-react"
export function micReason(e:unknown){
 const name=e instanceof Error?e.name:""
 return name==="NotAllowedError"?"إذن المايك مرفوض. افتح الموقع بسفاري، ومن إعدادات الموقع اسمح بالميكروفون.":name==="NotFoundError"?"ما لگيت مايك متصل. جرّب تفصل السماعات.":name==="NotReadableError"?"المايك مشغول. أغلق المكالمة أو التسجيل وجرّب.":"تعذّر فتح المايك. جرّب سفاري مباشرة أو الإملاء من الكيبورد."
}
export default function MicCheck({before,fill,expanded=false}:{before:()=>void,fill:(s:string)=>void,expanded?:boolean}){
 const [mode,set]=useState<"idle"|"record"|"busy"|"start">("idle"),[msg,note]=useState(""),[url,show]=useState(""),[time,clock]=useState(0),[lang,select]=useState("ar")
 const [heard,display]=useState("")
 const track=useRef<MediaStream|null>(null),rec=useRef<MediaRecorder|null>(null),blob=useRef<Blob|null>(null),src=useRef(""),worker=useRef<Worker|null>(null),timer=useRef<ReturnType<typeof setInterval>|undefined>(undefined),audio=useRef<HTMLAudioElement>(null),version=useRef(0)
 function end(){clearInterval(timer.current);if(rec.current?.state==="recording")rec.current.stop();track.current?.getTracks().forEach(t=>t.stop());track.current=null}
 function dispose(){
 version.current++;end();audio.current?.pause();worker.current?.terminate();worker.current=null
 if(src.current)URL.revokeObjectURL(src.current)
 src.current="";blob.current=null
 }
 function clear(){dispose();set("idle");show("");note("");display("");clock(0)}
 useEffect(()=>{const hide=()=>{if(document.hidden)end()}
 document.addEventListener("visibilitychange",hide);return()=>{dispose();document.removeEventListener("visibilitychange",hide)}},[])
 async function record(){
 before();clear();set("start")
 const current=version.current
 try{
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")throw Error()
 const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
 if(version.current!==current){s.getTracks().forEach(t=>t.stop());return}
 track.current=s
 const r=rec.current=new MediaRecorder(s),parts:Blob[]=[]
 r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 r.onstop=()=>{
 if(version.current!==current)return
 end();set("idle")
 if(!parts.length)return note("ما وصل صوت. أعد التسجيل.")
 blob.current=new Blob(parts,{type:r.mimeType||parts[0].type})
 src.current=URL.createObjectURL(blob.current);show(src.current);note("اسمع التسجيل، وإذا بيه سؤال تگدر تحوّله إلى نص.")
 }
 r.onerror=()=>{clear();note("تعذّر التسجيل. جرّب إملاء الكيبورد.")}
 r.start();set("record");let seconds=0
 timer.current=setInterval(()=>{clock(++seconds);if(seconds>=15)end()},1000)
 }catch(e){if(version.current===current){clear();note(micReason(e))}}
 }
 async function convert(){
 const b=blob.current;if(!b)return
 audio.current?.pause();before();set("busy");note("أفحص التسجيل…")
 const current=version.current
 const fail=()=>{if(current!==version.current)return;worker.current?.terminate();worker.current=null;clearInterval(timer.current);set("idle");note("ما اكتمل التفريغ. تگدر تكتب سؤالك أو تستعمل مايك الكيبورد.")}
 timer.current=setInterval(fail,180000)
 try{
 const ac=new AudioContext()
 const decoded=await ac.decodeAudioData(await b.arrayBuffer()).finally(()=>ac.close().catch(()=>{}))
 const len=Math.ceil(decoded.duration*16000)
 if(!Number.isFinite(len)||len<4800||len>320000)throw Error()
 const off=new OfflineAudioContext(1,len,16000),node=off.createBufferSource()
 node.buffer=decoded;node.connect(off.destination);node.start()
 const pcm=(await off.startRendering()).getChannelData(0).slice()
 if(version.current!==current)return
 if(!pcm.some(v=>Math.abs(v)>.015)){clearInterval(timer.current);set("idle");note("الصوت ضعيف جداً. قرّب المايك وسجّل من جديد.");return}
 const w=worker.current=new Worker("./dictate.mjs",{type:"module"})
 note("أحمّل محرّك الإملاء…");w.onerror=fail
 w.onmessage=({data:d})=>{
 if(version.current!==current)return
 if(d.error)return fail()
 if(d.percent!=null)return note("تحميل ملف الإملاء · "+d.percent+"٪")
 if(d.decode)return note("أحوّل كلامك إلى نص…")
 w.terminate();worker.current=null;clearInterval(timer.current);set("idle")
 if(!d.text)return note("ما سمعت سؤال واضح. جرّب مرة ثانية.")
 display(d.text);fill(d.text);note("راجِع الكلمات بحقل السؤال قبل الإرسال، خصوصاً أسماء الأدوية.")
 }
 w.postMessage({samples:pcm,lang},[pcm.buffer])
 }catch{fail()}
 }
 return <details className="engine micCheck" open={expanded||undefined} onToggle={e=>{if(!e.currentTarget.open){clear()}}}>
 <summary><AudioWaveform/>فحص المايك وتسجيل سؤال</summary>
 <div className="stack">
 <small>سجّل لحد ١٥ ثانية واسمع صوتك. التسجيل يبقى داخل الصفحة وينمسح عند غلق الفحص. لا تسجّل بيانات مرضى.</small>
 {mode==="record"?<button className="primary" onClick={end}><Square/>أوقف التسجيل · {time} ث</button>:mode==="idle"?<button className="secondary" onClick={record}><Mic/>{url?"سجّل من جديد":"جرّب المايك"}</button>:<button className="secondary" onClick={clear}>إلغاء</button>}
 {url&&<><audio controls src={url} ref={audio} onPlay={before}/><small>تحويل اختياري على جهازك. أول مرة يحتاج تقريباً ٦٥ ميغابايت مع ملفات الإملاء من Hugging Face. التسجيل ما ينرسل لخدمة التفريغ.</small>
 <div className="pair"><button className="secondary" onClick={convert} disabled={mode!=="idle"}><FileAudio2/>حوّل إلى نص</button>
 <select aria-label="لغة التسجيل" value={lang} onChange={e=>select(e.target.value)}><option value="ar">عربي</option><option value="en">English</option></select>
 <button className="iconBtn" onClick={clear} aria-label="امسح التسجيل"><Trash2/></button></div></>}
 {msg&&<small role="status">{msg}</small>}{heard&&<p dir="auto">{heard}</p>}
 </div></details>
}
