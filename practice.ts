import type {Study,Book,Step} from './lesson'
export type Records=Record<string,{study:Study,time:number,dirty?:boolean}>
export type Score=NonNullable<Study["reviews"]>[string]
export type Challenge=Pick<Step,'question'|'options'|'why'|'answer'|'evidence'>
export type Entry={book:Book,i:number}
export const dayAt=(time=Date.now())=>Math.floor((time+10800000)/86400000)
export const dateOf=(d:number)=>new Intl.DateTimeFormat('ar-IQ',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(d*86400000))
export const addDay=(s:Study,d=dayAt())=>Array.from(new Set([...(s.days||[]),d])).sort((a,b)=>a-b).slice(-400)
export const right=(s:Study,i:number,p:Step)=>s.reviews?.[i]?.ok??(s.answers[i]==null?null:s.answers[i]===p.answer)
export function mark(s:Study,i:number,choice:number,confidence:number,q:Challenge,advanced:boolean,part:Step,today=dayAt()){
 const ok=choice===q.answer,prev=s.reviews?.[i],old=right(s,i,part)
 const level=!ok||confidence===0?0:confidence===1?1:Math.min(5,(prev?.level||0)+(prev&&prev.due>today&&prev.level>0?0:1))
 const score:Score={ok,attempts:(prev?.attempts??Number(old!==null))+1,wins:(prev?.wins??Number(old===true))+Number(ok),due:today+[1,1,3,7,14,30][level],last:today,confidence,level,advanced}
 return {seen:[...new Set([...s.seen,i])],answers:{...s.answers,[i]:choice},reviews:{...s.reviews,[i]:score},days:addDay(s,today)}
}
export function overview(books:Book[],data:Records,today=dayAt()){
 let total=0,wins=0;const days=new Set<number>()
 const items=books.flatMap(book=>{
 const s=data[book.id]?.study;if(!s)return []
 s.days?.forEach(d=>days.add(d))
 return book.steps.flatMap((step,i)=>{
 const ok=right(s,i,step);if(ok==null)return []
 const sc=s.reviews?.[i];total+=sc?.attempts??1;wins+=sc?.wins??Number(ok)
 const due=sc?.due??today,confidence=sc?.confidence??0
 return [{book,i,step,ok,due,confidence,late:due<=today,score:sc,rank:(!ok&&confidence===2?0:!ok?1:confidence<2?2:3)}]
 })
 }).sort((a,b)=>Number(b.late)-Number(a.late)||a.rank-b.rank||a.due-b.due)
 const due=items.filter(x=>x.late),weak=items.filter(x=>!x.ok||x.confidence<2)
 let streak=0;for(let d=days.has(today)?today:today-1;days.has(d);d--)streak++
 return {items,due,weak,days,total,wins,streak,rate:total?Math.round(wins*100/total):null}
}
export function tagsFor(b:Book,r:Records){
 const t=r[b.id]?.study.tags;return {year:t?.year??b.year??'',teacher:t?.teacher??b.teacher??'',subject:t?.subject||b.subject}
}
export const bank:Challenge[]=[
 {question:"Which detail supports activity aggravation even when a patient avoids exercise during attacks?",options:["She avoids stairs because walking makes her head pound","She naps every afternoon","She reads in English","She eats a smaller breakfast"],answer:0,why:"معيار النشاط يشمل تجنّب المشي أو صعود الدرج لأن الحركة تزيد الألم."},
 {question:"A 30-year-old has six untreated 12-hour attacks with moderate, unilateral pain. Which finding completes the symptom criteria if there is no alternative explanation?",options:["Fatigue alone","Photophobia alone","Vomiting without sound sensitivity","Sound sensitivity and hunger only"],answer:2,why:"التقيؤ يكفي للمجموعة المرافقة حتى بدون حساسية الضوء والصوت."},
 {question:"In typical visual aura followed by sensory symptoms, to what does the usual 5–60 minute criterion apply?",options:["The entire headache","Each individual non-motor aura symptom","The interval between attacks","The prodrome"],answer:1,why:"نحسب مدّة كل عرض على حدة. أي عجز جديد يحتاج تقييم عاجل."},
 {question:"A patient with migraine develops a new headache that peaked in 30 seconds. What takes priority?",options:["Start a routine headache diary","Reassure because migraine is known","Review next month","Immediate emergency assessment for a secondary cause"],answer:3,why:"الذروة خلال ثواني علامة خطر. تاريخ الشقيقة ما يلغي احتمال سبب طارئ."},
 {question:"What connects trigeminal activation to migraine pain?",options:["Pain always requires a visible lesion","Peptides released by trigeminal afferents contribute to pain signalling","Only the optic nerve is involved","Vessel dilation alone explains all symptoms"],answer:1,why:"الإشارات العصبية والببتيدات تساهم بنقل الألم. توسّع الأوعية وحده ما يشرح كل الأعراض."},
 {question:"Why might propranolol be discussed even though sumatriptan helps during attacks?",options:["To prevent future attacks when appropriate","To stop an aura immediately","To confirm the diagnosis","To treat a suspected stroke"],answer:0,why:"الهدف وقائي. اختيار الدواء والموانع يحددها التقييم الطبي."},
 {question:"For four months a patient has had 16 headache days monthly, 6 of which qualify as migraine days. Which requirement for chronic migraine is missing?",options:["One year of symptoms","More than 20 days of any pain","At least 8 qualifying migraine days per month","An aura every time"],answer:2,why:"عدد أيام الصداع والفترة متحققين. أيام الشقيقة المحددة أقل من ثمانية بالشهر."},
 {question:"Which finding favors cluster headache over trigeminal neuralgia?",options:["Facial shocks lasting one second","Pain triggered by washing the cheek","Brief attacks triggered by chewing","Repeated 60-minute orbital attacks with ipsilateral tearing and restlessness"],answer:3,why:"مدّة النوبة والألم حول العين والدمع بنفس الجهة والتململ يوجّهون للصداع العنقودي."}
]
export function challenge(b:Book,i:number,hard:boolean):Challenge{
 const s=b.steps[i];if(!hard)return s
 if(b.id==='migraine')return bank[i]
 // Keep the authored options and rationale together, even on a repeat visit.
 if(b.tutor?.engine==="puter")return s
 if(s.evidence){
   const i=s.evidence.focus
   const peer=b.steps.find(x=>x.term!==s.term&&x.layout===s.layout&&x.points[i]&&
     !s.points.some(p=>p.toLowerCase()===x.points[i].toLowerCase()))
   if(!peer||s.points[i].endsWith("…")||peer.points[i].endsWith("…"))return s
   const options=[s.points[i],peer.points[i]]
   const answer=(s.term.length+i)%2
   if(answer)options.reverse()
   return {question:"بالرجوع إلى «"+s.term+"» بصفحة "+s.page+"، شنو العبارة المرتبطة بيه؟",options,answer,
     why:"«"+s.points[i]+"» وردت بصفحة "+s.page+"، سطر "+s.evidence.lines[i]+". الخيار الآخر يخص «"+peer.term+"» بصفحة "+peer.page+".",
     evidence:{...s.evidence,kind:"recall"}}
 }
 const terms=[...new Set(b.steps.map(a=>a.term).filter(t=>t.toLowerCase()!==s.term.toLowerCase()))].slice(0,3)
 if(!terms.length)return {...s,options:[...s.options].reverse(),answer:s.options.length-1-s.answer}
 const n=(i+1)%(terms.length+1);terms.splice(n,0,s.term)
 return {question:"أي عنوان بالدرس يجمع هاي النقاط؟\n"+s.points.join(" • "),options:terms,answer:n,why:s.simple}
}
export const gaps=[1,1,3,7,14,30]
export function scheduleCard(s:Study,i:number,ok:boolean,day=dayAt()):Partial<Study>{
 const prev=s.cardPlan?.[i]
 const level=!ok?0:prev&&prev.due>day&&prev.level>0?prev.level:Math.min(5,(prev?.level||0)+1)
 return {cards:{...s.cards,[i]:ok?1:-1},days:addDay(s,day),cardPlan:{...s.cardPlan,[i]:{level,last:day,due:day+gaps[level]}}}
}
export function dueCards(b:Book,s:Study,d=dayAt()){
 return b.steps.flatMap((_,i)=>s.cards?.[i]&&(s.cardPlan?.[i]?.due??0)<=d?[i]:[]).sort((a,b)=>(s.cards?.[a]||0)-(s.cards?.[b]||0))
}
export function recommend(s:Study,i:number){
 const r=s.reviews?.[i]
 if(s.cards?.[i]===-1||r&&(!r.ok||r.confidence<2))return "guide"
 return r?.ok&&r.confidence===2?"deep":"standard"
}
