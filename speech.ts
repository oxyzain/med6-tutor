import type {Step} from "./lesson"
import {digits} from "./lecture"
export type Part={lang:"ar"|"en",text:string,cue?:number,point?:number}
export const glossary:Record<string,string>={
 UMN:"upper motor neuron", LMN:"lower motor neuron", UMNS:"upper motor neurons",LMNS:"lower motor neurons",
 CGRP:"calcitonin gene related peptide",CNS:"central nervous system",PNS:"peripheral nervous system",
 CSF:"cerebrospinal fluid", ICP:"intracranial pressure", CT:"computed tomography", MRI:"magnetic resonance imaging",
 EEG:"electroencephalogram",ECG:"electrocardiogram", EMG:"electromyography",TIA:"transient ischemic attack",
 GCS:"Glasgow coma scale",DVT:"deep vein thrombosis", CKD:"chronic kidney disease",AKI:"acute kidney injury",
 GFR:"glomerular filtration rate",COPD:"chronic obstructive pulmonary disease",NSAID:"nonsteroidal anti inflammatory drug",
 NSAIDS:"nonsteroidal anti inflammatory drugs",CST:"corticospinal tract",ICHD:"International Classification of Headache Disorders"
}
export function nextRate(s:number){return s===1?.8:s<1?1.25:s===1.25?1.5:1}
export const allowedKey="med6-speech-v4-terms"
export const voiceKey="med6-speech-voice"
const access=(k:string)=>{try{return localStorage.getItem(k)}catch{return null}}
let session=false
export const accepted=()=>session||access(allowedKey)==="yes"
export const currentVoice=()=>access(voiceKey)==="M3"?"M3":"M1"
export function permit(on:boolean){
 session=on
 try{if(on)localStorage.setItem(allowedKey,"yes");else localStorage.removeItem(allowedKey)}catch{}
}
export function segments(input:string):Part[]{
 const s=digits(input).replace(/\b([A-Z]{2,7})\s*=\s*([a-z ]+)\./gi,(match,k,name)=>glossary[k.toUpperCase()]===name.trim().toLowerCase()?k.split("").join(" ")+". "+name+".":match).replace(/https?:\/\/\S+/gi," ").replace(/٫/g,".").replace(/٪/g,"%").replace(/>=/g,"≥").replace(/<=/g,"≤")
 .replace(/([0-9])\s*[–—-]\s*(?=[0-9])/g,(_,n,offset,all)=>n+(/[ا-ي]/.test(all.slice(offset+_.length).replace(/^[0-9.\s]+/,"").slice(0,1))?" إلى ":" to "))
 .replace(/(^|[\s(«<>=≤≥])[-−](?=\s*\d)/g,"$1 minus ").replace(/°C\b/g," degrees Celsius ")
 .replace(/(?<=\d)(?=mg\b|ml\b|mmHg\b|mmol\b)/gi," ")
 .replace(/≥/g," at least ").replace(/≤/g," at most ").replace(/>(?=\s*[0-9])/g," greater than ").replace(/<(?=\s*[0-9])/g," less than ")
 .replace(/\b[A-Z]{2,7}s?\b/g,x=>glossary[x.toUpperCase()]||x)
 .replace(/\bmg\s*\/\s*d[lL]\b/g,"milligrams per deciliter").replace(/\bmmol\s*\/\s*[lL]\b/g,"millimoles per liter")
 .replace(/\bmg\b/g,"milligrams").replace(/\bmmHg\b/g,"millimeters of mercury")
 .replace(/\bml\b/gi,"milliliters").replace(/\bhr[s]?\b/g,"hours")
 .replace(/صُداع|صداع/g,"صُداع").replace(/رَ?كّز/g,"رَكِّز").replace(/منعكسات/g,"مُنعَكِسات").replace(/التشخيص/g,"التَّشخيص")
 .replace(/\b([0-9]+)%/g,"$1 percent").replace(/[\n•●;؛|]+/g,". ").replace(/[*#\[\]<>~]/g," ").replace(/\s+/g," ").trim()
 const parts:Part[]=[]
 function add(lang:Part["lang"],str:string){
 const text=str.trim().replace(/^[.،,\s:()–-]+/,"").replace(/[.]+$/,".")
 if(!/[a-zA-Z0-9ء-يچگپ]/.test(text))return
 const prev=parts.at(-1)
 if(prev&&prev.lang===lang&&prev.text.length+text.length<(parts.length===1?72:113))prev.text+=" "+text
 else parts.push({lang,text})
 }
 let lang:Part["lang"]|undefined,buffer=""
 const tokens=s.match(/[A-Za-z]+(?:['-][A-Za-z]+)*|[\u0600-\u06ff]+|[0-9]+(?:[.,][0-9]+)*|[^a-zA-Z0-9\u0600-\u06ff]+/g)||[]
 for(const [i,token] of tokens.entries()){
 const next=/^\d/.test(token)?(tokens[i+1]?.trim()?tokens[i+1]:tokens[i+2]):""
 const kind=/[a-z]/i.test(token)?"en":/[ء-يچگپ]/.test(token)?"ar":next&&/^[a-z]/i.test(next)?"en":next&&/^[ء-ي]/.test(next)?"ar":null
 if(lang&&((kind&&lang!==kind)||buffer.length+token.length>116)){
 add(lang,buffer);buffer=""
 }
 if(kind)lang=kind
 buffer+=token
 if(lang&&/[.?!؟]\s*$/.test(token)){add(lang,buffer);buffer="";lang=undefined}
 }
 if(buffer)add(lang||"en",buffer)
 return parts
}
export function narration(input:string){
 const parts:Part[]=[]
 const cue=(cue:number,text:string)=>parts.push({cue,text,lang:"ar"})
 const text=(s:string)=>parts.push(...segments(s))
 if(/^ركّز على /.test(input)&&/(هسّه|بعد ما تقراها،) غطّي النص/.test(input)){
 const [lead,rest]=input.replace(/^ركّز على /,"").split(/(?:هسّه|بعد ما تقراها،) غطّي النص/)
 const [first,next]=lead.split("اربطها بالنقطة الثانية.")
 cue(1,"دكتور، ركّز ويّاي.")
 text(first)
 if(next){cue(2,"لا تعبرها بسرعة. اربطها بالنقطة الثانية.");text(next)}
 if(rest!==undefined)cue(3,"هسّه غطّي النص. شنو فهمت؟ أريدك تشرحلي الفكرة من ذاكرتك.")
 }else if(input.startsWith("ثبّت هالجملة من صفحة ")){
 cue(4,"خلّ نبسّطها. ثبّت هاي الجملة.")
 text(input.split("\n").slice(1,-1).join(" ")||input)
 cue(5,"سؤال امتحاني. شنو الكلمة المفتاحية بيها؟")
 }else if(input.startsWith("اسمع الجواب من نص المحاضرة.\n")){
 cue(6,"اسمع الجواب من نص المحاضرة.")
 text(input.slice(input.indexOf("\n")+1))
 }else text(input)
 return parts
}
// No rendered audio or redundant narration in saved books. Rebuild a plan after hydration.
const plans=new WeakMap<Step,{full:Part[],simple:Part[]}>()
export function voiceParts(step:Step,simple=false):Part[]{
 if(!step.evidence)return narration(simple?step.simple:step.explain)
 const stored=plans.get(step)
 if(stored)return simple?stored.simple:stored.full
 const phrase=(text:string,point:number)=>segments(text).map(p=>({...p,point}))
 const cue=(cue:number,text:string,point=-1):Part=>({cue,lang:"ar",text,point})
 const [title,...lines]=step.explain.split("\n")
 const full:Part[]=[cue(1,"دكتور، ركّز ويّاي."),...phrase(title,-1)]
 lines.forEach((text,i)=>{
   if(i===1)full.push(cue(2,"لا تعبرها بسرعة. اربطها بالنقطة الثانية.",i))
   full.push(...phrase(text,Math.min(i,step.points.length-1)))
 })
 full.push(cue(3,"هسّه غطّي النص. شنو فهمت؟ أريدك تشرحلي الفكرة من ذاكرتك."))
 const short=[cue(4,"خلّ نبسّطها. ثبّت هاي الجملة."),...phrase(step.simple,step.points.length===1?0:-1),
   cue(5,"سؤال امتحاني. شنو الكلمة المفتاحية بيها؟")]
 plans.set(step,{full,simple:short})
 return simple?short:full
}
export type ReadPlan={parts?:Part[],next?:Part[]}
export type ReadEvents={message:(s:string)=>void,begin:(p:Part,i:number,total:number)=>void,done:()=>void,fail:(s:string)=>void}
let running=false
let worker:Worker|undefined,ctx:AudioContext|undefined,active:AudioBufferSourceNode|undefined,seq=0
let pulse:ReturnType<typeof setTimeout>|undefined,release:ReturnType<typeof setTimeout>|undefined
const memory=new Map<string,Float32Array>()
const MAX=11000000
let size=0
export function unlock(){
 try{
 if(!ctx||ctx.state==="closed")ctx=new AudioContext()
 void ctx.resume().catch(()=>{})
 }catch{}
}
function reset(){worker?.terminate();worker=undefined;running=false}
function lazyRelease(){clearTimeout(release);release=setTimeout(reset,150000)}
export function stopRead(){
 seq++;clearTimeout(pulse);if(worker&&!running)reset();else worker?.postMessage({cancel:true,id:seq})
 if(active){active.onended=null;try{active.stop()}catch{}active.disconnect();active=undefined}
 if(worker)lazyRelease()
}
export async function forgetReader(){
 stopRead();reset();memory.clear();size=0;permit(false)
 await globalThis.caches?.delete("med6-speech-v4")
}
export function readText(input:string,events:ReadEvents,style=currentVoice(),speed=1,from=0,plan:ReadPlan={}){
 stopRead();clearTimeout(release)
 const id=seq,parts=plan.parts||narration(input)
 const cacheKey=(p:Part)=>p.cue?"cue"+p.cue:style+p.lang+p.text
 const keys=parts.map(cacheKey)
 if(!accepted()){events.fail("فعّل صوت المحاضرات من إعدادات الصوت أولاً.");return}
 if(!parts.length||parts.length>160){events.fail("اختَر نص أقصر وواضح للقراءة.");return}
 unlock()
 const audio=ctx
 if(!audio){events.fail("ما اشتغل مشغّل الصوت بهذا المتصفّح.");return}
 let pos=from>=0&&from<parts.length?from:0,playing=false
 const chunks=keys.map(k=>memory.get(k)),missing=parts.map((_,i)=>i).filter(i=>i>=pos&&!chunks[i])
 function fail(s:string){if(seq===id){stopRead();events.fail(s)}}
 function timeout(ms=120000){clearTimeout(pulse);pulse=setTimeout(()=>{if(seq===id){reset();fail("التحميل أو القراءة أخذت وقت طويل. تأكد من الاتصال وحاول مرة ثانية.")}},ms)}
 function play(){
 if(seq!==id||playing)return
 if(pos===parts.length){clearTimeout(pulse);lazyRelease();events.done();return}
 const data=chunks[pos]
 if(!data||(parts[pos].cue&&pos+1<parts.length&&!chunks[pos+1])){events.message(pos?"أحضّر الجملة الجاية…":"أحضّر صوت المحاضرة…");timeout(220000);return}
 if(audio!.state==="suspended"||String(audio!.state)==="interrupted")return fail("المتصفّح أوقف الصوت. اضغط التشغيل مرة ثانية.")
 try{
 const buffer=audio!.createBuffer(1,data.length,44100)
 buffer.getChannelData(0).set(data)
 const node=audio!.createBufferSource()
 node.buffer=buffer;node.playbackRate.value=speed
 node.connect(audio!.destination);active=node;playing=true;timeout()
 node.onended=()=>{if(seq!==id)return;node.disconnect();active=undefined;playing=false;pos++;play()}
 node.start();events.begin(parts[pos],pos,parts.length)
 }catch{fail("تعذّر تشغيل الصوت. جرّب جملة أقصر.")}
 }
 // Same worker and request id. Foreground results arrive first. A skip cancels the tail.
 const ahead=(plan.next||[]).slice(0,5).filter(p=>!keys.includes(cacheKey(p))&&!memory.has(cacheKey(p)))
 let remaining=missing.length
 if(!missing.length&&(!ahead.length||!running)){void audio.resume().then(play).catch(()=>fail("اضغط التشغيل لفتح الصوت."));return}
 try{
 worker??=new Worker("./reader.mjs",{type:"module"})
 worker.onerror=()=>{reset();if(remaining)fail("تعذّر تشغيل محرّك الصوت. افتح الموقع بمتصفّح محدّث وأعد المحاولة.")}
 worker.onmessage=({data:m})=>{
 if(id!==seq)return
 if(m.ready)running=true
 if(m.percent!=null||m.ready){
 timeout(220000)
 if(!playing)events.message(m.ready?"أحضّر أوّل جملة…":"أحمّل محرّك الصوت · "+m.percent+"٪")
 return
 }
 if(m.id!==id)return
 if(m.fail){
 reset();if(remaining)fail("ما اكتملت القراءة. تأكّد من الإنترنت والذاكرة، وجرّب مرّة ثانية. النص موجود أدناه.");return
 }
 const isPreview=m.index>=missing.length
 const i=missing[m.index],key=isPreview?cacheKey(ahead[m.index-missing.length]):keys[i]
 if(!isPreview){chunks[i]=m.samples;remaining--}
 if(!memory.has(key)){memory.set(key,m.samples);size+=m.samples.length}
 while(size>MAX&&memory.size){const first=memory.keys().next().value!;size-=memory.get(first)!.length;memory.delete(first)}
 if(!isPreview&&!playing&&chunks[pos])play()
 }
 worker.postMessage({id,parts:[...missing.map(i=>parts[i]),...ahead],style})
 void audio.resume().then(play).catch(()=>fail("اضغط مرّة ثانية للسماح بالصوت."))
 timeout(220000)
 }catch{reset();fail("تعذّر فتح محرّك الصوت. جرّب من سفاري.")}
}
