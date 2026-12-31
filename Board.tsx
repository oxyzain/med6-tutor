"use client";
import {useRef,useState,useEffect,useImperativeHandle,type Ref} from 'react';
import type { PointerEvent as P } from 'react';
import {recordedTrack} from "./recordings"
import {privatePreview} from "./shelf"
import type {Book,Step} from "./lesson";
import {Square,Eraser,Bookmark,PenLine,Undo2,Trash2,Maximize,Minimize,Play,Pause,RotateCcw,Volume2,VolumeX,SkipForward,SkipBack,Hand,Highlighter,Check,Headphones} from "lucide-react";
import {useReader} from "./Reader"
import {nextRate,voiceParts} from "./speech"
import Chalk from './Chalk';
import MapBoard from "./MapBoard"
import {cues} from "./doctor"
import {boardTiming,cueIndex,resumeKey,resumeTime} from "./playback"
export type Playback={restart:()=>void,resume:()=>void,pause:()=>void,slow:()=>void}
type Ink={width?:number,color:string,d:string,high:boolean};
const fmt=(s:number)=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
const inks=["#1e5cb4","#d64840","#087863"];
type Props={scope:string,tutor?:Book["tutor"],track:string,speech:string,simple:boolean,nextStep?:Step,variant:string,control:Ref<Playback>,original:boolean,at:number,step:Step,storage:string,mark:boolean,onMark:()=>void,onEnd:()=>void,onGo:(i:number)=>void,count:number,halt:boolean,wide:boolean,onWide:()=>void}
export default function Board({scope,tutor,track:originalTrack,speech,simple,nextStep,variant,control,original,at,step,storage,mark,onMark,onEnd,onGo,count,halt,wide,onWide}:Props){
 const [stored,setStored]=useState<{url:string,starts:number[]}>()
 const track=originalTrack||stored?.url||""
 const recorded=tutor?.mode==="audio"&&!simple&&(!privatePreview||tutor.engine==="puter"&&tutor.voice==="Charon")
 const canRead=!privatePreview&&!tutor
 const plan=step.evidence&&canRead?{parts:voiceParts(step,simple),next:nextStep?.evidence?voiceParts(nextStep):undefined}:{}
 const [pen,setPen]=useState(-1),[paths,setPaths]=useState<Ink[]>([]),[undo,setUndo]=useState<Ink[]>([]);
 const [width,size]=useState(1),[penOnly,stylus]=useState(false)
 const live=useRef<Ink[]>([])
 function put(ink:Ink[]){live.current=ink;setPaths(ink)}
 useImperativeHandle(control,()=>({
 pause:()=>{audio.current?.pause();reader.stop()},
 resume:()=>{if(!playing&&!reader.busy)play()},
 restart:()=>{rewind();if(!playing)play(true)},
 slow:()=>{setSpeed(.8);try{localStorage.setItem("m6-rate",".8")}catch{}
 if(track&&audio.current){audio.current.playbackRate=.8;audio.current.play().catch(()=>setError("اضغط تشغيل."))}
 else if(canRead)reader.speak({...plan,text:speech,finish:onEnd,stage:setLive,speed:.8,from:where.current,position:i=>{where.current=i}})}
 }))
 const [playing,setPlaying]=useState(false),[begun,setBegun]=useState(false),[t,setT]=useState(0),[speed,setSpeed]=useState(1),[muted,setMuted]=useState(false),[error,setError]=useState("");
 const audio=useRef<HTMLAudioElement>(null),active=useRef<number|null>(null),last=useRef([0,0]);
 const [duration,length]=useState(1);
 const where=useRef(0)
 const reader=useReader(),[liveStage,setLive]=useState(-1)
 const {starts,points,links}=boardTiming(at,simple,track?(stored?.starts||cues(track,at,duration)):[],duration,privatePreview&&original)
 const stage=!track?reader.busy?liveStage:-1:begun?(points[cueIndex(starts,t,duration)]??-1):-1
 const positionKey=resumeKey(storage,simple)
 const loaded=useRef(false),lastSaved=useRef(-1)
 const [ready,setReady]=useState(false),[restored,savedFrom]=useState(false)
 function remember(el:HTMLAudioElement,force=false){
  if(!privatePreview||!loaded.current||!Number.isFinite(el.duration)||el.duration<=0)return
  const second=el.currentTime
  if(!Number.isFinite(second)||(!force&&Math.abs(second-lastSaved.current)<.75))return
  try{
   if(el.ended||second<=0||second>=el.duration-.15)localStorage.removeItem(positionKey)
   else localStorage.setItem(positionKey,JSON.stringify({duration:el.duration,second}))
   lastSaved.current=second
  }catch{setError("ما گدرنا نحفظ موضع التسجيل على هالجهاز.")}
 }
 function metadata(el:HTMLAudioElement){
  if(!Number.isFinite(el.duration)||el.duration<=0)return
  length(el.duration)
  if(!privatePreview||loaded.current)return
  loaded.current=true;setReady(true)
  try{
   const saved=resumeTime(localStorage.getItem(positionKey),el.duration)
   if(saved&&el.currentTime<.25){
    el.currentTime=saved;lastSaved.current=saved;setT(saved);setBegun(true);savedFrom(el.paused)
   }
  }catch{setError("ما گدرنا نرجع لموضع التسجيل. شغّله من البداية.")}
 }
 function seek(second:number){
  const el=audio.current
  if(!el||!Number.isFinite(el.duration)||second<0||second>el.duration)return
  el.currentTime=second;setT(second);setBegun(true);savedFrom(false);remember(el,true)
 }
 useEffect(()=>{
  const el=audio.current
  if(!privatePreview||!el)return
  const saveNow=()=>remember(el,true)
  const visibility=()=>{if(document.hidden)saveNow()}
  if(el.readyState>=1)metadata(el)
  window.addEventListener("pagehide",saveNow)
  document.addEventListener("visibilitychange",visibility)
  return ()=>{saveNow();window.removeEventListener("pagehide",saveNow);document.removeEventListener("visibilitychange",visibility)}
 },[track,positionKey])
 useEffect(()=>{try{stylus(localStorage.getItem("m6-pen-only")==="1");put(JSON.parse(localStorage.getItem(storage)||'[]'));setSpeed(Number(localStorage.getItem("m6-rate")||1))}catch{}
 const el=audio.current;return()=>{el?.pause()}},[storage]);
 useEffect(()=>{
 if(!recorded||!tutor)return
 let current=true,url=""
 recordedTrack(scope,tutor,step).then(result=>{
  if(!current)return
  url=URL.createObjectURL(result.blob)
  setStored({url,starts:result.starts})
 }).catch(()=>{if(current)setError("التسجيل ما انفتح. اضغط فحص واستكمال الصوت. النص موجود.")})
 return()=>{current=false;if(url)URL.revokeObjectURL(url)}
 },[scope,tutor,step,recorded])
 useEffect(()=>{where.current=0},[speech])
 useEffect(()=>{if(halt){audio.current?.pause();reader.stop()}},[halt]);
 function save(ink:Ink[]){try{localStorage.setItem(storage,JSON.stringify(ink))}catch{setError("ما بقى مكان لحفظ الرسم على الجهاز.")}}
 function point(e:{clientX:number,clientY:number},b:DOMRect){return [Math.round(810*(e.clientX-b.left)/b.width),Math.round(414*(e.clientY-b.top)/b.height)]}
 function rub(x:number,y:number){
 const prev=live.current,next=prev.filter(p=>{
 let a=NaN,b=NaN
 for(const m of p.d.matchAll(/[ML](-?\d+) (-?\d+)/g)){
 const u=+m[1],v=+m[2]
 if(isNaN(a)){a=u;b=v}
 const dx=u-a,dy=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
 if((a+t*dx-x)**2+(b+t*dy-y)**2<(12+(p.width||3)/2)**2)return false
 a=u;b=v
 }return true})
 if(prev.length!==next.length)put(next)
 }
 function draw(e:P<SVGSVGElement>){
 if(pen<0||active.current!==null||(penOnly&&e.pointerType!=="pen"))return
 if(pen!==4&&paths.length>=180){setError("وصلت لحدّ الرسم بهالجزء. امسح كم خط حتى تكمّل.");return}
 const [x,y]=point(e,e.currentTarget.getBoundingClientRect());e.currentTarget.setPointerCapture(e.pointerId);active.current=e.pointerId;last.current=[x,y]
 setUndo(pen===4?paths:[])
 if(pen===4)return rub(x,y)
 const base=(pen===3?[13,21,31]:[2.1,3.6,6])[width]
 put([...live.current,{color:pen===3?"#ffd544":inks[pen],d:"M"+x+" "+y+"l0.01 0.01",high:pen===3,width:base*(pen!==3&&e.pointerType==="pen"?0.8+e.pressure*0.7:1)}])
 }
 function line(e:P<SVGSVGElement>){
 if(active.current!==e.pointerId)return
 const b=e.currentTarget.getBoundingClientRect(),coalesced=e.nativeEvent.getCoalescedEvents?.()
 let path=""
 for(const f of coalesced?.length?coalesced:[e]){
 const [x,y]=point(f,b);if((x-last.current[0])**2+(y-last.current[1])**2<2)continue
 last.current=[x,y]
 if(pen===4)rub(x,y);else path+="L"+x+" "+y
 }
 const old=live.current,p=old.at(-1)
 if(path&&p&&p.d.length<24000)put([...old.slice(0,-1),{...p,d:p.d+path}])
 }
 function finish(e:P<SVGSVGElement>){if(active.current!==e.pointerId)return;if(e.type==="pointerup")line(e);active.current=null;save(live.current)}
 function ended(){setT(duration);setPlaying(false);onEnd()}
 function play(force?:unknown){
 if(!canRead&&!track)return
 setError("");if(!track){
 if(force!==true&&(reader.busy||reader.prompt)){reader.stop();return}
 reader.speak({...plan,text:speech,finish:()=>{where.current=0;onEnd()},stage:setLive,speed,from:where.current,position:i=>{where.current=i}});return
 }
 if(track&&audio.current){
 const el=audio.current;
 if(playing){el.pause();return}
 if(el.ended||(el.readyState>=1&&el.currentTime>=el.duration-.06)){el.currentTime=0;setT(0)}
 el.playbackRate=speed;el.play().catch(x=>{if(x.name!=="AbortError")setError("ما اشتغل التسجيل. اضغط تشغيل مرة ثانية أو اقرأ الشرح أدناه.")});return}
 }
 function rewind(){where.current=0;if(!track){reader.stop();return}seek(0);setBegun(playing)}
 function rate(){const s=nextRate(speed);setSpeed(s);if(audio.current)audio.current.playbackRate=s;try{localStorage.setItem("m6-rate",String(s))}catch{}}
 return <section className={"whiteboard"+(wide?" wide":"")}>
 <div className="toolbar"><div className="toolTitle"><h2>{step.title}</h2><button aria-label={mark?"إزالة العلامة":"حفظ للمراجعة"} title="حفظ للمراجعة" className={mark?"marked":""} onClick={onMark}><Bookmark fill={mark?"currentColor":"none"}/></button></div>
 <div className="tools" dir="ltr"><button title={wide?'تصغير':'تكبير السبورة'} aria-label={wide?'تصغير':'تكبير السبورة'} onClick={onWide}>{wide?<Minimize/>:<Maximize/>}</button>
 {pen>=0&&<><i/><button aria-label="مسح الكل" title="مسح الكل" disabled={!paths.length} onClick={()=>{setUndo(paths);put([]);save([])}}><Trash2/></button>
 <button aria-label="تراجع" title="تراجع" disabled={!paths.length&&!undo.length} onClick={()=>{const arr=undo.length?undo:paths.slice(0,-1);setUndo([]);put(arr);save(arr)}}><Undo2/></button></>}
 <i/><button aria-label="قلم التظليل" title="قلم التظليل" className={pen===3?"picked":""} onClick={()=>setPen(pen===3?-1:3)}><Highlighter/></button>
 <button aria-label="قلم الرسم" title="قلم الرسم" className={pen>=0&&pen<3?"picked":""} onClick={()=>setPen(pen>=0&&pen<3?-1:0)}><PenLine/></button>
 {pen>=0&&<div className="palette">{inks.map((c,i)=><button className="inkColor" key={i} aria-label={["أزرق","أحمر","أخضر"][i]} onClick={()=>setPen(i)} style={{background:c}}>{pen===i&&<Check size={14}/>}</button>)}<button className={pen===4?"picked":""} title="ممحاة" aria-label="ممحاة" aria-pressed={pen===4} onClick={()=>setPen(pen===4?0:4)}><Eraser/></button>
 <button onClick={()=>size((width+1)%3)} aria-label="سُمك الخط" title="سُمك الخط"><i style={{width:20,height:2+width*2,borderRadius:5,background:"currentColor"}}/></button>
 <button className={"onlyPen "+(penOnly?"picked":"")} dir="rtl" aria-pressed={penOnly} onClick={()=>{stylus(!penOnly);try{localStorage.setItem("m6-pen-only",penOnly?"0":"1")}catch{}}}>القلم فقط</button>
 <button title="إنهاء الرسم" aria-label="إنهاء الرسم" onClick={()=>setPen(-1)}><Hand/></button></div>}</div></div>
 <div className="paper"><div className="drawingArea" dir="ltr">
 {original?<Chalk at={at} step={step} stage={stage} original/>:<MapBoard step={step} stage={stage}/>}
 <svg aria-label="طبقة الكتابة على السبورة" viewBox="0 0 810 414" preserveAspectRatio="none" className={"ink"+(pen>=0?" draw":"")} onPointerDown={draw} onPointerMove={line} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
 {paths.map((p,i)=><path d={p.d} key={i} fill="none" stroke={p.color} opacity={p.high?.43:1} strokeWidth={p.width??(p.high?21:3.4)} strokeLinecap="round" strokeLinejoin="round"/>)}
 </svg></div></div>
 {track&&<audio ref={audio} src={track} onError={()=>setError("تعذّر تشغيل التسجيل على هذا المتصفّح.")} onLoadedMetadata={e=>metadata(e.currentTarget)}
 onPlaying={()=>{setPlaying(true);setBegun(true);savedFrom(false)}}
 onPause={e=>{setPlaying(false);remember(e.currentTarget,true)}}
 onTimeUpdate={e=>{setT(e.currentTarget.currentTime);remember(e.currentTarget)}}
 onEnded={e=>{remember(e.currentTarget,true);ended()}} preload="metadata" muted={muted}/>}
 {privatePreview&&ready&&track&&links.length>0&&
 <div className="lessonCues" role="group" aria-label="انتقال لنقاط السبّورة">
 <span>{restored?<>كمّل من <bdi dir="ltr">{fmt(t)}</bdi></>:"نقاط السبّورة"}</span>
 {links.map(([time,i])=><button key={i} title={step.points[i]} aria-label={"انتقل للنقطة "+(i+1)}
  aria-current={stage===i?"step":undefined} onClick={()=>seek(time)}>
  <b>{i+1}</b><time dir="ltr">{fmt(time)}</time></button>)}</div>}
 {(canRead||track)&&<div className="voiceLine"><Headphones/>{variant}</div>}
 {(canRead||track)&&<div className="player" dir="ltr">
 <button className="navSkip" aria-label="الجزء السابق" title="الجزء السابق" disabled={!at} onClick={()=>onGo(at-1)}><SkipBack/></button>
 <button className="play" onClick={play} title={playing?"إيقاف مؤقت":reader.busy?"إيقاف القراءة":"شغّل الشرح"} aria-label={playing?"إيقاف مؤقت":reader.busy?"إيقاف القراءة":"شغّل الشرح"}>{playing?<Pause fill="currentColor"/>:reader.busy?<Square fill="currentColor"/>:<Play fill="currentColor"/>}</button>
 <button className="navSkip" aria-label="الجزء التالي" disabled={at+1===count} title="الجزء التالي" onClick={()=>onGo(at+1)}><SkipForward/></button>
 {track?<><time>{fmt(Math.min(t,duration))}</time><div className="wave">
 {Array.from({length:105},(_,i)=><b key={i} style={{height:(4+Math.abs(Math.sin(i*.91)*Math.cos(0.14*i))*23+(i%5)*1.3),background:i/105<=t/duration?"var(--brand)":"var(--wave)"}}/>)}
 <input aria-label="موضع التسجيل" type="range" value={Math.min(t,duration)} min={0} max={duration} step={.05} onChange={e=>seek(+e.target.value)}/></div><time>{fmt(duration)}</time></>:<button className="synth" onClick={play}>{reader.busy?"إيقاف":reader.prompt?"إغلاق":reader.ok?"اقرأ الدرس":"فعّل الصوت"}</button>}
 {track&&<button aria-label="إعادة من البداية" title="إعادة من البداية" onClick={rewind}><RotateCcw/></button>}
 <button className="pace" title="سرعة الشرح" aria-label="سرعة الشرح" onClick={rate} disabled={reader.busy}>{speed}×</button>
 {track&&<button className="sound" aria-label={muted?"فتح الصوت":"كتم الصوت"} onClick={()=>setMuted(!muted)}>{muted?<VolumeX/>:<Volume2/>}</button>}</div>}
 {recorded&&!track&&!error&&<small role="status">أفتح تسجيل الجزء…</small>}
 {!track&&canRead&&<div className="boardSpeech">{reader.panel}{!reader.prompt&&<details className="engine"><summary><Headphones/> إعدادات القراءة</summary>{reader.options}</details>}</div>}
 {error&&<div className="alert" role="alert">{error}</div>}
 </section>
}
