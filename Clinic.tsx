"use client"
import {useState,useRef,useEffect} from "react"
import {Stethoscope,MessageCircle,ChevronLeft,RotateCcw,ExternalLink,Mic,Send} from "lucide-react"
import type {Study} from "./lesson"
import {dateOf} from "./practice"
import {hear} from "./tutor"
import {cases,prompts,patientReply,queryPatient,tests,finding,evaluate,guideline} from "./clinical-cases"
export default function Clinic({study,save,jump}:{study:Study,save:(i:number,score:number)=>void,jump:(i:number)=>void}){
 const [idx,set]=useState(-1),[asked,ask]=useState<number[]>([]),[orders,order]=useState<number[]>([]),[stage,at]=useState(-1),[answers,pick]=useState<number[]>([])
 const [msg,note]=useState(""),[q,write]=useState(""),[listen,toggle]=useState(false)
 const mic=useRef<ReturnType<typeof hear>>(null)
 function halt(){mic.current?.();mic.current=null;toggle(false)}
 useEffect(()=>()=>mic.current?.(),[])
 function choose(i:number){halt();set(i);ask([]);order([]);at(-1);pick([]);note("");write("")}
 const c=cases[idx],d=c?.decisions[stage]
 const {history,exam,score}=evaluate(idx,asked,orders,answers)
 function interview(text:string,parts=queryPatient(text)){
 halt();write("")
 if(!parts.length){note("ما فهمت السؤال. جرّب تسأل عن التوقيت، نوع الألم، الأعراض، السوابق أو الأدوية.");return}
 ask(a=>[...new Set([...a,...parts])]);note(parts.map(j=>patientReply(idx,j)).join(" "))
 }
 function dictate(){if(listen)return halt();mic.current=hear(t=>interview(t),()=>{},note,halt,false);toggle(!!mic.current)}
 return <div className="stack">
 {idx<0?<><div className="filled"><h3>عيادة الصداع</h3><p>اختَر حالة خيالية. اسأل المريض، اطلب فحوصات، وشخّص واختَر الخطة. النتيجة تعتمد على القصة والفحص وثلاثة قرارات.</p></div>
 {cases.map((p,i)=>{const prev=study.cases?.[i];return <button className="rowlink" key={i} onClick={()=>choose(i)}><span className="symbol"><Stethoscope/></span><span><b>حالة 0{i+1} · {p.who}</b><small>{prev?"آخر نتيجة "+prev.score+" من ٥ • "+dateOf(prev.day):"ابدأ المقابلة"}</small></span><ChevronLeft/></button>})}
 <small>تدريب تعليمي. بالحالات الطارئة تطلب المساعدة فوراً بدون انتظار إكمال الأسئلة.</small></>:<>
 <div className="counter"><button className="simplify" onClick={()=>choose(-1)}>الحالات</button><b>{c.who}</b></div>
 <div className="speech"><MessageCircle/>{c.chief}</div>
 {idx===2&&<div className="alert">حالة طارئة محتملة. فعّل التقييم العاجل فوراً وخذ التاريخ بالتوازي.</div>}
 {stage===-1?<><h3>اسأل المريض</h3>
 <form className="askLine" onSubmit={e=>{e.preventDefault();interview(q)}}><input aria-label="سؤالك للمريض" value={q} maxLength={300} onChange={e=>write(e.target.value)} placeholder="مثلاً، وين تحس بالوجع؟"/><button className="secondary" type="button" aria-label="إملاء السؤال" onClick={dictate}><Mic/>{listen?"وگّف":""}</button><button aria-label="إرسال للمريض" className="primary" disabled={!q.trim()}><Send/></button></form>
 <small>المريض يجاوب من خمس نواحي بالقصة. الإملاء قد يستخدم خدمة المتصفّح.</small>
 {msg&&<div className="speech" role="status"><MessageCircle/>{msg}</div>}
 <div className="chips">{prompts.map((p,i)=><button key={i} onClick={()=>interview(p,[i])}>{asked.includes(i)?"✓ ":""}{p}</button>)}</div>
 <h3>اطلب الفحوصات</h3><div className="chips">{tests.map((x,i)=><button key={i} disabled={orders.includes(i)} onClick={()=>order(old=>[...old,i])}>{orders.includes(i)?"✓ ":""}{x}</button>)}</div>
 {orders.map(i=><div key={i} className="filled"><b>{tests[i]}</b><p>{finding(idx,i)}</p></div>)}
 <button className="primary" onClick={()=>{halt();at(0)}}>اتخذ القرارات</button></>:d?<>
 <small>القرار {stage+1} من ٣</small><details><summary>القصة والفحص</summary>{asked.map(i=><p key={i}>{patientReply(idx,i)}</p>)}{orders.map(i=><p key={i}>{finding(idx,i)}</p>)}</details>
 <h3>{d[0]}</h3><div className="options">{d[1].map((x,i)=><button dir="auto" key={x} onClick={()=>{const a=[...answers,i];pick(a);at(stage+1);if(stage===2)save(idx,evaluate(idx,asked,orders,a).score)}}>{x}</button>)}</div>
 {stage===0&&<button className="secondary" onClick={()=>at(-1)}>أكمل المقابلة</button>}
 </>:<>
 <div className="filled"><h2>نتيجتك {score} من ٥</h2><p>{history?"✓ أخذت تفاصيل عن بداية الألم ومدته.":"راجع التوقيت والأدوية وخذ ثلاث نقاط على الأقل من القصة."}</p><p>{exam?"✓ طلبت الفحص والتقييم المطلوب.":"راجع الفحص العصبي "+(["","ومناقشة التصوير مع الاختصاصي","والتصوير الطبقي الطارئ","","ومذكّرة المسكّنات"][idx])}</p></div>
 {c.decisions.map(([label,choices,ok,reason],i)=><div key={label} className={"feedback "+(answers[i]===ok?"pass":"fail")}><strong>{answers[i]===ok?"✓ ":"✕ "}{label}</strong><p dir="auto">{choices[ok]}</p><p>{reason}</p></div>)}
 <a href={c.link} className="rowlink" target="_blank" rel="noreferrer">مرجع الحالة <ExternalLink/></a>
 {idx!==2&&<a href={guideline} className="rowlink" target="_blank" rel="noreferrer">دليل التقييم والعلاج البريطاني <ExternalLink/></a>}
 <div className="pair"><button className="primary" onClick={()=>jump(c.part)}>راجع على السبّورة</button><button className="secondary" onClick={()=>choose(idx)}><RotateCcw/>إعادة</button></div></>}
 </>}</div>
}
