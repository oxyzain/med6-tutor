import type {Item} from "./shelf"
// Synthetic source only. The old link now opens the same Puter flow as an upload.
export const casePages=[
 "Case history\nThe patient reports palpitations.\nNo syncope.",
 "Clinical findings\nThe patient reports chest pain.\nECG shows an irregular rhythm."
]
export const caseTitle="قراءة الحالة السريرية"

// A direct link can resume this exact, completed audio example on this browser.
// It must never silently upload a draft, a different lecture or a restored legacy case.
export function recordedCase(rows:Item[]){
 return rows.filter(({book})=>
  book.tutor?.engine==="puter"&&book.tutor.voice==="Charon"&&book.tutor.mode==="audio"&&
  book.title.startsWith(caseTitle+" · Puter")&&book.steps.length===casePages.length&&
  book.steps.every((step,i)=>{
   const [term,...lines]=casePages[i].split("\n")
   return step.term===term&&step.page===String(i+1)&&step.passage===lines.join("\n")&&
    step.delivery?.length===lines.length&&step.points.length===lines.length&&step.points.every((p,j)=>p===lines[j])
  })
 ).sort((a,b)=>b.time-a.time)[0]
}
