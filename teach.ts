import {clip,type Concept} from "./concepts"
import type {Step} from "./lesson"

// Meanings of phrases, shared by the lesson and retrieval. Never infer a diagnosis from them.
export const terms:Record<string,string>={
 "shortness of breath":"ضيق النفس",dyspnea:"ضيق النفس",dyspnoea:"ضيق النفس",
 "chest pain":"ألم الصدر",palpitations:"خفقان القلب",syncope:"فقدان الوعي المؤقّت",
 "abdominal pain":"ألم البطن",nausea:"الغثيان",vomiting:"التقيؤ",fatigue:"التعب",
 cough:"السعال",fever:"الحمّى",weakness:"الضعف",numbness:"الخدر",dizziness:"الدوخة",
 "one-sided":"بجهة وحدة",unilateral:"بجهة وحدة",bilateral:"بالجهتين",throbbing:"نابض",
 "gradual spread":"ينتشر بالتدريج","fully reversible":"يرجع للوضع الطبيعي بالكامل",
 "worse with activity":"يزيد ويا الحركة",acute:"حاد",chronic:"مزمن",prevention:"الوقاية",
 "risk factors":"عوامل الخطورة",contraindications:"موانع الاستعمال",treatment:"العلاج",
 "clinical features":"المظاهر السريرية", "red flags":"علامات الخطر", "pain":"ألم",
 complications:"المضاعفات",duration:"المدّة",diagnosis:"التشخيص",symptoms:"الأعراض",
 signs:"العلامات",oedema:"الوذمة",edema:"الوذمة",asymptomatic:"بدون أعراض",aura:"الهالة",
 hypoxia:"نقص الأوكسجين بالأنسجة",tachycardia:"تسارع نبض القلب",bradycardia:"بطء نبض القلب",
}
export const negative=/(?:\b(?:no|not|without|never|absent|avoid|except|contraindicated|negative for|exclude[ds]?)\b|(?:^|\s)(?:لا|ماكو|مو|ممنوع|عدا|بدون|باستثناء|ليس|لم|غير)\s)/i
const duration=/[0-9٠-٩۰-۹]\s*(?:hours?|minutes?|days?|weeks?|months?|years?|seconds?|hrs?|mins?|ساع|دقيق|يوم|أيام|ايام|أسبوع|أسابيع|شهر|أشهر|سنوات|ثوان)/i
const symptom=/\b(?:patient|presents?|history|symptoms?|complains?|reports?|signs?|clinical features|findings?|examination|pain|fever|cough|weakness|nausea|dyspnea|vomiting|attacks?|syncope|acute onset|palpitations|deficit)\b|مريض|يعاني|يشكو|أعراض|علامات|ألم|غثيان|صداع|حمى|الفحص/i
const split=(s:string,re:RegExp)=>s.match(re)?.slice(1) as [string,string]|undefined
export function interpret(text:string){
 const t=text.replace(/[.。]$/,"")
 if(negative.test(t))return {type:"negative",a:t,b:""}
 // Preserve uncertainty instead of presenting a possible association as a necessary consequence.
 if(/\b(?:can|could|may|might|possibly|associated with|suggests?|sometimes)\b|(?:^|\s)(?:قد|ممكن|يحتمل|يرتبط)(?:\s|$)/i.test(t))return {type:"possible",a:t,b:""}
 const cause=split(t,/^(.{1,110}?)\s+(?:leads? to|causes?|results? in|يؤدي إلى|تؤدي الى|يؤدي الى|تؤدي إلى|يسبب|تسبب)\s+(.+)$/i)
 const reverse=split(t,/^(.{1,110}?)\s+(?:is caused by|is due to|results? from|because of|ينتج عن|بسبب)\s+(.+)$/i)
 if(cause||reverse)return {type:"cause",a:cause?.[0]||reverse![1],b:cause?.[1]||reverse![0]}
 const definition=split(t,/^(.{2,85}?)\s+(?:is defined as|refers to|is an?|is the|means|تعني|يعني|هو|هي|عبارة عن)\s+(.+)$/i)
 if(definition&&!/^(?:the )?(?:patient|case|study|example|المريض)\b/i.test(t))return {type:"definition",a:definition[0],b:definition[1]}
 const pair=split(t,/^(.{1,100}?)\s+(?:versus|vs\.?|whereas|بينما|مقابل|•|→)\s+(.+)$/i)
 if(pair)return {type:"pair",a:pair[0],b:pair[1]}
 return {type:duration.test(t)?"duration":/[≤≥<>%٪]|\b(?:mg|mL|mmHg|mmol|at least|more than|less than)\b/i.test(t)?"limit":
    symptom.test(t)?"finding":"fact",a:t,b:""}
}
function gloss(s:string){
 if(/[\u0600-\u06ff]/.test(s))return ""
 const key=s.toLowerCase().replace(/[.!]$/,"")
 if(Object.hasOwn(terms,key))return terms[key]
 const parts=key.split(/[, ]+/)
 if(parts.length>1&&parts.every(w=>Object.hasOwn(terms,w)))return parts.reverse().map(w=>terms[w]).join(" ")
 const words=Object.keys(terms).filter(w=>new RegExp("\\b"+w+"\\b","i").test(key))
 const k=words.sort((a,b)=>b.length-a.length)[0]
 return k?k+" يعني "+terms[k]:""
}
export function lineExplanation(raw:string,index:number){
 const {type,a,b}=interpret(raw)
 const lead=index===0?"":"وهنا "
 switch(type){
   case "possible":return "المحاضرة تقول «"+a+"». هنا نحچي عن احتمال أو ارتباط، فدير بالك تحوّله لشي أكيد."
   case "cause":return "إذا سألوك شنو صار أول، نبدأ بـ«"+a+"». النتيجة اللي تربطها المحاضرة بيه هي «"+b+"»."
   case "definition":return "من تسمع «"+a+"»، المقصود بهالمحاضرة «"+b+"»."
   case "pair":if(duration.test(b))return "المدّة اللي تخصّ «"+a+"» هي «"+b+"»."
     if(/•/.test(raw))return "لمن يسألوك عن «"+a+"»، اربطها بـ«"+b+"»."
     return "خلّي «"+a+"» يمّ «"+b+"» مثل ما إجت بالمحاضرة."
   case "duration":return lead+"انتبه للوقت، «"+a+"». من تجاوب، گول الرقم والوحدة سوه."
   case "limit":return lead+"الدقّة بالرقم مهمة، «"+a+"». "+(/≥/.test(a)?"علامة ≥ تشمل الحد نفسه.":/≤/.test(a)?"علامة ≤ تشمل الحد نفسه.":/[<>]/.test(a)?"علامة المقارنة هنا ما تشمل الحد نفسه.":"اربط القيمة بالشي اللي نقيسه.")
   case "negative":{
     const absent=a.match(/^(?:no|without) (.+)$/i)?.[1]||a.match(/^(.+?) (?:is|was) absent$/i)?.[1]
     if(absent&&Object.hasOwn(terms,absent.toLowerCase()))return "«"+a+"» يعني ماكو "+terms[absent.toLowerCase()]+". إذا شفت المصطلح وحده بالسؤال، انتبه للنفي."
     return (/\b(?:avoid|except|contraindicated|exclude)\b|ممنوع|عدا|باستثناء/.test(a.toLowerCase())?"دير بالك عالاستثناء أو القيد":"دير بالك عالنفي")+" بـ«"+a+"». إذا تحذفه يتغيّر المعنى."}
 }
 const complaint=a.match(/^(?:the |a )?patient (?:reports|presents with|complains of|describes) (.+)$/i)
 if(complaint){
   const phrase=complaint[1],meaning=terms[phrase.toLowerCase()]
   return Object.hasOwn(terms,phrase.toLowerCase())?"المريض يشتكي من "+meaning+"، بالإنكليزي نسمّيها «"+phrase+"».":"شنو اللي جاب المريض؟ حسب القصة، الشكوى هي «"+phrase+"»."
 }
 const observation=a.match(/^(.{2,48}?) (?:shows?|reveals?|demonstrates?) (.+)$/i)
 if(observation)return "بـ«"+observation[1]+"»، شنو لقوا؟ النتيجة كانت «"+observation[2]+"»."
 const meaning=gloss(a)
 if(meaning)return "«"+a+"»"+(meaning.includes(" يعني ")?"، و":" يعني ")+meaning+"."
 if(/[\u0600-\u06ff]/.test(a))return (index?"وياها تذكّر، ":"الفكرة هنا، ")+a+"."
 return (type==="finding"?"بالقصة السريرية ركّز على «":index?"واربطها بـ«":"الفكرة الأساسية «")+a+"»."
}
export function teaching(unit:Concept){
 const {term,rows}=unit
 const lead=rows.some(r=>/\bpatient\b|المريض/i.test(r.text))?"خلّ نمشي ويا الحالة ":unit.layout==="compare"?"خلّ نفرّق بين النقاط بـ":unit.layout==="sequence"?"خلّ نمشي بالتسلسل بـ":"خلّ نفهم "
 const part=rows.map((r,i)=>lineExplanation(r.text,i))
 const explain=lead+"«"+term+"».\n"+part.join("\n")
 const first=interpret(rows[0].text)
 const pairs=rows.map(r=>interpret(r.text)).filter(r=>r.type==="pair")
 const short=pairs.length>1?"خلّ نمتحن الفرق. «"+pairs[0].a+"» ويّا «"+pairs[0].b+"»، و«"+pairs[1].a+"» ويّا «"+pairs[1].b+"». هسّه غطّي الطرف الثاني وجرّب تسترجعه.":
   first.type==="cause"?"شنو يجي أول؟ «"+first.a+"». وشنو يصير وراه؟ «"+first.b+"».":
   first.type==="definition"?"إذا گالولك «"+first.b+"»، تذكّر المصطلح «"+first.a+"».":
   first.type==="negative"?"جرّب تقرا «"+first.a+"» وتحافظ على القيد. شنو راح يختلف لو شلته؟":
   rows.length>1?"خلّ نربطها بسؤال. من تسمع «"+rows[0].text+"»، شنو بعد مذكور ويّاه عن «"+term+"»؟ «"+rows[1].text+"».":
   "إذا سألوك عن «"+term+"»، جاوب بهالفكرة. "+part[0]
 // Extremely long rows remain verbatim in passage. Never synthesize a clipped qualifier.
 return {explain:explain.length<=950?explain:"خلّ نراجع «"+term+"».\n"+rows.map(r=>r.text).join("\n"),
   simple:short.length<=500?short:"ارجع للتفاصيل بالنص الأصلي حتى تبقى الشروط كاملة. الموضوع هو «"+term+"»."}
}
type Assessment=Pick<Step,"question"|"options"|"answer"|"why"|"evidence">
const key=(s:string)=>s.toLowerCase().replace(/\s+/g," ").trim().replace(/[.!]$/,"")
export function reference(page:string,lines:number[]){
 return "ص "+page+"، "+(lines.length>1?"الأسطر ":"سطر ")+[...new Set(lines)].join("، ")
}
export function assess(units:Concept[],i:number):Assessment{
 const {term,page,rows}=units[i],lines=rows.map(r=>r.line)
 const ref=reference(page,lines)
 const nearby=units.slice(Math.max(0,i-24),i+25)
 const unique=(opts:string[])=>new Set(opts.map(key)).size===opts.length
 function choice(kind:"clinical"|"relation"|"recall",focus:number,question:string,right:string,others:string[],why:string):Assessment{
   const options=others.slice(0,3)
   const answer=(i+right.length)%(options.length+1)
   options.splice(answer,0,right)
   return {evidence:{lines,focus,kind},question,options,answer,why:clip(why,565)+"\n"+ref}
 }
 const facts=rows.map(r=>interpret(r.text))
 const pairs=facts.filter(f=>f.type==="pair")
 if(pairs.length===rows.length&&pairs.length>1&&pairs.every(p=>p.a.length<100&&p.b.length<200)&&unique(pairs.map(p=>p.b))&&unique(pairs.map(p=>p.a))){
   const focus=i%pairs.length,correct=pairs[focus]
   return choice("relation",focus,"حسب «"+term+"»، شنو اللي يرتبط بـ«"+correct.a+"»؟",correct.b,
     pairs.filter(p=>p!==correct).map(p=>p.b),"خلّ نقارن. "+pairs.map(p=>"«"+p.a+"» ويّا «"+p.b+"»").join("، ")+".")
 }
 // Ask which observation belongs with the vignette, using only other documented cases as alternatives.
 const presentation=(s:string)=>symptom.test(s)&&!/(?:\b(?:pathway|signaling|features|group|attacks?|criteria)\b|•)/i.test(s)
 if(rows.length>=2&&rows[0].text.length<=210&&presentation(rows[0].text)&&rows[1].text.length<=210){
   const alternatives=nearby.filter(u=>key(u.term)!==key(term)&&u.rows.length>=2&&
      presentation(u.rows[0].text)&&u.rows[1].text.length<=210&&interpret(u.rows[1].text).type===facts[1].type&&
      !rows.some(r=>key(r.text)===key(u.rows[1].text)||key(r.text)===key(u.rows[0].text)))
   const opts=[...new Set(alternatives.map(u=>u.rows[1].text))].slice(0,3)
   if(opts.length&&unique([...opts,rows[1].text])){
     return choice("clinical",1,"«"+term+"»\n"+rows[0].text+"\nWhich additional finding is documented with this presentation?",
       rows[1].text,opts,"بالجزء «"+term+"»، المحاضرة تربط «"+rows[0].text+"» ويّا «"+rows[1].text+"». الخيار «"+clip(opts[0],80)+"» مذكور بسياق «"+alternatives[0].term+"» بصفحة "+alternatives[0].page+".")
   }
 }
 const relation=facts.findIndex(f=>f.type==="cause"||f.type==="definition")
 if(relation>=0&&rows[relation].text.length<350){
   const {type,a,b}=facts[relation]
   if((type==="cause"||key(term)!==key(a))&&unique([a,b])&&a.length<=225&&b.length<=225)
     return choice("relation",relation,type==="cause"?"Which factor initiates the change described under «"+term+"»?":"Which term does the lecture define as «"+b+"»?",a,[b],lineExplanation(rows[relation].text,relation))
 }
 for(const type of ["negative","duration","limit"]){
   const matches=rows.flatMap((r,k)=>(type==="negative"?negative.test(r.text):type==="duration"?duration.test(r.text):/[≤≥<>%٪]|\b(?:mg|mL|mmHg|mmol)\b/i.test(r.text))?[k]:[])
   if(matches.length!==1||rows.length<2||!rows.every(r=>r.text.length<=220)||!unique(rows.map(r=>r.text)))continue
   const k=matches[0]
   const target=type==="negative"?"بيها نفي أو استثناء":type==="duration"?"تحدّد المدّة":"تحدّد قيمة أو حدّ للقياس"
   return choice("relation",k,"بموضوع «"+term+"»، أي عبارة "+target+"؟",rows[k].text,rows.filter((_,j)=>j!==k).map(r=>r.text),
    lineExplanation(rows[k].text,k))
 }
 const clue=rows.map(r=>r.text).join(" • ")
 const choices=[...new Set(nearby.filter(u=>key(u.term)!==key(term)&&
    !u.rows.some(r=>rows.some(v=>key(r.text)===key(v.text)))&&!key(clue).includes(key(u.term))).map(u=>u.term))].slice(0,3)
 if(choices.length&&clue.length<350&&!key(clue).includes(key(term))&&unique([term,...choices])){
    const clinical=rows.length>=2&&presentation(rows[0].text)
    return choice(clinical?"clinical":"recall",0,clue+"\n"+(clinical?"Which presentation in the lecture matches these findings?":"هاي المعلومات وردت تحت أي عنوان بالمحاضرة؟"),
      term,choices,"المحاضرة جمعت «"+clue+"» تحت عنوان «"+term+"». "+clip(lineExplanation(rows[0].text,0),98))
 }
 // With no distinct, supported alternatives use self-recall, never invent a false clinical statement.
 return {question:"غطّي الشرح. شلون تشرح «"+term+"» من ذاكرتك؟",options:["تذكّرتها","أحتاج أراجعها"],answer:0,
   why:clip(rows.map(r=>r.text).join("\n"),560)+"\n"+ref,evidence:{lines,focus:0,kind:"self"}}
}
