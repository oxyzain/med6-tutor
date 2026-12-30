import {cleanLecture, type Line} from "./lecture"
import type {Step} from "./lesson"
export const clip=(s:string,n:number)=>s.length<=n?s:s.slice(0,n-1).trimEnd()+"…"
export type Concept={term:string,page:string,rows:Line[],layout:NonNullable<Step["layout"]>}
const heading=/^(?:definition|overview|diagnos(?:is|tic criteria)|differential diagnosis|therapy|management|treatment|complications?|symptoms?|signs(?: and symptoms)?|clinical (?:features|presentation)|causes?|risk factors?|investigations?|mechanism|pathophysiology|prevention|prognosis|history|examination|(?:ال)?(?:تعريف|أعراض|اسباب|أسباب|فحص|تشخيص|علاج|وقاية|مضاعفات|علامات|فحوصات))[:：]?$/i
const verb=/\b(?:not|no|never|is|are|was|were|causes?|caused|includes?|presents?|occurs?|means|results?|leads?|may|can|lasts?|has|have|reports?|shows?|requires?|refers)\b|(?:^|\s)(?:هو|هي|يحدث|يسبب|تسبب|يعني|تعني|تحدث|يؤدي|بسبب|ليس|ماكو|لا)\s/i
const label=(row:Line)=>!row.bullet&&row.text.length<=78&&row.text.split(/\s+/).length<=10&&
 !/[.?!؟،؛]$|[<>≥≤=→•%٪\p{Nd}]|\b(?:absent|avoid|contraindicated)\b|^(?:بدون|ممنوع)\s/iu.test(row.text)&&!verb.test(row.text)&&!/^[-+\p{Nd}]/u.test(row.text)
const cleanTitle=(s:string)=>s.replace(/[:：]$/,"").trim()
function subject(text:string,name:string){
 const found=text.match(/^(.{2,76}?)\s*(?:[:：]|\s+(?:is|are|was|were|refers to|means|causes?|leads? to|results? in|has|هو|هي|يعني|تعني|يسبب|يؤدي إلى)\s+)/i)
 return cleanTitle(found?.[1]||name||text.split(/\s+/).slice(0,6).join(" ")).replace(/[.?!؟]$/,"")||"مراجعة"
}
function splitRow(row:Line){
 // Keep decimals, inline lists (label • value), abbreviations, inequalities and units together.
 const sentences=row.text.split(/(?<!\b(?:Dr|Mr|vs|e\.g|i\.e)\.)(?<=[.?!؟])\s+(?=[A-Zء-ي])/u)
 const out:Line[]=[]
 for(let text of sentences){
   while(text.length>650){
     const cut=text.lastIndexOf(" ",650)
     const end=cut>=250?cut:650
     out.push({...row,text:text.slice(0,end)})
     text=text.slice(end).trim()
   }
   if(text)out.push({...row,text})
 }
 return out
}
export function concepts(inputs:string[],name:string){
 const units:Concept[]=[],skipped:number[]=[]
 let pending=""
 const pages=cleanLecture(inputs)
 for(const [index,{page,lines,goals}] of pages.entries()){
   if(!lines.length){if(!goals.length&&!inputs[index].trim())skipped.push(page);continue}
   const first=lines[0],isTitle=label(first)||heading.test(first.text)
   const cover=index===0&&pages.length>1&&/(?:^|\n)\s*(?:Dr\.?\s|prof\.?\s|university of\b|college of\b|lecture\s*\d|prepared by\b|د\.\s|جامعة\s|كلية\s)/im.test(inputs[index])
   if(lines.length===1&&isTitle&&(cover||heading.test(first.text)||first.text.endsWith(":"))){
     pending=cleanTitle(first.text);continue
   }
   // A lone, short finding at the start of a list is evidence, not an implicit heading.
   const finding=/^(?:cough|fever|weakness|fatigue|nausea|vomiting|syncope|palpitations|chest pain|dyspnea|سعال|حمى|غثيان|خفقان)$/i
   const start=lines.length>1&&isTitle&&!finding.test(first.text)?1:0
   const base=start?cleanTitle(first.text):pending||subject(first.text,name)
   let term=heading.test(base)&&pending?pending+" · "+base:base
   pending=""
   let rows:Line[]=[]
   function flush(){
     if(!rows.length)return
     const body=rows.map(r=>r.text).join("\n")
     if(!/\p{L}/u.test(body+term)){rows=[];return}
     const layout=/\bvs\.?\b|versus|unlike|whereas|compare|مقارن|مقابل|بينما/i.test(term+" "+body)?"compare":
       /→|يؤدي|يسبب|\b(?:then|stage|steps?|causes?|leads? to|results? in)\b/i.test(body)?"sequence":"map"
     units.push({term:clip(term||name||"مراجعة",96),page:String(page),rows,layout})
     if(units.length>1800)throw Error("عدد المقاطع كبير. اقسم المحاضرة وارفع نصفها.")
     rows=[]
   }
   for(let i=start;i<lines.length;i++){
     const row=lines[i]
     if(heading.test(row.text)||(!row.bullet&&label(row)&&row.text.endsWith(":")&&i<lines.length-1)){
       flush()
       const sub=cleanTitle(row.text)
       term=base===sub||heading.test(base)?sub:base+" · "+sub
       continue
     }
     for(const part of splitRow(row)){
       if(!part.text||rows.some(r=>r.text.toLowerCase()===part.text.toLowerCase()))continue
       if(rows.length===3||rows.reduce((n,r)=>n+r.text.length,0)+part.text.length>710)flush()
       rows.push(part)
     }
   }
   flush()
 }
 if(!units.length)throw Error("ما لگيت محتوى تعليمي كافي. جرّب صفحات بيها شرح أو أمثلة ويا العناوين.")
 return {units,skipped}
}
