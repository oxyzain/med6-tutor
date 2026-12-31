import {fresh,lessonSchema,stepSchema,type Book,type Delivery,type Step} from "./lesson"
import {hex,privatePreview,type Item} from "./shelf"
import type {LectureSource,SourceStep} from "./lecture-source"
import {modelId} from "./puter-offer"
import {sourceFor} from "./teaching-plan"

type Tutor=NonNullable<Book["tutor"]>
type Report=(message:string)=>void
type Provider={teach:(step:SourceStep)=>Promise<Step>,synth:(line:Delivery)=>Promise<Blob>}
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
 const input=t.voice==="Charon"?d.speech:d.speech.replace(/\bsyncope\b/gi,"sink-uh-pee")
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
// Cache only validated provider results. An unfinished import is never added to the shelf.
export async function prepareTutor(source:LectureSource,scope:string,account:string,mode:Tutor["mode"],
 signal:AbortSignal,report:Report,provider:Provider,repair?:Item):Promise<Item>{
 if(!privatePreview||!account||!provider)throw Error("المحاضرة تحتاج تسجيل دخول إلى Puter.")
 const prior=repair?.book.tutor
 if(repair&&(!prior||prior.engine!=="puter"||prior.voice!=="Charon"||prior.mode!=="audio"||mode!=="audio"))
  throw Error("هذا الدرس ما يدعم استكمال تسجيل Gemini.")
 const sourceId=prior?.sourceId||await digest(["puter-source-v1",account,source.title,source.steps.map(sourceFor)])
 const t:Tutor=prior||{version:1,engine:"puter",mode,sourceId,voice:"Charon"}
 const steps:Step[]=[]
 let where=""
 try{
  // Finish all text checks before spending any free speech allowance.
  for(const [i,step] of source.steps.entries()){
   signal.throwIfAborted()
   where="الجزء "+(i+1)+" من "+source.steps.length
   report("أحضّر الشرح · "+where)
   let ready=repair?.book.steps[i]
   if(!ready){
    const key=prefix(scope,sourceId)+await digest(["lesson-v3",modelId,sourceFor(step),step.points])
    const cached=stepSchema.safeParse(await record(key))
    if(cached.success&&cached.data.delivery&&cached.data.passage===step.passage)ready=cached.data
    else{
     ready=await provider.teach(step)
     signal.throwIfAborted()
     await record(key,ready)
    }
   }
   if(!ready.delivery?.length)throw Error("نص الإلقاء غير متاح.")
   steps.push(ready)
  }
  if(mode==="audio")for(const [i,step] of steps.entries()){
   for(const [j,d] of step.delivery!.entries()){
    signal.throwIfAborted()
    where="الجزء "+(i+1)+" من "+steps.length+" · التسجيل "+(j+1)+" من "+step.delivery!.length
    report("أحضّر صوت Gemini · "+where)
    const key=await clipKey(scope,t,d)
    if(await savedClip(key))continue
    const blob=await provider.synth(d)
    signal.throwIfAborted()
    await decode(blob)
    await record(key,{bytes:await blob.arrayBuffer(),type:blob.type})
    const copy=await readBlob(key)
    if(!(copy instanceof Blob)||copy.size!==blob.size||copy.type!==blob.type)throw Error(dbError)
    await decode(copy)
   }
   signal.throwIfAborted()
   report("أتأكّد من التسجيلات المحفوظة · "+(i+1))
   await recordedTrack(scope,t,step)
  }
  signal.throwIfAborted()
  if(repair)return repair
  const title=source.title.slice(0,85)+" · Puter"+(mode==="text"?" · نص":"")
  const lesson=lessonSchema.parse({auto:true,subject:"محاضراتي",tutor:t,title,steps})
  return {book:{...lesson,id:crypto.randomUUID()},time:Date.now(),skipped:source.skipped,study:{...fresh}}
 }catch(e){
  if(signal.aborted)throw signal.reason
  const msg=e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"تعذّر تحضير هذا المقطع أو فكّ تسجيله."
  throw Error(where+" — "+msg)
 }
}
