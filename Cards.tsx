"use client"
import {useState} from "react"
import {RotateCcw,Check,BookOpen,Layers3,Eye} from "lucide-react"
import {reference} from "./teach"
import {type Book,type Study} from "./lesson"
import {scheduleCard,dueCards,dateOf,dayAt} from "./practice"
type Props={book:Book,study:Study,apply:(p:Partial<Study>)=>void,go:(i:number)=>void}
export default function Cards({book,study,apply,go}:Props){
 const initial=()=>book.steps.map((_,i)=>i).sort((a,b)=>Number(study.cards?.[a]??0)-Number(study.cards?.[b]??0))
 const due=dueCards(book,study)
 const [deck,set]=useState(()=>due.length?due:initial()),[missed,repeat]=useState<number[]>([]),[shown,flip]=useState(false),[pos,next]=useState(0)
 const i=deck[pos],s=book.steps[i]
 function begin(d:number[]){set(d);repeat([]);flip(false);next(0)}
 function rate(ok:boolean){
 if(!shown||!s)return
 if(!ok)repeat([...missed,i])
 apply(scheduleCard(study,i,ok))
 flip(false);next(pos+1)
 }
 if(!s)return <div className="stack"><section className="filled"><h2>تذكّرت {deck.length-missed.length} من {deck.length}</h2><p>تتباعد المراجعات من يوم إلى ٣، ٧، ١٤ و٣٠ يوم.</p></section>
 {deck.map(j=><small key={j}>{book.steps[j].title} · {dateOf(study.cardPlan?.[j]?.due??dayAt()+1)}</small>)}
 {missed.length>0&&<button className="primary" onClick={()=>begin(missed)}><RotateCcw/>أعيد الصعبة · {missed.length}</button>}
 <button className="secondary" onClick={()=>begin(initial())}><Layers3/>كل البطاقات</button></div>
 return <div className="stack">
 <div className="counter"><b dir="auto">{book.title}</b><small>بطاقة {pos+1} من {deck.length}</small></div>
 <div className="progress"><i style={{width:pos*100/deck.length+"%"}}/></div>
 {study.cardPlan?.[i]&&<small>موعد المراجعة · {dateOf(study.cardPlan[i].due)}</small>}
 <section className="flash" key={i}>
 <small>{s.evidence?"استرجع الفكرة بكلامك":book.excerpt?"كمّل الجملة قبل ما تكشفها":"تذكّر أهم ٣ نقاط عن"}</small>
 <h2 dir="auto">{book.excerpt?s.question.replace("كمّل النص حسب المحاضرة.","").trim():s.term}</h2>
 {shown&&<div className="flashAnswer">
 {book.excerpt?<h3 dir="auto">{s.options[s.answer]}</h3>:s.points.map((p,j)=><p key={j} dir="auto">{p}</p>)}
 <p dir="auto">{book.excerpt?s.why:s.simple}</p>\n {s.evidence&&<small>{reference(s.page!,s.evidence.lines)}</small>}</div>}
 </section>
 {!shown?<button className="primary" onClick={()=>flip(true)}><Eye/>اكشف الجواب</button>:<div className="pair"><button className="primary" onClick={()=>rate(true)}><Check/>تذكّرتها</button><button className="secondary" onClick={()=>rate(false)}><RotateCcw/>أعيدها</button></div>}
 <button className="simplify" onClick={()=>go(i)}><BookOpen/>راجع على السبّورة</button>
 <small>بعد ما تقيّم البطاقة، ترجع باچر. إذا تتذكّرها بموعدها يصير الفاصل ٣ أيام، أسبوع، أسبوعين وشهر. إذا نسيتها ترجع باچر.</small>
 </div>
}
