import assert from "node:assert/strict"
import {cleanLecture} from "./lecture"
import {pdfText} from "./ingest"
import {samples} from "./tutor-samples"

const clean=(...pages:string[])=>cleanLecture(pages).flatMap(p=>p.lines.map(l=>l.text))
assert.deepEqual(clean(...samples.neurology.slice(0,1),samples.renal[0],"References\nhttps://example.org"),[])
for(const footer of ["12","١٢","۱۲","12.","Slide 12","slide #12","صفحة ١٢","Page 9 of 12","12 / 35","[١٢]","– ١٢ –"]){
  assert.deepEqual(clean("Visual aura\nNausea\n"+footer),["Visual aura","Nausea"],footer)
}
assert.deepEqual(clean("Learning outcomes\n• Describe symptoms\nClinical features\n• Pain\n• No nausea."),["Clinical features","Pain","No nausea."])
assert.deepEqual(clean("5\nminutes.\n≥5 attacks\n0.5 mg\n٤–٧٢ ساعة\n120/80\nDo not use."),["5 minutes.","≥5 attacks","0.5 mg","٤–٧٢ ساعة","120/80","Do not use."])
assert.equal(clean(...samples.cardiology).some(s=>s.includes("Week")),false)
assert.equal(pdfText([{str:"Clinical",transform:[1,0,0,1,0,80]},{str:"features",hasEOL:true},{str:"Nausea",transform:[1,0,0,1,0,60]},{str:"١٢",transform:[1,0,0,1,0,0]}]),"Clinical features\nNausea\n١٢")
assert.throws(()=>cleanLecture(Array(251).fill("x")))
console.log("PASS slide cleanup, goals, mixed pages, OCR numbers, units and PDF line boundaries")
