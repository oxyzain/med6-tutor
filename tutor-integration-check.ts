import assert from "node:assert/strict"
import {prepare} from "./prepare"
import {sourceFor,deliveryTone,localDelivery,localReaderInput,validateTeaching,vocalized} from "./teaching-plan"
import {checkAccount,checkAllowance,loadPuter} from "./puter"
import {starter,hydrate,afterUnlink} from "./shelf"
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
const negativeSpeech=localDelivery(step)[0].speech
assert(negativeSpeech.includes("No syncope."))
assert.equal(localReaderInput(negativeSpeech),negativeSpeech.replace("No syncope.","No sink-uh-pee."))
assert.equal(localReaderInput("SYNCOPE, presyncope, 0.5 mg."),"sink-uh-pee, presyncope, 0.5 mg.")
assert.equal(localReaderInput("مَاكُو خَفَقَانْ."),"مَاكُو خَفَقَانْ.")
assert(!vocalized("هَذا نص طويل ما بيه تشكيل كافي"))
assert(!vocalized("دِيرْ بَُالَكْ، مَاكُو إِغْمَاءْ."))
assert(!vocalized("َ دِيرْ بَالَكْ، مَاكُو إِغْمَاءْ."))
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
assert.doesNotThrow(()=>checkAllowance(balance))
assert.doesNotThrow(()=>checkAccount({is_temp:true}))
assert.throws(()=>checkAccount({is_temp:false,subscribed:false}))
assert.doesNotThrow(()=>checkAccount({is_temp:false,subscribed:false},true))
for(const bad of [{},{is_temp:false},{is_temp:true,subscribed:true},{is_temp:false,subscribed:true},{is_temp:false,subscribed:false,paid_storage:1}])assert.throws(()=>checkAccount(bad,true))
for(const remaining of [-1,0,NaN,Infinity,2])assert.throws(()=>checkAllowance({...balance,remaining}))
assert.throws(()=>checkAllowance())
console.log("PASS delivery, clinical quiz, source and unit invariants, vocalization, private-guest and quota gates (offline)")

import {readingAid} from "./vocalized"
import {scripts} from "./doctor"
for(const kind of ["h","e"] as const){
 const unmark=(s:string)=>s.replace(/[\u064b-\u065f]/gu,"")
 assert.equal(readingAid[kind].length,8)
 readingAid[kind].forEach((line,i)=>{
  assert.equal(unmark(line),unmark(scripts[kind][i]))
  assert(vocalized(line))
 })
}
console.log("PASS all 16 reading aids preserve the exact original wording")

const pending=starter()
const prior=starter()
prior.rows[0].time=42
prior.rows[0].study={...prior.rows[0].study,notes:{0:"newer guest note"}}
const guest={shelf:prior,revision:0,dirty:false}
assert.equal(afterUnlink(pending,guest).rows[0].study.notes[0],"newer guest note")
assert.throws(()=>afterUnlink(pending,{...guest,shelf:{} as typeof prior}))
for(let i=0;i<499;i++)prior.rows.push({...example,book:{...example.book,id:crypto.randomUUID()}})
pending.rows.push(example)
assert.throws(()=>afterUnlink(pending,guest),/حدّ الحفظ/)
assert.equal(prior.rows.length,500)
console.log("PASS revocation preflight protects unreadable, newer and oversized local shelves")

import {requireZeroPrice,providerId,modelId} from "./puter-offer"
import {chatOptions,puterError} from "./puter"
import {casePages,caseTitle,localCaseStep,matchesCase} from "./seminar"
import {speechEdges} from "./recordings"
const entry={id:modelId,provider:providerId,puterId:"google:google/gemma-4-31b-it",
 costs_currency:"usd-cents",input_cost_key:"prompt_tokens",output_cost_key:"completion_tokens",
 modalities:{input:["text"],output:["text"]},costs:{tokens:1000000,prompt_tokens:0,completion_tokens:0,cached_tokens:0,thinking_tokens:0}}
assert.equal(requireZeroPrice([entry]),modelId)
for(const key of ["prompt_tokens","completion_tokens","cached_tokens","thinking_tokens","new_fee"]){
 assert.throws(()=>requireZeroPrice([{...entry,costs:{...entry.costs,[key]:.001}}]))
}
for(const invalid of [null,[],[entry,entry],[{...entry,costs:{tokens:1000000}}],
 [{...entry,provider:"other"}],[{...entry,serviceSpeedRates:{premium:{prompt_tokens:1}}}],
 [{...entry,pricingOverrides:[{usd:1}]}],[{...entry,costs:null}]])assert.throws(()=>requireZeroPrice(invalid))
const opts=chatOptions(new AbortController().signal)
assert.equal(opts.fallback,false)
assert.equal(opts.provider,entry.provider)
assert.equal(opts.model,entry.id)
assert.equal(opts.outputFormat.type,"json_schema")
assert.match(puterError({status:401}).message,/جلسة/)
assert.match(puterError({status:402}).message,/بدون شراء/)
assert.match(puterError({error:{code:"card_verification_required"}}).message,/دفع/)
const sample=prepare(casePages,caseTitle).book.steps
assert(matchesCase(sample))
assert(!matchesCase(sample.slice(1)))
assert(!matchesCase(sample.map(s=>({...s,passage:s.passage+" altered"}))))
const guided=sample.map(s=>localCaseStep(s)!)
assert.deepEqual(guided.map(s=>s.points),sample.map(s=>s.points))
assert.deepEqual(guided.flatMap(s=>s.delivery!.map(v=>v.tone)),["playful","calm","firm","serious","calm"])
assert(guided.every(s=>s.delivery!.every(d=>vocalized(d.speech))))
assert.deepEqual(guided.map(s=>s.options[s.answer]),["Palpitations without syncope","An irregular rhythm"])
const padded=new Float32Array(60000)
padded[12000]=.7;padded[48000]=-.6
const shorter=speechEdges(padded)
assert(shorter.length<60000&&shorter.includes(padded[12000])&&shorter.includes(padded[48000])&&shorter.length>36000)
console.log("PASS zero-price provider pin, error messages, authored exercise, tone order and speech margins")
