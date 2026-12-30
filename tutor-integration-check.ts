import assert from "node:assert/strict"
import {prepare} from "./prepare"
import {sourceFor,deliveryTone,localDelivery,validateTeaching,vocalized} from "./teaching-plan"
import {freeGuest,loadPuter} from "./puter"
import {starter,hydrate} from "./shelf"
import {stepSchema} from "./lesson"

const example=prepare(["Study case\n• No syncope.\n• The example uses 0.5 mg."],"Session")
const step=example.book.steps[0]
example.study.notes[0]="private notes"
assert(!JSON.stringify(sourceFor(step)).includes("private"))
const good={
 rows:[
  {id:"r0",quote:"No syncope.",display:"ماكو إغماء.",speech:"دِيرْ بَالَكْ، مَاكُو إِغْمَاءْ."},
  {id:"r1",quote:"The example uses 0.5 mg.",display:"بالمثال استعملوا 0.5 mg.",speech:"الْمِثَالْ يَذْكُرْ هَالْقِيمَةْ، 0.5 mg."}
 ],
 simple:"شنو العلامة الغايبة بالقصة؟ ماكو إغماء.",
 question:"Which finding was absent in this example?",options:["Syncope","Palpitations","Cough"],answer:0,why:"المثال ينفي الإغماء."
}
const check=(x:unknown)=>validateTeaching(step,JSON.stringify(x))
const ready=check(good)
assert.equal(ready.delivery?.length,2)
assert.equal(ready.delivery?.[1].tone,"serious")
assert.equal(ready.delivery?.[0].tone,"firm")
assert.equal(ready.passage,step.passage)
assert.deepEqual(ready.points,step.points)
assert.equal(ready.evidence?.kind,"clinical")
assert(!stepSchema.safeParse({...ready,delivery:ready.delivery!.slice(1)}).success)
assert.equal(deliveryTone("Memory trick","Think of a pattern."),"playful")
assert.equal(deliveryTone("Memory trick","Severe pain."),"serious")
assert.equal(deliveryTone("Clinical case","The patient reports fatigue."),"calm")
assert.equal(deliveryTone("Comparison","A versus B."),"firm")
assert(localDelivery(step).every(d=>/\p{M}/u.test(d.speech)))
assert(!vocalized("هَذا نص طويل ما بيه تشكيل كافي"))
for(const patch of [
 {rows:[good.rows[0]]},{rows:[...good.rows].reverse()},{rows:[good.rows[0],good.rows[0]]},
 {options:["Same","Same","Other"]},{answer:4},{question:"شنو السؤال؟"},
 {simple:"خل نضيف 5 mg"},{why:"اسم المصدر https://example.org"},
 ...[{quote:"Syncope."},{display:"المريض عنده إغماء."},{speech:"ماكو إغماء."}].map(p=>({rows:[{...good.rows[0],...p},good.rows[1]]})),
 ...["5 mg","0.5 g","≥ 0.5 mg","0.5","0.5 mg/kg"].map(x=>({rows:[good.rows[0],{...good.rows[1],display:"بالمثال استعملوا "+x}]}))
])assert.throws(()=>check({...good,...patch}),"unsafe or invalid teaching row")
const two=starter()
two.rows.push(example,{...example,book:{...example.book,id:crypto.randomUUID(),tutor:{version:1,engine:"puter",mode:"audio",voice:"Charon",sourceId:example.book.id},steps:[ready]}})
assert.deepEqual(hydrate(two),two)
assert.throws(()=>loadPuter(false))
assert.throws(()=>loadPuter(true)) // outside the private preview, even if consent is passed
const balance={monthUsageAllowance:1,remaining:1}
assert.doesNotThrow(()=>freeGuest(true,balance))
for(const bad of [false,undefined,1,"true"])assert.throws(()=>freeGuest(bad,balance))
for(const remaining of [-1,0,NaN,Infinity,2])assert.throws(()=>freeGuest(true,{...balance,remaining}))
assert.throws(()=>freeGuest(true))
console.log("PASS delivery, clinical quiz, source and unit invariants, vocalization, private-guest and quota gates (offline)")
