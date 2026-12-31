import {terms as meanings,negative} from "./teach"
import {builtIn,type Book} from "./lesson"
export const clean=(s:string)=>s.toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/[\u064b-\u065fـ]/g,"").replace(/[?!؟،.]/g," ").trim()
const hints:[RegExp,number][]=[
 [/خطر|مفاج|طارئ|flags|thunderclap|نزف/,3],[/بدون هال|بلا هال|without aura|معايير|تشخيص/,1],[/هال|اورا|aura|بصري|ومض/,2],
 [/مزمن|chronic|مضاعفات/,6],[/علاج|وقاي|دواء|تريبتان|treat|prevent|triptan|propranolol/,5],
 [/عنقود|تفريق|توتري|العصب الخامس|cluster|neuralgia/,7],[/اشارات|ينتقل|cgrp|pathway|ببتيد/,4],[/migraine|headache|صداع|شقيقه|نصفي/,0]]
const filler=/^(شنو|اريد|اشرح|اكو|اللي|ليش|what|explain|the|ممكن|يعني|هذا|هاي|شلون|تگدر|السؤال|بالدرس|شكد|مده|كيف|سبب|الفرق|بين|متى|how|long|about|does|are|why|when|that|where|which|and|with|has|for|was|can|انذكر|وين|معني|مدتها|تستمر)$/
const tokenize=(s:string)=>clean(s).split(/[^\p{L}\p{N}]+/u).map(w=>w.replace(/^و?ال(?=.{3,})/,"")).filter(w=>w.length>1&&!filler.test(w))
export function queryTokens(q:string){
 const words=tokenize(q)
 const phrase=" "+words.join(" ")+" "
 for(const [en,ar] of Object.entries(meanings)){
   const a=tokenize(ar),b=tokenize(en)
   if(a.length&&phrase.includes(" "+a.join(" ")+" "))words.push(...b)
   if(b.length&&phrase.includes(" "+b.join(" ")+" "))words.push(...a)
 }
 return [...new Set(words)]
}
export function related(book:Book,at:number,q:string){
 if(book.id===builtIn){const found=hints.find(([r])=>r.test(q));if(found)return found[1]}
 const words=queryTokens(q),phrase=tokenize(q).join(" ")
 if(!words.length)return -1
 const match=book.steps.map((s,i)=>{
   const title=tokenize(s.term),body=new Set(tokenize(book.tutor?.engine==="puter"?[s.passage,s.explain].join(" "):s.passage||s.explain))
   const exact=title.join(" ")===phrase?30:0
   const score=words.reduce((n,w)=>n+(title.includes(w)?6:body.has(w)?3:0),0)
   const polarity=negative.test(q)!==negative.test(s.term)?4:0
   return {i,n:score?score+exact-polarity:0}
 }).sort((a,b)=>b.n-a.n||Number(b.i===at)-Number(a.i===at))[0]
 return match?.n>0?match.i:-1
}

export function command(t:string){
 const q=clean(t).replace(/گ/g,"ك")
 if(/^(بطئ|ابطا|على كيفك|شويه شويه|ببطء|slow)/.test(q))return "slow"
 if(/ما\s*فهم|مفتهم|مفهم|ما\s*افتهم|بسط|ابسط|مثال|ما\s*استوعب|مو واضح|simpl|examp/.test(q))return "simple"
 if(/ارسم|رسمه|خريط|مخطط|^draw|^map/.test(q))return "draw"
 if(/^(وكف|وقف|توقف|لحظه|اسكت|انتظر|stop|pause)(\s|$)/.test(q))return "stop"
 if(/اختبرني|امتحني|اسالني|quiz|test me/.test(q))return "quiz"
 if(/التالي|اللي بعد|next/.test(q))return "next"
 if(/السابق|اللي قبل|previous/.test(q))return "prev"
 if(/^(عيد|كرر|ارجع|اعد|عيد الشرح|من البدايه|restart|repeat)/.test(q))return "repeat"
 if(/^(كمل|واصل|استمر|resume|continue)/.test(q))return "resume"
 return "ask"
}
export function hear(say:(s:string)=>void,interrupt:()=>void,fail:(e:string)=>void,done:()=>void,continuous=true,partial?:(s:string)=>void,lang="ar-IQ"){
 interface Mic{start:()=>void;abort:()=>void;continuous:boolean;interimResults:boolean;lang:string;onend:()=>void;onerror:(e:{error:string})=>void;onresult:(e:{resultIndex:number,results:Array<{0:{transcript:string},isFinal:boolean}>})=>void}
 const w=window as Window&{SpeechRecognition?:new()=>Mic,webkitSpeechRecognition?:new()=>Mic}
 const C=w.SpeechRecognition||w.webkitSpeechRecognition
 if(!C){fail("ماكو إملاء مباشر هنا. استخدم المايك بالكيبورد أو اكتب سؤالك.");return null}
 let stopped=false
 const r=new C()
 function close(){stopped=true;try{r.abort()}catch{}}
 r.lang=lang;r.interimResults=true;r.continuous=continuous
 r.onend=()=>{if(!stopped)done()}
 r.onerror=e=>{if(!stopped){
 const messages:Record<string,string>={"not-allowed":"اسمح بالميكروفون من إعدادات الموقع في سفاري.","no-speech":"ما سمعت صوت. افتح المايك وقرّب منّه.","audio-capture":"ماكو مايك متاح. جرّب فحص المايك.","language-not-supported":"هاللهجة غير مدعومة بالإملاء. جرّب تسجيل السؤال أدناه.","network":"إملاء المتصفّح يحتاج اتصال. جرّب فحص المايك والتسجيل المحلّي."}
 fail(messages[e.error]||"جرّب تسجيل سؤالك من فحص المايك أو إملاء الكيبورد.");done()}}
 r.onresult=e=>{
 if(stopped)return
 let final=""
 for(let i=e.resultIndex;i<e.results.length;i++){
 const item=e.results[i],phrase=item[0].transcript
 if(item.isFinal)final+=" "+phrase
 else {partial?.(phrase);if(command(phrase)!=="ask")interrupt()}
 }
 if(final.trim())say(final.trim().slice(0,700))
 }
 try{r.start();return close}catch{fail("تعذّر فتح المايك. جرّب إملاء الكيبورد.");return null}
}
