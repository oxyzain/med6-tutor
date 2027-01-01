/** Separate navigation and course metadata from evidence before choosing a term or question. */
export type Line = {text:string, line:number, bullet:boolean}
export type Page = {page:number, lines:Line[], goals:string[]}
export const digits=(s:string)=>s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<"۰"?1632:1776)))
// Keep typed page labels with their page until extraction assigns the reference.
export const splitLectureText=(s:string)=>s.replace(/\r\n?/g,"\n").split(/\f|(?=^[ \t]*\[(?:صفحة|page|slide|شريحة)\s+[0-9٠-٩۰-۹]{1,6}\])/gimu)
const pageLabel=/^[ \t]*\[(?:صفحة|page|slide|شريحة)\s+([0-9٠-٩۰-۹]{1,6})\][ \t]*\n?/iu
const normal=(s:string)=>digits(s).toLowerCase().replace(/[أإآ]/g,"ا").replace(/[\u064b-\u065fـ]/g,"").trim()
const bullet=/^(?:[–-]\s+|(?:[•▪●◦►*]|\(?\p{Nd}{1,3}[.)])(?:\s+|(?=\p{L})))/u
const goals=/^(?:ilos?|slos?|learning intentions?)\s*[:：.]?$|^(?:(?:learning|lecture|educational|session|course|intended learning|teaching|specific)\s+)?(?:objectives?(?!\s+(?:findings?|evidence|signs?|assessment|measurements?|tests?|data)\b)|outcomes?|aims?|goals?|agenda|outline)\b|^(?:اهداف|الاهداف|مخرجات التعلم|محاور المحاضرة|خطة المحاضرة)(?:\s|$|[:：])/i
const directive=/^(?:(?:students?|learners?|you|we)\s+(?:will|should|can|must)\s+(?:be able to\s+)?|(?:by|at) the end of (?:the|this|today.s) (?:lecture|lesson|session|class|presentation|course)|on completion|to (?:identify|describe|define|explain|discuss|list|understand)|(?:بنهاية|في نهاية|بعد نهاية) (?:هذه )?المحاضرة|ان (?:يكون|يتمكن|يتعرف|يشرح|يعدد|يحدد|يفهم))/i
const goalVerb=/^(?:define|outline|describe|explain|discuss|list|understand|recognize|recognise|identify|differentiate|compare|learn|know|classify|summarize|summarise|recall|enumerate|اذكر|تعريف|شرح|معرفة|ذكر|تحديد|فهم|عدد|تمييز|مقارنة|التعرف|يشرح|يحدد|يعدد)(?:\s|$)/i
const bibliography=/^(?:references|bibliography|further reading|recommended reading|المراجع|المصادر)\s*[:.]?$/i
const admin=/^(?:thank(?:s| you)(?: for (?:your )?attention)?|questions\??|شكرا(?: لكم)?|اسئلة|end of (?:the )?lecture|(?:prepared|presented|delivered) by\b.*|(?:د\.|دكتور|محاضرة الدكتور)\s+.{2,65}|(?:dr\.?|prof\.)\s+.{2,65}|(?:university of |college of |جامعة |كلية ).+)[.!\s]*$/i
const section=/^(?:definition|diagnosis|management|treatment|clinical (?:features|presentation)|pathophysiology|causes?|prevention|symptoms|signs|risk factors|investigations|complications|التعريف|الاعراض|العلاج|التشخيص|الاسباب|الوقاية)\s*[:：]?$/i
const statement=/\b(?:is|are|was|were|means|has|have|can|may|causes?|leads?|presents?|includes?|occurs?|lasts?|shows?|requires?|refers|no|never|not|without|absent|avoid|reports?|contraindicated)\b|(?:^|\s)(?:هو|هي|بسبب|يؤدي|تسبب|ماكو|لا|بدون|ممنوع|يسبب|تحدث|يعاني|تشمل|يتميز|تعني)\s/i
const number=/^(?:[<>≤≥±+-]\s*)?\d+(?:[.٫,]\d+)?(?:\s*[-–—]\s*\d+(?:[.٫,]\d+)?)?$/
const unit=/^(?:%|٪|°[CF]|(?:mg|kg|mcg|µg|g|ng|ml|l|mmhg|mmol|mol|cm|mm|bpm|meq|iu|units?|hours?|hrs?|days?|weeks?|years?|minutes?|mins?|seconds?|months?|attacks?|times?)\b|ساعة|ساعات|دقيق|يوم|ايام|اسابيع|اسبوع|شهر|اشهر|سنة|سنوات|ملغ|نوبات)/i
function counter(s:string) {
  if(/^(?:[-–—(【\[]\s*)?(?:page|slide|صفحة|الصفحة|سلايد|شريحة|الشريحة)?\s*[#.:]?\s*\d{1,4}(?:\s*(?:of|من)\s*\d+)?\s*[.)\]】\-–—:]*$/i.test(s))return true
  if(/^(?:slide|page|صفحة|شريحة|سلايد)\s*[#.:]?\s*\d+\s*\/\s*\d+$/i.test(s))return true
  const ratio=s.match(/^(\d{1,3})\s*\/\s*(\d{1,3})$/)
  // Measurements below a labelled value are joined before checking for a page fraction.
  return !!ratio && +ratio[1]<+ratio[2]
}
function lines(raw:string):Line[] {
  const out:Line[]=[]
  raw.replace(/\r\n?/g,"\n").replace(/[\u00ad\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,"")
    .split("\n").forEach((s,i)=>{
      const clean=s.replace(/[\u0000-\u001f\s]+/g," ").trim().replace(/^#{1,6}\s+/,"")
      if(clean)out.push({line:i+1,text:clean.replace(bullet,"").trim(),bullet:bullet.test(clean)})
    })
  return out.filter(l=>l.text)
}
export function cleanLecture(inputs:string[]):Page[] {
  if(inputs.length>250||inputs.join("").length>650000)throw Error("قسّم الملف. الحد ٢٥٠ صفحة و٦٥٠ ألف حرف.")
  const numbers:number[]=[]
  const raw=inputs.map((input,i)=>{
    const marker=input.match(pageLabel)
    numbers.push(marker?Number(digits(marker[1])):(numbers[i-1]??0)+1)
    return lines(marker?input.slice(marker[0].length):input)
  }),margins=new Map<string,number>()
  const edgeKey=(s:string)=>normal(s).replace(/\s*(?:[|·–-]\s*)?(?:page|slide|صفحة|سلايد)\s*\d+$/i,"")
  for(const page of raw){
    if(page.length<3)continue
    for(const edge of new Set([page[0].text,page.at(-1)!.text])) {
      const k=edgeKey(edge)
      margins.set(k,(margins.get(k)||0)+1)
    }
  }
  return raw.map((list,index)=>{
    const page:Page={page:numbers[index],lines:[],goals:[]}
    let agenda=false,refs=false
    for(let i=0;i<list.length;i++){
      const row={...list[i]},next=list[i+1]
      let s=normal(row.text)
      if((number.test(s)||/\d$/.test(s)&&!counter(s))&&next&&unit.test(normal(next.text))&&!next.bullet){
        row.text+=" "+next.text;i++;s=normal(row.text)
      }
      const previous=page.lines.at(-1)
      const measurement=previous&&/(?:=|\b(?:score|ratio|pressure|bp|scale|grade|rate|temperature|pH|gcs)\b|ضغط|درجة|نسبة)\s*:?\s*$/i.test(previous.text)
      if(measurement&&!row.bullet&&/^(?:\d+(?:[.,]\d+)?|\d+\/\d+)$/.test(s)){
        previous.text+=" "+row.text
        continue
      }
      if(counter(s)||/^(?:lecture|lesson|week|chapter|topic|section|unit|محاضرة|المحاضرة|موضوع|الموضوع|الفصل|الوحدة)\s*(?:no\.?|number|رقم)?\s*[\-:#.]?\s*\d{1,4}(?:\.\d{1,3})*[.:]?$/i.test(s)||admin.test(s)||/^https?:\/\/\S+$/.test(s))continue
      if(bibliography.test(s)){refs=true;continue}
      if(refs&&!section.test(s)&&(!statement.test(s)||/https?:|doi[:.]|et al\./i.test(s)))continue
      refs=false
      if(/^(?:remember|memorize|memorise|recall) the (?:order|sequence) of (?:these |the )?(?:observations|findings|slides|points|topics)[.!]?$/i.test(s)){page.goals.push(row.text);continue}
      if(goals.test(s)||directive.test(s)||/^بنهايه المحاضره/.test(s)){agenda=true;page.goals.push(row.text);continue}
      if(agenda){
        if(!section.test(s)&&goalVerb.test(s)&&(!statement.test(s)||/^(?:define|describe|explain|discuss|list|identify|اذكر|اشرح)\s/i.test(s))){
          page.goals.push(row.text);continue
        }
        agenda=false
      }
      if((i===0||i===list.length-1)&&list.length>=3&&!row.bullet&&s.length<96&&
        /(?:\b(?:university|faculty|department|copyright|lecture|week|course|semester|college)\b|جامعة|حقوق|كلية|قسم |©)/i.test(s)&&
        (margins.get(edgeKey(s))||0)>=Math.max(2,inputs.length*.6))continue
      if(!/[\p{L}\p{Nd}]/u.test(s))continue
      const last=page.lines.at(-1)
      if(last&&!row.bullet&&/[a-z]-$/.test(last.text)&&/^[a-z]/.test(row.text)){
        last.text=last.text.slice(0,-1)+row.text;continue
      }
      if(last?.text!==row.text)page.lines.push(row)
    }
    return page
  })
}
