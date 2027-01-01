import assert from "node:assert/strict"
import {prepare} from "./prepare"
import {sourceFor,deliveryTone,validateTeaching,vocalized} from "./teaching-plan"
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
for(const s of ["دِيرْ بَالَكْ، مَاكُو إِغْمَاءْ.","دِيرْ بَالَكْ، تْذَكَّرْ شِنُو گِلْنَا؟"]){
 assert(vocalized(s))
 for(const bad of [" خفقان"," شَقيقة"," رَكّْزْ"," مـَرض"," مَ\u200bرَضْ"]){
  assert(!vocalized((s+" ").repeat(5)+bad))
 }
}
for(const warning of ["Drug doses","Allergic shock","Toxic effect","جرعة","دواء"])assert.equal(deliveryTone("Study trick",warning),"serious")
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
const free={uuid:"sample-user",is_temp:false,subscribed:false,paid_storage:0}
assert.equal(checkAccount(free),free.uuid)
assert.throws(()=>checkAccount(free,"another-user"))
for(const bad of [{},{...free,uuid:""},{...free,is_temp:true},{is_temp:false,subscribed:false},
 {...free,subscribed:undefined},{...free,subscribed:true},{...free,paid_storage:1}])assert.throws(()=>checkAccount(bad))
for(const remaining of [-1,0,NaN,Infinity,2])assert.throws(()=>checkAllowance({...balance,remaining}))
assert.throws(()=>checkAllowance())
console.log("PASS delivery, clinical quiz, source and unit invariants, vocalization, registered-account and quota gates (offline)")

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
import {casePages,caseTitle} from "./seminar"
import {lectureSource} from "./lecture-source"
import {speechOptions} from "./puter"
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
const sample=lectureSource(casePages,caseTitle)
assert.equal(sample.steps.length,2)
assert(sample.steps.every(x=>!("explain" in x)&&!("delivery" in x)&&!("question" in x)))
const tones=sample.steps.flatMap(step=>sourceFor(step).rows.map(r=>r.tone))
assert.deepEqual(tones,["calm","firm","serious","calm"])
assert.deepEqual(sample.steps.flatMap(s=>s.points),["The patient reports palpitations.","No syncope.","The patient reports chest pain.","ECG shows an irregular rhythm."])
assert.equal(sourceFor(sample.steps[1]).rows[1].pronunciation.ECG,"electrocardiogram")
tones.push("playful") // isolated instruction test, never added to the case
assert.equal(new Set(tones.map(t=>speechOptions(t).instructions)).size,4)
for(const tone of tones){
 const options=speechOptions(tone)
 assert.equal(options.voice,"Charon")
 assert.equal(options.provider,"gemini")
 assert.equal(options.model,"gemini-3.8-flash-tts")
 assert(options.instructions.includes("Iraqi"))
}
assert.match(puterError({code:"popup_blocked"}).message,/نافذة/)
console.log("PASS zero-price provider pin, source-only review, contextual Iraqi instructions and account errors")

import {recordedCase} from "./seminar"
import {evidence as savedEvidence} from "./answers"
const generated=two.rows[2]
const audioCase={...generated,book:{...generated.book,title:caseTitle+" · Puter",steps:sample.steps.map((s,i)=>({
 ...ready,...s,explain:i?"وصف الألم.\nراجع التخطيط.":"وصف الخفقان.\nماكو إغماء."
}))}}
const older={...audioCase,time:1},later={...audioCase,time:2}
assert.equal(recordedCase([older,later]),later)
assert.equal(recordedCase([generated]),undefined)
assert.equal(recordedCase([{...audioCase,book:{...audioCase.book,tutor:{...generated.book.tutor!,mode:"text"}}}]),undefined)
assert.equal(recordedCase([{...audioCase,book:{...audioCase.book,steps:audioCase.book.steps.map(s=>({...s,passage:"Other."}))}}]),undefined)
for(const q of ["syncope","الإغماء"]){
 const hit=savedEvidence(audioCase.book,1,q)
 assert.equal(hit?.idx,0)
 assert.equal(hit?.copy,"ماكو إغماء.\nNo syncope.\nص 1، سطر 3")
}
const legacy=structuredClone(audioCase)
legacy.book.steps[0].explain="شرح محفوظ بسطر واحد."
assert.match(savedEvidence(legacy.book,0,"syncope")!.copy,/شرح محفوظ بسطر واحد\.\nThe patient reports palpitations\.\nNo syncope\./)
console.log("PASS private case resume identity, Arabic and English retrieval from saved rows and source citations")

import {challenge,bank} from "./practice"
for(const hard of [false,true]){
 for(const [i,step] of audioCase.book.steps.entries())assert.equal(challenge(audioCase.book,i,hard),step)
}
assert.equal(challenge(starter().rows[0].book,0,true),bank[0])
assert.equal(recordedCase([{...older,book:{...older.book,tutor:{...generated.book.tutor!,voice:"M1"}}}]),undefined)
console.log("PASS preserve authored review questions, original advanced bank and recorded sample identity")
