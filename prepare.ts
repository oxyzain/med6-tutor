import {lessonSchema,fresh,type Step} from "./lesson"
import type {Item} from "./shelf"
import {glossary} from "./speech"
const trim=(s:string,n:number)=>s.length<=n?s:s.slice(0,n-1).trimEnd()+"…"
const stop=/^(which|with|from|when|then|there|these|those|using|that|most|more|some|they|this|such|their|than|also|common|into|been|without|usually|only|very|have|many|would|should|among|while|other|slide|lecture|page|under|case|does|develop|patient|patients|before|after|between|include|includes|following|first|being|because|بالنسبة|بعد|جانب|المريض|المرضى|التي|الذي|بين|يكون|هذا|تكون|الذين|عادة|عندما|يمكن|كذلك|هذه|هناك|على|عند|بسبب|صفحة|محاضرة|أكثر|غالباً|إلى|ومن|منها|مثل|حيث)$/i
export const words=(s:string)=>[...new Set((s.match(/\b[A-Z]{2,7}\b|[\p{L}][\p{L}\p{M}-]{3,38}/gu)||[]).filter(t=>!stop.test(t)))]
const chunks=(s:string)=>s.replace(/\u00ad/g,"").replace(/[\0-\x09\x0b-\x1f\u202a-\u202e\u2066-\u2069]/g," ").replace(/([a-z])-\n([a-z])/g,"$1$2").replace(/([a-z,])\s*\n\s*([a-z])/g,"$1 $2").replace(/[ \t]+/g," ").split(/\n+|(?:^|\s)[•▪●►]+\s*|(?<=[.?!؟])\s+(?=[\p{L}0-9])/u).map(l=>l.trim().replace(/^[-•◦*]\s*/,"")).filter(l=>l.length>1&&!/^\d+$/.test(l))
const facts=(s:string)=>chunks(s).filter(x=>x.length>7)
const heading=(s:string)=>s.length<70&&!/[.؟!،]$/.test(s)&&s.split(/\s+/g).length<=10
const general=/causes?|symptoms?|risk factors?|examination|diagnosis|clinical features|complications?|treatment|تعريف|أعراض|الأعراض|عوامل|التشخيص|السبب|مضاعفات|علاج|الفحص/i
function intent(s:string){
 if(/(?:\bnot\b|\bavoid\b|\bnever\b|\bexcept\b|\bcontraindicated\b|لا يجوز|ممنوع|عدا)/i.test(s))return ["دير بالك عالنفي أو الاستثناء. إذا شلته، شلون يتغيّر المعنى؟","حدّد الاستثناء"]
 if(/versus|\bvs\.?\b|unlike|whereas|الفرق|مقارن|بينما/i.test(s))return ["قارن الطرفين. شنو العلامة اللي تفرّق واحد عن الثاني؟","فرّق بين الحالتين"]
 if(/\d\s*(hours?|mins?|minutes?|days?|weeks?|years?|months?|ساع|يوم|دق|شهر|ثان)/i.test(s))return ["ركّز عالمدّة ووحدتها. هذا الرقم يخص شنو بالتحديد؟","ثبّت المدّة"]
 if(/\bdue to\b|causes?|leads? to|results? in|because|secondary to|يسبب|يؤدي|بسبب/i.test(s))return ["رتّبها كسبب ونتيجة. شنو يجي أوّل وشنو يترتّب عليه؟","اربط السبب بالنتيجة"]
 if(/manifestations?|present(s|ation)?\b|symptoms?|signs|clinical|مظاهر|أعراض|علامات/i.test(s))return ["تخيّل المريض يشرحلك شكواه. شنو العلامة اللي راح تنتبه إلها؟","ميّز العلامات"]
 if(/treat|therapy|management|علاج|تدبير/i.test(s))return ["ركّز على هدف كل خيار بالمحاضرة. ليش انذكر بهالموضع؟","افهم هدف التدبير"]
 if(/\bis (a|an|the)\b|defined as|refers to|definition|تعريف|عبارة عن/i.test(s))return ["احفظ المعنى بكلامك. شنو الصفة اللي لازم تبقى حتى يظل التعريف صحيح؟","افهم التعريف"]
 return ["بعد ما تقراها، غطّي النص. شلون تشرح هالفكرة بجملة وحدة؟","لخّص الفكرة"]
}
function overview(text:string,term:string){
 const duration=text.match(/(?:\d+(?:\.\d+)?(?:\s*(?:-|–|to|إلى)\s*\d+)?)\s*(?:seconds?|hours?|minutes?|days?|months?|weeks?|years?|ساعات|دقائق|أيام|أشهر|سنوات)\b/i)
 if(duration)return "هنا عدنا مدّة مذكورة بالنص «"+duration[0]+"». حدّد شنو اللي يستمر هالمدّة وراجع إذا مذكور حد أدنى أو أعلى."
 const concepts=[[/symptoms?/i,"الأعراض اللي يحس بيها المريض"],[/clinical (signs|features)/i,"المظاهر السريرية"],[/risk factors?/i,"عوامل الخطورة"],[/investigations?|tests?/i,"الفحوصات"],[/complications?/i,"المضاعفات"],[/treatment|management/i,"التدبير"],[/differential diagnosis/i,"التشخيصات المحتملة"],[/prevention/i,"الوقاية"],[/contraindications?/i,"موانع الاستعمال"],[/mechanism|pathophysiology/i,"شلون تصير الحالة"],[/prognosis/i,"المسار المتوقّع للحالة"]] as const
 const matched=concepts.filter(([r])=>r.test(text)).map(([,title])=>title)
 if(matched.length)return "بهالفقرة ركّز على "+matched.slice(0,3).join(" و")+" ضمن «"+term+"». خذ كل نقطة وحدها واربطها بالعنوان."
 const paired=words(text).filter(x=>!term.toLowerCase().includes(x.toLowerCase())).sort((a,b)=>b.length-a.length)
 return paired.length>1?"اربط عنوان «"+term+"» بكلمتين من الفقرة، «"+paired[0]+"» و«"+paired[1]+"». حدّد شنو دور كل وحدة من السطور الجاية.":""
}
export function explain(s:Step){
 const src=s.passage||s.explain
 const list=facts(src).filter(x=>x!==s.term),[ask,aim]=intent(src)
 const phrase=list[0]||src
 const link=phrase.match(/^(.{2,72}?)\s+(?:leads? to|causes?|results? in|يؤدي إلى|يسبب)\s+(.{2,170})$/i)
 const definition=phrase.match(/^(.{2,66}?)\s+(?:is defined as|refers to|is an?|تعني|هو|هي)\s+(.{3,196})$/i)
 const reverse=phrase.match(/^(.{2,82}?)\s+(?:is due to|results? from|is caused by|بسبب|ينتج عن)\s+(.{2,180})$/i)
 const pair=phrase.match(/^(.{2,89}?)\s+(?:versus|vs\.?|whereas|بينما|مقابل)\s+(.{2,170})$/i)
 const a=link||definition||reverse||pair
 const lead=link?"إذا سألوك عن النتيجة، ابدأ من «"+link[1]+"» وتتبّع شنو يصير بعدها.":reverse?"اقرأ الترتيب بالعكس. المحاضرة ذكرت النتيجة وبعدين السبب.":definition?"إذا انطوك الوصف بالسؤال، المفروض ترجع منه للمصطلح «"+definition[1]+"».":pair?"خلي ببالك طرفين، واستخرج شنو يختلف بيناتهم من باقي النص.":overview(src,s.term)

 const labels=pair?["الطرف الأوّل","الطرف الثاني"]:reverse?["النتيجة","السبب المذكور"]:link?["السبب المذكور","النتيجة"]:["المصطلح","معناه بالنص"]
 const abbr=[...new Set(src.match(/\b[A-Z]{2,7}\b/g)||[])].filter(t=>glossary[t]).slice(0,6)
 return {ask,aim,lead,list:list.length?list:[src],labels,parts:a?[a[1],a[2]]:[],abbr}
}
const usable=(s:string)=>s.replace(/[^\p{L}]/gu,"").length>=10
function blank(sentence:string,term:string){
 const i=sentence.indexOf(term)
 return (i>152?"…":"")+sentence.slice(Math.max(0,i-152),i)+" _____ "+trim(sentence.slice(i+term.length),215)
}
export function prepare(inputs:string[],name:string):Item{
 if(inputs.length>250||inputs.join("").length>650000)throw Error("قسّم الملف. الحد ٢٥٠ صفحة و٦٥٠ ألف حرف.")
 const units:{page:string,body:string,term:string,points:string[]}[]=[],skipped:number[]=[]
 const pool=new Map<string,string>()
 for(const [i,source] of inputs.entries()){
 const lines=chunks(source)
 if(!usable(lines.join(" "))){skipped.push(i+1);continue}
 const title=lines.length>1&&heading(lines[0])?lines.shift()!:""
 const split:string[][]=[]
 for(const l of lines){
 let line=l
 while(line){
 const cut=line.length<=610?line.length:Math.max(360,line.lastIndexOf(" ",610))
 const v=line.slice(0,cut);line=line.slice(cut).trim()
 const last=split.at(-1)
 if(!last||last.join(" ").length+v.length>620||last.length>=5||general.test(v)&&heading(v)&&last.length>1)split.push([v])
 else last.push(v)
 }
 }
 if(!split.length&&title)split.push([title])
 for(const part of split){
 const sub=part.length>1&&heading(part[0])?part[0]:title
 const content=part.join("\n")
 const body=(title&&part[0]!==title?title+"\n":"")+content
 const names=words(body)
 for(const w of names)if(pool.size<280)pool.set(w.toLowerCase(),w)
 const term=trim(sub||body.match(/^([^\n.:]{3,52})\s+(?:is |means |refers|causes |هو |هي )/i)?.[1]||names[0]||lines[0]||"مراجعة",85)
 const pieces=part.filter(x=>x!==term).flatMap(x=>x.length>=90?x.split(/[,،؛;]\s+/):[x])
 const pts=[...new Set([...pieces,...names.filter(w=>w!==term).sort((a,b)=>b.length-a.length),term].map(v=>trim(v,94)).filter(v=>v.length>1))].slice(0,3)
 while(pts.length<3)pts.push(pts.length===1?"ارجع للنص":"صفحة "+(i+1))
 units.push({page:String(i+1),body,term,points:pts})
 }
 }
 if(!units.length)throw Error("ما طلع نص واضح. جرّب صورة أوضح أو الصق عدّة جمل من المحاضرة.")
 if(units.length>1800)throw Error("عدد المقاطع كبير. اقسم المحاضرة وارفع نصفها.")
 const choices=[...pool.values()],asked=new Set<string>()
 const parts=units.map(({body,page,term,points},i):Step=>{
 const [focus,aim]=intent(body)
 const excerpt=facts(body).filter(v=>v!==term)
 const a=excerpt[0]||body,b=excerpt[1]||""
 const ranked=(excerpt.length?excerpt:[body]).flatMap(t=>words(t).map(w=>({t,w,rank:(glossary[w]?9:0)+(asked.has(w)?-16:0)+(w===term?4:0)+Math.min(w.length,15)}))).sort((x,y)=>y.rank-x.rank)
 const key=ranked[0]||{t:a,w:words(body)[0]||a.split(/\s+/g)[0].slice(0,60)}
 const {t,w}=key;asked.add(w)
 const opts=choices.filter(d=>d.toLowerCase()!==w.toLowerCase()&&!t.toLowerCase().includes(d.toLowerCase())).sort((x,y)=>Math.abs(x.length-w.length)-Math.abs(y.length-w.length)).slice(0,3)
 let question="كمّل النص حسب المحاضرة.\n"+blank(t,w),correct=w
 if(!opts.length){
 const alt=[...new Set(t.match(/[\p{L}][\p{L}\p{M}-]{1,38}/gu)||[])].filter((v,i,arr)=>v.toLowerCase()!==w.toLowerCase()&&arr.findIndex(k=>k.toLowerCase()===v.toLowerCase())===i)
 if(alt.length)opts.push(...alt.slice(-3))
 else {question="شنو المصطلح الوارد بهالجزء من المحاضرة؟";correct=trim(w,110);opts.push("ما انذكر أي مصطلح")}
 }
 const answer=(i+w.length)%(opts.length+1);opts.splice(answer,0,correct)
 const layout=/مقارن|\bvs\b|versus|unlike|whereas/i.test(body)?"compare":/step|stage|then|caus|يؤدي|ثم|→/i.test(body)?"sequence":"map"
 return {title:trim(term+(units[i-1]?.term===term?" · "+aim:""),108),term,page,passage:body,layout,points,
 explain:"ركّز على "+term+".\n"+trim(a,390)+(b?"\nاربطها بالنقطة الثانية.\n"+trim(b,275):"")+"\n"+focus,
 simple:"ثبّت هالجملة من صفحة "+page+".\n"+trim(t,365)+"\nشنو الكلمة المفتاحية بيها؟",question,options:opts,answer,why:trim(t,510)+"\n"+focus}
 })
 const lesson=lessonSchema.parse({auto:true,excerpt:true,title:trim(name.replace(/\.(pdf|txt|md|docx|pptx|jpe?g|png|webp)$/i,"").trim()||parts[0].term,104),subject:"محاضراتي",steps:parts})
 return {book:{...lesson,id:crypto.randomUUID()},study:{...fresh},time:Date.now(),skipped}
}
