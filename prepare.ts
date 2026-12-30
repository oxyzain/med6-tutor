import {concepts,clip} from "./concepts"
import {lessonSchema,fresh,type Step} from "./lesson"
import type {Item} from "./shelf"
import {glossary} from "./speech"
const stop=/^(which|with|from|when|then|there|these|those|using|that|most|more|some|they|this|such|their|than|also|common|into|been|without|usually|only|very|have|many|would|should|among|while|other|slide|lecture|page|under|case|does|develop|patient|patients|before|after|between|include|includes|following|first|being|because|بالنسبة|بعد|جانب|المريض|المرضى|التي|الذي|بين|يكون|هذا|تكون|الذين|عادة|عندما|يمكن|كذلك|هذه|هناك|على|عند|بسبب|صفحة|محاضرة|أكثر|غالباً|إلى|ومن|منها|مثل|حيث)$/i
export const words=(s:string)=>[...new Set((s.match(/\b[A-Z]{2,7}\b|[\p{L}][\p{L}\p{M}-]{3,38}/gu)||[]).filter(t=>!stop.test(t)))]
const chunks=(s:string)=>s.replace(/\u00ad/g,"").replace(/[\0-\x09\x0b-\x1f\u202a-\u202e\u2066-\u2069]/g," ").replace(/([a-z])-\n([a-z])/g,"$1$2").replace(/([a-z,])\s*\n\s*([a-z])/g,"$1 $2").replace(/[ \t]+/g," ").split(/\n+|(?:^|\s)[•▪●►]+\s*|(?<=[.?!؟])\s+(?=[\p{L}0-9])/u).map(l=>l.trim().replace(/^[-•◦*]\s*/,"")).filter(l=>l.length>1&&!/^\d+$/.test(l))
const facts=(s:string)=>chunks(s).filter(x=>x.length>7)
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
 const list=s.evidence?src.split("\n"):facts(src).filter(x=>x!==s.term),[ask,aim]=intent(src)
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
export function prepare(inputs:string[],name:string):Item{
 const title=clip(name.replace(/\.(pdf|txt|md|docx|pptx|jpe?g|png|webp)$/i,"").trim(),104)
 const {units,skipped}=concepts(inputs,title)
 const steps=units.map(({term,page,rows,layout},i):Step=>{
   const passage=rows.map(r=>r.text).join("\n")
   const points=rows.map(r=>clip(r.text,160))
   const question="شنو اللي تذكره المحاضرة عن «"+term+"»؟"
   const options=[clip(rows[0].text,230),"ما مذكور بهالجزء"]
   const answer=i%2
   if(answer)options.reverse()
   return {title:term,term,page,passage,layout,points,enhanced:true,
     evidence:{lines:rows.map(r=>r.line),focus:0,kind:"recall"},
     explain:"خلّ نراجع «"+term+"».\n"+passage,simple:clip(rows[0].text,490),
     question,options,answer,why:clip(rows[0].text,600)+"\nصفحة "+page}
 })
 const lesson=lessonSchema.parse({auto:true,title:title||steps[0].term,subject:"محاضراتي",steps})
 return {book:{...lesson,id:crypto.randomUUID()},study:{...fresh},time:Date.now(),skipped}
}
