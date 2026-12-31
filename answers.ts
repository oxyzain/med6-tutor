import {lineExplanation,reference} from "./teach"
import {clean,related,queryTokens} from "./tutor"
import {doctor} from "./doctor"
import {glossary} from "./speech"
import {builtIn,type Book} from "./lesson"
type Hit={idx:number,copy:string,voice:string,kind:string}
const times=/شكد|كم |مدت|مده|شوكت|تطول|ساع|دقيق|يوم|زمن|وقت|how long|duration|how many|when/
const follow=/^(و?ليش|و?شنو يعني|و?شلون|يعني|وضح اكثر|شنو السبب|وضحلي|عيدها|و?شكد|قصدي|و?بعدين|how|why|what about|وشنو)(\s|$)/
const stop=/^(شكد|شنو|يعني|شلون|اريد|اكو|عندي|ايش|هل|اللي|اشرح|علي|ليش|شنهي|ممكن|وضح|مو|احجي|موجود|اكثر|بس|هاي|هذا|الفقره|مثال|الدرس|دكتور|what|the|how|are|was|where|when|why|about|and|which|tell|please|explain|does|should|that|from|like|give|can|with)$/
function terms(q:string){
 return clean(q).split(/[^a-z0-9ء-يگچ]+/).map(t=>t.replace(/^و?ال(?=.{3,})/,"")).filter(w=>w.length>2&&!stop.test(w))
}
const split=(s:string)=>s.split(/(?<=[.?!؟])\s+|\n+/).map(t=>t.trim()).filter(t=>t.length>7)
export function evidence(book:Book,at:number,input:string):Hit|null{
 const q=clean(input),words=terms(q)
 const contextual=(follow.test(q)&&words.length===0)||/^(و?شكد|كم|how long|when)( مدتها| تستمر| يطول| تطول| مدته| تبقى| تدوم| طولها| وقت| المده| هي| is it| does it last)?$/.test(q)
 const isHead=book.id===builtIn
 let index=related(book,at,q)
 if(isHead){
 if(/مقارنه|فرق/.test(q)&&/هاله|aura|مقدمه|prodrom/.test(q))index=2
 if(/معايير|تشخيص/.test(q)&&/مزمن|chronic/.test(q))index=6
 if(/كم نوبه|شكد نوبه|كم ساع|شكد (تطول|تستمر) النوبه|criteria|attacks/.test(q)&&!/(هال|aura|مزمن|chronic|عنقود)/.test(q))index=1
 if(/الضوء|الضو |الصوت|phonophobia|photophobia/.test(q))index=1
 if(/بروبران|سوماتري|sumatriptan|وقاي|دواء|ادويه|علاج/.test(q))index=5
 if(/عنقودي|cluster|neuralgia/.test(q))index=7
 if(/cgrp|ببتيد/.test(q))index=4
 }
 const expanded=Object.keys(glossary).find(k=>new RegExp("\\b"+k+"\\b","i").test(q))
 if(expanded&&(/اختصار|معن|يعني|افتح|شنو|stands? for|meaning|expand|what is/.test(q)||q.toUpperCase()===expanded)){
 const name=glossary[expanded]
 let found=book.steps.findIndex(x=>{
 const src=[x.term,x.explain,x.simple,x.passage,...x.points].join(" ")
 return clean(src).includes(name)||new RegExp("\\b"+expanded+"\\b","i").test(src)
 })
 if(isHead&&expanded==="CGRP")found=4
 if(found>=0){
 const part=book.steps[found]
 const relevant=(part.evidence?(part.passage||part.explain).split("\n"):split(part.passage||part.explain)).find(line=>line.toLowerCase().includes(name)||line.includes(expanded))||part.simple
 return {idx:found,copy:expanded+" = "+name+".\n"+relevant+(part.evidence?"\n"+reference(part.page!,part.evidence.lines):""),kind:"المصطلح من الدرس",voice:""}
 }
 }
 if(index<0&&contextual)index=at
 if(index<0)return null
 const step=book.steps[index],rec=doctor(book,index)
 if(!step)return null
 if(rec){
 const example=/مثال|حاله|تصير|فرض|example|case|ليش|why|واذا|كافي|تكفي/.test(q)
 const useAlt=example||(isHead&&index===1&&/بس|فقط/.test(q))
 const track=doctor(book,index,useAlt)!
 return {idx:index,copy:track.text,voice:track.url,kind:useAlt?"مثال من الدرس":"شرح مرتبط بسؤالك"}
 }
 if(step.evidence&&step.passage){
   const lines=step.passage.split("\n"),query=queryTokens(q)
   const saved=book.tutor?.engine==="puter"?step.explain.split("\n"):undefined
   const hits=lines.map((line,i)=>{
     const tokens=terms(saved?.length===lines.length?line+" "+saved[i]:line)
     let score=query.reduce((sum,w)=>sum+Number(tokens.includes(w))*4,0)
     if(times.test(q)&&/[\d٠-٩۰-۹]/.test(line))score+=6
     if(/cause|reason|سبب|ليش/.test(q)&&/بسبب|يؤدي|يسبب|due to|leads? to|causes?|because/i.test(line))score+=6
     return {line,i,score}
   }).sort((a,b)=>b.score-a.score)
   const hit=hits[0],ref=step.evidence.lines
   if(saved){
    // A question should retrieve the reviewed Gemma wording with its evidence.
    // An imported record can lack one-to-one lines. In that case show the whole section.
    const exact=hit?.score&&saved.length===lines.length&&ref.length===lines.length&&saved[hit.i]?.trim()
    const copy=exact?[saved[hit.i],hit.line,reference(step.page!,[ref[hit.i]])]:
      [step.explain,step.passage,reference(step.page!,ref)]
    return {idx:index,copy:copy.join("\n"),kind:"من شرح الدرس المحفوظ",voice:""}
   }
   const copy=hit?.score?lineExplanation(hit.line,0)+"\n"+reference(step.page!,[ref[hit.i]]):
      step.explain+"\n"+reference(step.page!,ref)
   return {idx:index,copy,kind:"من نص المحاضرة",voice:""}
 }
 const sentences=[...new Set([...split(step.passage||step.explain),...split(step.simple)])]
 const scored=sentences.map((s,i)=>{
 const text=clean(s),tokens=terms(text)
 let score=words.reduce((a,w)=>a+(tokens.includes(w)?5:w.length>=4&&text.includes(w)?2:0),0)
 if(times.test(q)&&/\d|[٠-٩]|مده|يوم|ساع|دقيق|hour|minute|duration|week|month/.test(text))score+=4
 if(/الاعراض|symptom|present|manifest/.test(q)&&/عرض|اعراض|symptom|present|manifest/.test(text))score+=3
 if(/cause|reason|سبب|ليش/.test(q)&&/بسبب|لان|due to|cause|because/.test(text))score+=3
 return {i,s,score}
 }).sort((x,y)=>y.score-x.score||x.i-y.i)
 if(!scored[0]?.score&&!contextual&&!words.some(w=>clean(step.title+step.term).includes(w)))return null
 return {idx:index,copy:scored[0]?.score?scored[0].s:step.simple,kind:"من نص المحاضرة",voice:""}
}
export function personal(input:string){
 return /جرعتي|اخذ شكد|نتيجتي|نتايجي|عندي صداع|عندي وجع|شخصني|تحاليل[يى]|علاجي شنو|شنو اخذ|وصفلي|my (dose|test|scan|lab|symptoms)|should i take|diagnose me/.test(clean(input))
}
