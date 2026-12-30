"use client"
import {useEffect,useRef,useState} from "react"
import {AudioLines,Check,Download,Square,Volume2} from "lucide-react"
import {type ReadPlan,accepted,permit,readText,stopRead,unlock,currentVoice,voiceKey,forgetReader} from "./speech"

type Request=ReadPlan&{text:string,finish?:()=>void,stage?:(n:number)=>void,speed?:number,from?:number,position?:(i:number)=>void}
export function useReader(){
 const [ok,allow]=useState(false),[prompt,open]=useState(false),[busy,run]=useState(false)
 const [message,note]=useState(""),[line,say]=useState(""),[err,warn]=useState(""),[voice,pick]=useState("M1")
 const [from,mark]=useState(0)
 const pending=useRef<Request|null>(null),active=useRef(false)
 function sync(){allow(accepted());pick(currentVoice())}
 useEffect(()=>{
 sync();window.addEventListener("m6-reader",sync)
 return()=>{if(active.current)stopRead();active.current=false;window.removeEventListener("m6-reader",sync)}
 },[])
 function stop(){
 if(active.current)stopRead()
 pending.current=null;active.current=false;open(false);run(false);note("");say("");warn("");mark(0)
 }
 function speak(req:Request,chosen=voice){
 stop();unlock()
 if(!accepted()){pending.current=req;open(true);return}
 active.current=true;run(true)
 readText(req.text,{
 message:note,begin:(chunk,i,total)=>{req.position?.(i);say(chunk.text);mark(Math.round((i+1)*100/total));note("الجملة "+(i+1)+" من "+total);req.stage?.(chunk.point??Math.floor(3*i/total))},
 done:()=>{active.current=false;run(false);note("");say("");mark(0);req.stage?.(-1);req.finish?.()},
 fail:e=>{active.current=false;run(false);note("");say("");warn(e);mark(0);req.stage?.(-1)}
 },chosen,req.speed,req.from,req)
 }
 function enable(){
 const req=pending.current
 permit(true);window.dispatchEvent(new Event("m6-reader"));open(false)
 if(req)speak(req)
 }
 function choose(v:string){
 pick(v)
 try{localStorage.setItem(voiceKey,v);window.dispatchEvent(new Event("m6-reader"))}catch{}
 }
 const intro=<div className="stack localIntro">
 <b><AudioLines/> صوت المحاضرات الجديدة</b>
 <small>يوجّهك الدكتور العراقي بين النقاط. قارئ مستقل ينطق النص بالعربي والإنجليزي بصوت مولّد. أول تشغيل يحتاج تنزيل حوالي ١١٧ ميغابايت، جزء منه من Hugging Face. نص الدرس ما ينرسل لخدمة الصوت.</small>
 <small>للدراسة فقط. بالتفعيل تلتزم <a href="./speech-license.txt" target="_blank" rel="noreferrer">برخصة الصوت وقيودها</a>، ومنها منع تقديم نصيحة طبية أو تفسير نتائج مريض. <a href="./speech-about.txt" target="_blank" rel="noreferrer">عن المحرّك</a></small>
 <div className="pair"><button onClick={enable} className="primary"><Download/>{pending.current?"فعّل وشغّل":"فعّل الصوت"}</button>{prompt&&<button className="secondary" onClick={stop}>إلغاء</button>}</div>
 </div>
 const panel=prompt?intro:busy?<div className="readerState">
 <div className="counter"><b role="status"><AudioLines/>{message||"أجهّز الصوت…"}</b><button onClick={stop} className="simplify"><Square size={16}/>إيقاف</button></div>
 {line&&<p dir="auto">{line}</p>}
 <div className="progress"><i style={{width:(message.includes("٪")?Number(message.match(/[0-9]+/)?.[0]):from)+"%"}}/></div>
 </div>:err?<div role="alert" className="alert">{err}</div>:null
 const options=<div className="stack">
 <div className="pair">{[["M1","عميق ومتأنّي"],["M3","أسرع ومباشر"]].map(([v,name])=><button key={v} className={"secondary"+(v===voice?" currentVoice":"")} onClick={()=>choose(v)} aria-pressed={v===voice} disabled={busy}>{v===voice&&<Check/>}{name}</button>)}</div>
 {ok?<><small>الصوت المولّد مفعّل. أوّل تشغيل ينزّل ملفات الصوت. يحتفظ بيها المتصفّح حسب المساحة. تگدر تغيّر النبرة قبل القراءة. <a href="./speech-license.txt" target="_blank" rel="noreferrer">قيود الاستخدام</a></small>
 <button className="simplify" onClick={()=>{stop();forgetReader().catch(()=>warn("تعذّر حذف كافّة ملفات الصوت.")).finally(()=>window.dispatchEvent(new Event("m6-reader")))}}>عطّل القارئ وامسح ملفات النموذج المحفوظة</button></>:!prompt&&intro}
 </div>
 return {busy,stop,speak,panel,options,ok,prompt}
}

export function SpokenReply({text}:{text:string}){
 const r=useReader()
 return <><button className="secondary" onClick={()=>r.busy?r.stop():r.speak({text})}>{r.busy?<Square/>:<Volume2/>}{r.busy?"إيقاف":"اسمع الجواب"}</button>{r.panel}</>
}
