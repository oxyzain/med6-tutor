import assert from "node:assert/strict"
import {cleanLecture} from "./lecture"
import {pdfText} from "./ingest"
import {samples} from "./tutor-samples"

const clean=(...pages:string[])=>cleanLecture(pages).flatMap(p=>p.lines.map(l=>l.text))
assert.deepEqual(clean(...samples.neurology.slice(0,1),samples.renal[0],"References\nhttps://example.org"),[])
for(const footer of ["12","١٢","۱۲","12.","Slide 12","slide #12","صفحة ١٢","Page 9 of 12","12 / 35","[١٢]","– ١٢ –"]){
  assert.deepEqual(clean("Visual aura\nNausea\n"+footer),["Visual aura","Nausea"],footer)
}
for(const label of ["Topic #2","Section 2.1","الموضوع رقم ٣","الفصل ۳","الوحدة رقم ٤"]){
 assert.deepEqual(clean(label+"\nILOs:\n1.Identify patterns\n٢)Recall definitions\nClinical features\n• No syncope.\n0.5 mg"),["Clinical features","No syncope.","0.5 mg"])
}
assert.deepEqual(clean("Objective findings include pallor.\n–5 mg\n0.5 mg"),["Objective findings include pallor.","–5 mg","0.5 mg"])
assert.deepEqual(clean("Case history\nRemember the order of the observations.\nNo syncope."),["Case history","No syncope."])
assert.deepEqual(clean("Learning outcomes\n• Describe symptoms\nClinical features\n• Pain\n• No nausea."),["Clinical features","Pain","No nausea."])
assert.deepEqual(clean("5\nminutes.\n≥5 attacks\n0.5 mg\n٤–٧٢ ساعة\n120/80\nDo not use."),["5 minutes.","≥5 attacks","0.5 mg","٤–٧٢ ساعة","120/80","Do not use."])
assert.equal(clean(...samples.cardiology).some(s=>s.includes("Week")),false)
assert.equal(pdfText([{str:"Clinical",transform:[1,0,0,1,0,80]},{str:"features",hasEOL:true},{str:"Nausea",transform:[1,0,0,1,0,60]},{str:"١٢",transform:[1,0,0,1,0,0]}]),"Clinical features\nNausea\n١٢")
assert.throws(()=>cleanLecture(Array(251).fill("x")))
console.log("PASS slide cleanup, goals, mixed pages, OCR numbers, units and PDF line boundaries")

import {prepare} from "./prepare"
import {hydrate,starter} from "./shelf"
import {noise} from "./tutor-samples"
const demo=prepare(samples.demo,"Demo.pdf")
assert.equal(demo.book.steps.length,8)
assert.equal(demo.book.steps[0].term,"Migraine")
assert(demo.book.steps[0].points.includes("Nausea"))
const info=prepare(["Learning Objectives\n• List findings.","Clinical features\n• Cough\n١٢\n• No fever.","Pathophysiology","Mechanism\nA leads to B."],"Test")
assert.deepEqual(info.book.steps[0].points,["Cough","No fever."])
assert.deepEqual(info.book.steps.map(s=>s.page),["2","4"])
assert.deepEqual(info.book.steps[0].evidence?.lines,[2,4])
assert.throws(()=>prepare(["Pathophysiology","Learning objectives\n• Define pain."],"x"))
for(const pages of Object.values(samples)){
  const {book}=prepare(pages,"Example")
  for(const step of book.steps){
    assert(step.points.length>=1&&step.points.length<=3)
    assert(![step.term,...step.points].some(p=>noise.test(p)),step.term)
    assert(step.evidence)
    assert(step.evidence.lines.every(n=>pages[+step.page!-1].split("\n")[n-1]))
  }
}
const old=structuredClone(demo)
delete old.book.steps[0].evidence
delete old.book.steps[0].enhanced
old.book.excerpt=true
old.study.notes[0]="دفتري"
old.study.at=1
old.study.stars=[1]
old.study.seen=[0]
const library=starter()
library.rows.unshift(old,info)
library.active=old.book.id
assert.deepEqual(hydrate(library),library)
console.log("PASS source lines, sparse slides, eight demo concepts and legacy study state")

import {evidence} from "./answers"
import {challenge} from "./practice"
import {interpret} from "./teach"
assert.equal(evidence(demo.book,0,"What is visual aura?")?.idx,2)
assert.equal(evidence(demo.book,0,"شنو الهالة؟")?.idx,2)
assert.equal(evidence(demo.book,0,"without aura")?.idx,1)
assert.match(evidence(demo.book,0,"How long is visual aura?")!.copy,/5–60 minutes.*\nص 3، سطر 3/)
assert.match(evidence(demo.book,0,"وين انذكر Nausea؟")!.copy,/الغثيان/)
assert.equal(evidence(demo.book,0,"unknownConcept"),null)
assert.equal(interpret("A does not cause B.").type,"negative")
assert.deepEqual(interpret("Swelling is due to pressure."),{type:"cause",a:"pressure",b:"Swelling"})
const heart=prepare(samples.cardiology,"Cardiology").book
assert(heart.steps.every(s=>s.evidence?.kind==="clinical"))
assert.equal(heart.steps[0].options[heart.steps[0].answer],"ECG shows a regular rhythm.")
assert.equal(heart.steps[1].options[heart.steps[1].answer],"ECG shows an irregular rhythm.")
assert.match(heart.steps[0].explain,/No syncope/)
assert(prepare(samples.physiology,"Science").book.steps[1].passage?.includes("5 minutes."))
assert.equal(prepare(["Clinical features\n• Shortness of breath."],"Demo").book.steps[0].evidence?.kind,"self")
for(const pages of Object.values(samples)){
 const {book}=prepare(pages,"Example")
 book.steps.forEach((s,i)=>{
   assert(!s.question.includes("_____"))
   assert(s.why.includes("ص "+s.page))
   assert(s.explain!==s.simple)
   for(const q of [s,challenge(book,i,true)]){
     const ans=q.options[q.answer]
     assert(q.evidence?.kind==="self"||s.passage!.includes(ans)||s.term===ans,ans)
   }
 })
}
console.log("PASS grounded questions, clinical case comparison, negation and Arabic/English retrieval")

import {narration,segments,voiceParts} from "./speech"
for(const step of [...demo.book.steps,...heart.steps]){
 const full=voiceParts(step)
 assert.equal(full[0].cue,1)
 assert.equal(full.at(-1)?.cue,3)
 assert.deepEqual([...new Set(full.filter(p=>p.point!>=0&&!p.cue).map(p=>p.point))],step.points.map((_,i)=>i))
 assert.deepEqual(voiceParts(step,true).filter(p=>p.cue).map(p=>p.cue),[4,5])
 assert.deepEqual(voiceParts(structuredClone(step)),full)
 assert(!JSON.stringify(step).includes('"cue":'))
}
assert.deepEqual(narration("ركّز على Sample.\nDefinition.\nبعد ما تقراها، غطّي النص.").filter(p=>p.cue).map(p=>p.cue),[1,3])
const read=(s:string)=>segments(s).map(p=>p.text).join(" ")
assert.match(read("ECG"),/electrocardiogram/)
assert.match(read("۵–۶۰ minutes"),/5 to 60 minutes/)
assert.match(read("٤–٧٢ ساعة"),/4 إلى 72 ساعة/)
assert.match(read("≥ ٠٫٥ mg"),/at least 0.5 milligrams/)
assert.match(read("pH < 7.2"),/less than 7.2/)
console.log("PASS cue assignment, bilingual speech, decimals, ranges and transient voice plans")
assert.equal(segments("الوقت، «5–60 minutes».")[1].text,"5 to 60 minutes».")
assert.match(read("-20 mmHg"),/minus 20 millimeters of mercury/)
assert.match(read("0.5mg/dL"),/0.5 milligrams per deciliter/)

import {splitLectureText} from "./lecture"
const labelled=prepare(splitLectureText("[Page 7]\nLearning objectives\n• List signs.\n[صفحة ١٢]\nCase A\n• The patient reports chest pain.\n• ECG shows a regular rhythm.\n[Page 20]\nCase B\n• The patient reports palpitations.\n• ECG shows an irregular rhythm."),"Cardiology")
assert.deepEqual(labelled.book.steps.map(s=>s.page),["12","20"])
assert.deepEqual(labelled.book.steps[0].evidence?.lines,[2,3])
assert.match(labelled.book.steps[0].explain,/ألم الصدر/)
assert.match(labelled.book.steps[0].explain,/ECG/)
assert.match(labelled.book.steps[0].why,/ص 12/)
assert.deepEqual(clean("Symptoms:\n12\nCough\n12/35"),["Symptoms:","Cough"])
assert.deepEqual(clean("Observations\nScore:\n3/10\nBlood pressure\n120/80"),["Observations","Score: 3/10","Blood pressure 120/80"])
assert.equal(interpret("Change A may cause outcome B.").type,"possible")
assert.equal(interpret("العامل قد يسبب تغيّر بالقياس.").type,"possible")
assert.equal(interpret("لا يسبب العامل تغيّراً.").type,"negative")
console.log("PASS source page markers, clinical measurements and uncertainty")

import {legacyReadable} from "./shelf"
const mixed = prepare([
 "Cardiology overview\nDr. Example\nLecture 4",
 "Learning objectives\n• List the findings\n• No syncope.\n• Palpitations.\n4",
 "Measurements\n• The sample reads 0.5 mg.\n• The interval was 4–72 hours.\n• The value is 12%.",
 "References\nhttps://example.org"
],"review.pdf")
assert.deepEqual(mixed.book.steps.map(s=>s.page),["2","3"])
assert.equal(mixed.book.steps[0].passage,"No syncope.\nPalpitations.")
assert.equal(mixed.book.steps[1].passage,"The sample reads 0.5 mg.\nThe interval was 4–72 hours.\nThe value is 12%.")
assert.equal(prepare(["Cough\nFatigue\nNausea"],"example").book.steps[0].points.length,3)
assert.equal(prepare(["0.5 mg\nNo change."],"example").book.steps[0].points[0],"0.5 mg")
assert(legacyReadable(starter()))
assert(!legacyReadable({...starter(),rows:[mixed]}))
console.log("PASS PR #1 mixed-page negatives, cover, measurements and legacy client guard")
