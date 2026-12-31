import {fresh,lessonSchema,stepSchema,type Book,type Delivery,type Step} from "./lesson"
import {hex,privatePreview,type Item} from "./shelf"
import {localCaseStep,matchesCase,packedCase} from "./seminar"
import {modelId} from "./puter-offer"
import {accepted,segments} from "./speech"
import {localDelivery,localReaderInput,sourceFor} from "./teaching-plan"

type Tutor=NonNullable<Book["tutor"]>
type Report=(message:string)=>void
type Provider={teach:(step:Step)=>Promise<Step>}
const dbError="تعذّر حفظ التسجيل على الجهاز. راجع مساحة المتصفّح."
let pending:Promise<IDBDatabase>|undefined
function database(){
 if(!pending)pending=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open("med6-tutor-recordings-v1",1)
  request.onupgradeneeded=()=>request.result.createObjectStore("entries")
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();pending=undefined};resolve(db)}
  request.onerror=()=>reject(Error(dbError))
 }).catch(e=>{pending=undefined;throw e})
 return pending
}
async function record(key:string,value?:unknown):Promise<unknown>{
 const db=await database()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("entries",value===undefined?"readonly":"readwrite"),table=tx.objectStore("entries")
  const request=value===undefined?table.get(key):table.put(value,key)
  tx.oncomplete=()=>resolve(request.result)
  tx.onabort=tx.onerror=()=>reject(Error(dbError))
 })
}
const digest=async(data:unknown)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data)))))
const prefix=(scope:string,sourceId:string)=>scope+"/"+sourceId+"/"
async function clipKey(scope:string,t:Tutor,d:Delivery){
 const input=t.voice==="Charon"?d.speech:localReaderInput(d.speech)
 return prefix(scope,t.sourceId)+await digest(["audio-v1",t.engine,t.voice,input,d.tone])
}
export async function discardRecordings(scope:string,sourceId:string){
 const key=prefix(scope,sourceId),db=await database()
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction("entries","readwrite")
  tx.objectStore("entries").delete(IDBKeyRange.bound(key,key+"\uffff"))
  tx.oncomplete=()=>resolve()
  tx.onabort=tx.onerror=()=>reject(Error(dbError))
 })
}

// Normalize to mono WAV. One playback element avoids a new autoplay permission at each cue.
const rate=24000
function wav(chunks:Float32Array[],hz:number):Blob{
 const samples=chunks.reduce((n,x)=>n+x.length,0)
 if(!samples||samples>hz*360)throw Error("طول التسجيل خارج حدود الجزء.")
 const bytes=new ArrayBuffer(44+samples*2),v=new DataView(bytes)
 const label=(p:number,s:string)=>[...s].forEach((c,j)=>v.setUint8(p+j,c.charCodeAt(0)))
 label(0,"RIFF");v.setUint32(4,bytes.byteLength-8,true);label(8,"WAVEfmt ")
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,hz,true);v.setUint32(28,hz*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
 label(36,"data");v.setUint32(40,samples*2,true)
 let n=44
 for(const chunk of chunks)for(const x of chunk){v.setInt16(n,Math.max(-1,Math.min(1,x))*32767,true);n+=2}
 return new Blob([bytes],{type:"audio/wav"})
}
async function decode(blob:unknown){
 if(!(blob instanceof Blob)||!blob.type.startsWith("audio/")||blob.size<100||blob.size>16*1024*1024)throw Error("ملف الصوت ناقص.")
 const audio=await new OfflineAudioContext(1,1,rate).decodeAudioData(await blob.arrayBuffer())
 if(audio.duration<.25||audio.duration>120)throw Error("مدّة المقطع غير سليمة.")
 const samples=audio.getChannelData(0)
 if(!samples.some(x=>Math.abs(x)>.003))throw Error("المقطع صامت.")
 return samples
}
// Some WebKit private stores reject Blob values. Store transferable bytes instead,
// while keeping the reader compatible with clips created by earlier development builds.
async function readBlob(key:string){
 const value=await record(key)
 if(value instanceof Blob)return value
 if(value&&typeof value==="object"&&"bytes" in value&&value.bytes instanceof ArrayBuffer&&"type" in value&&typeof value.type==="string")
  return new Blob([value.bytes],{type:value.type})
}
async function savedClip(key:string){
 const entry=await readBlob(key)
 if(entry===undefined)return
 try{return await decode(entry)}catch{return}
}
export async function recordedTrack(scope:string,t:Tutor,step:Step){
 if(!step.delivery?.length)throw Error("النص الصوتي غير موجود.")
 const chunks:Float32Array[]=[],starts:number[]=[]
 let pos=0
 for(const d of step.delivery){
  const data=await savedClip(await clipKey(scope,t,d))
  if(!data)throw Error("التسجيل ناقص على هالجهاز. أعد تحضير الصوت لاستكمال المقاطع المفقودة.")
  starts.push(pos/rate)
  const gap=new Float32Array(Math.round(rate*d.pause/1000))
  chunks.push(data,gap);pos+=data.length+gap.length
 }
 return {blob:wav(chunks,rate),starts}
}
// Strip only low-level padding at the edges of each synthesized utterance.
// Keep onset and tail margins. Pauses inside an utterance are never removed.
export function speechEdges(data:Float32Array){
 const start=data.findIndex(x=>Math.abs(x)>.0015)
 if(start<0)return data
 let end=data.length
 while(end>start&&Math.abs(data[end-1])<=.0015)end--
 return data.subarray(Math.max(0,start-3308),Math.min(data.length,end+5513))
}
async function readExample(d:Delivery,signal:AbortSignal){
 const id=await digest(["case-v1","M1",d.speech])
 const response=await fetch("./case-"+id+".wav",{signal,redirect:"error",referrerPolicy:"no-referrer"})
 if(!response.ok)throw Error("ما اكتمل تحميل تسجيل المثال. تگدر تعيد المحاولة.")
 const body=await response.arrayBuffer()
 return new Blob([body],{type:"audio/wav"})
}
function localRenderer(style:string,signal:AbortSignal,report:Report){
 let worker:Worker|undefined,id=0
 async function synth(d:Delivery){
  if(!accepted())throw Error("فعّل القارئ المحلّي أولاً.")
  signal.throwIfAborted()
  const instance=worker??=new Worker("./reader.mjs",{type:"module"})
  const parts=segments(localReaderInput(d.speech).replace(/ةْ(?=[،.؟!\s]|$)/g,"هْ")),chunks:Float32Array[]=[]
  if(!parts.length||parts.length>100)throw Error("ماكو نص مقروء بهالمقطع.")
  const job=++id
  await new Promise<void>((resolve,reject)=>{
   const cancel=()=>{clearTimeout(timer);signal.removeEventListener("abort",cancel);reject(Error("توقف تحضير التسجيل."))}
   const timer=setTimeout(cancel,240000)
   signal.addEventListener("abort",cancel,{once:true})
   instance.onerror=cancel
   instance.onmessage=({data})=>{
    if(data.percent!=null){report("تحميل القارئ المحلي · "+data.percent+"٪");return}
    if(data.id!==job)return
    if(data.fail||!(data.samples instanceof Float32Array)||data.index!==chunks.length){cancel();return}
    chunks.push(speechEdges(data.samples))
    if(chunks.length===parts.length){clearTimeout(timer);signal.removeEventListener("abort",cancel);resolve()}
   }
   instance.postMessage({id:job,parts,style})
  })
  return wav(chunks,44100)
 }
 return {synth,stop:()=>worker?.terminate()}
}

// Store validated chapters and audio separately from the student's shelf. No automatic network retries.
export async function prepareTutor(source:Item,scope:string,t:Tutor,signal:AbortSignal,report:Report,provider?:Provider,example=false):Promise<Item>{
 const original=source.book,repair=!!original.tutor
 const seminar=t.engine==="local"&&matchesCase(original.steps)
 if(example&&(!privatePreview||!packedCase||!seminar||t.voice!=="M1"||t.mode!=="audio"||
    repair&&original.steps.some(s=>JSON.stringify(s.delivery)!==JSON.stringify(localCaseStep(s)?.delivery))))
   throw Error("هذا التسجيل متاح للحالة التدريبية المطابقة فقط.")
 if(t.engine==="puter"&&!repair&&!provider)throw Error("ماكو جلسة Puter.")
 if(repair&&JSON.stringify(original.tutor)!==JSON.stringify(t))throw Error("اختَر نفس إعدادات التسجيل.")
 if(t.voice==="Charon"&&t.mode==="audio")throw Error("المقطع القديم يحتاج صوت سحابي مدفوع. ما فعّلناه. تگدر تحضّر نسخة محليّة من الأصل.")
 const local=localRenderer(t.voice,signal,report)
 const steps:Step[]=[]
 let where=""
 try{
  for(const [i,step] of original.steps.entries()){
   signal.throwIfAborted()
   where="الجزء "+(i+1)+" من "+original.steps.length
   report("أحضّر الشرح · "+where)
   let ready:Step
   if(repair)ready=step
   else if(seminar)ready=localCaseStep(step)!
   else if(t.engine==="local")ready={...step,delivery:localDelivery(step)}
   else{
    const textKey=prefix(scope,t.sourceId)+await digest(["lesson-v2",modelId,sourceFor(step),step.points])
    const cached=stepSchema.safeParse(await record(textKey))
    if(cached.success&&cached.data.delivery&&cached.data.passage===step.passage)ready=cached.data
    else{
     ready=await provider!.teach(step)
     signal.throwIfAborted()
     await record(textKey,ready)
    }
   }
   if(!ready.delivery?.length)throw Error("نص الإلقاء غير متاح.")
   steps.push(ready)
   if(t.mode==="text")continue
   for(const [j,d] of ready.delivery.entries()){
    signal.throwIfAborted()
    where="الجزء "+(i+1)+" من "+original.steps.length+" · التسجيل "+(j+1)+" من "+ready.delivery.length
    report("أحضّر الصوت · "+where)
    const key=await clipKey(scope,t,d)
    if(await savedClip(key))continue
    const blob=example?await readExample(d,signal):await local.synth(d)
    signal.throwIfAborted()
    await decode(blob)
    await record(key,{bytes:await blob.arrayBuffer(),type:blob.type})
    const copy=await readBlob(key)
    if(!(copy instanceof Blob)||copy.size!==blob.size||copy.type!==blob.type)throw Error(dbError)
    await decode(copy)
   }
  }
  if(t.mode==="audio")for(const [i,step] of steps.entries()){
   signal.throwIfAborted()
   where="الجزء "+(i+1)
   report("أتأكّد من التسجيلات المحفوظة · "+where)
   await recordedTrack(scope,t,step)
  }
  signal.throwIfAborted()
  if(repair)return source
  const title=original.title.slice(0,85)+" · "+(t.engine==="puter"?"Puter":"قارئ محلّي")+(t.mode==="text"?" · نص":"")
  const lesson=lessonSchema.parse({...original,tutor:t,title,steps})
  return {book:{...lesson,id:crypto.randomUUID()},time:Date.now(),skipped:source.skipped,study:{...fresh}}
 }catch(e){
  if(signal.aborted)throw signal.reason
  const msg=e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"تعذّر تحضير هذا المقطع أو فكّ تسجيله."
  throw Error(where+" — "+msg)
 }finally{local.stop()}
}
