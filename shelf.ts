import {z} from "zod"
import {lessonSchema,studySchema,type Book,type Study,fresh} from "./lesson"
import {migraine} from "./migraine"
export type Item={book:Book,study:Study,time:number,skipped?:number[]}
export type Shelf={rows:Item[],active:string}
const envelope=z.object({rows:z.array(z.object({book:lessonSchema.extend({id:z.string().regex(/^(migraine|[a-z0-9-]{8,64})$/)}),study:studySchema,time:z.number().finite(),skipped:z.array(z.number().int()).optional()})).max(500),active:z.string().max(64)})
export const starter=():Shelf=>({rows:[{book:migraine,study:{...fresh},time:0}],active:"migraine"})
export function hydrate(data:unknown):Shelf{
 const v=envelope.parse(data)
 if(!v.rows.some(row=>row.book.id==="migraine")){
   if(v.rows.length>=500)throw Error("ما بقى مكان للدرس الأصلي.")
   v.rows.push(starter().rows[0])
 }
 const seen=new Set()
 for(const entry of v.rows){
 if(seen.has(entry.book.id))throw Error("تكرّر الدرس")
 seen.add(entry.book.id)
 if(entry.book.id==="migraine")entry.book=migraine
 if(entry.study.at>=entry.book.steps.length)entry.study.at=0
 }
 if(!seen.has(v.active))v.active="migraine"
 return v
}
// Legacy readers reject the entire vault if any step has fewer than three points.
export const legacyReadable=(s:Shelf)=>s.rows.every(r=>!r.book.tutor&&r.book.steps.every(step=>step.points.length===3))
export const privatePreview=typeof document!=="undefined" && document.querySelector('meta[name="med6-lab"]')!==null
export const hex=(value:Uint8Array)=>Array.from(value,b=>b.toString(16).padStart(2,"0")).join("")
export const newKey=()=>hex(crypto.getRandomValues(new Uint8Array(64)))
export const valid=(key:string)=>/^[a-f0-9]{128}$/.test(key)
export const storageId=async(key:string)=>key?hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key)))):"guest"
const binaryKey=async(key:string)=>{
 if(!valid(key))throw Error("الرابط ناقص.")
 return crypto.subtle.importKey("raw",Uint8Array.from(key.slice(64).match(/../g)!,b=>parseInt(b,16)),{name:"AES-GCM"},false,["encrypt","decrypt"])
}
const bytes=(buf:Uint8Array)=>{let s="";for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode(...buf.subarray(i,i+8192));return btoa(s)}
export async function pack(s:Shelf,key:string){
 const payload=new TextEncoder().encode(JSON.stringify({...s,rows:s.rows.map(r=>r.book.id==="migraine"?{...r,book:{...migraine,steps:[migraine.steps[0]]}}:r)}))
 if(payload.byteLength>18000000)throw Error("الحجم أكبر من سعة الرابط. نزّل نسخة احتياطية.")
 const gzip=typeof CompressionStream!=="undefined"
 const body=gzip?await new Response(new Blob([payload]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer():payload.buffer
 const iv=crypto.getRandomValues(new Uint8Array(12)),aad=Uint8Array.of(gzip?1:0)
 const buffer=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},await binaryKey(key),body)
 const all=new Uint8Array(13+buffer.byteLength);all.set(aad);all.set(iv,1);all.set(new Uint8Array(buffer),13)
 if(all.length>1095000)throw Error("المكتبة أكبر من سعة الرابط. محفوظة محلياً، نزّل نسخة احتياطية.")
 return bytes(all)
}
export async function unpack(sealed:string,key:string):Promise<Shelf>{
 const all=Uint8Array.from(atob(sealed),c=>c.charCodeAt(0))
 const payload=await crypto.subtle.decrypt({name:"AES-GCM",iv:all.slice(1,13),additionalData:all.slice(0,1)},await binaryKey(key),all.slice(13))
 if(!all[0])return hydrate(JSON.parse(new TextDecoder().decode(payload)))
 const reader=new Blob([payload]).stream().pipeThrough(new DecompressionStream("gzip")).getReader()
 const decoder=new TextDecoder();let txt="",size=0
 for(;;){
 const r=await reader.read()
 if(r.done)break
 if((size+=r.value.byteLength)>18000000){await reader.cancel();throw Error("المكتبة كبيرة جداً.")}
 txt+=decoder.decode(r.value,{stream:true})
 }
 return hydrate(JSON.parse(txt+decoder.decode()))
}
export class Fault extends Error {constructor(public status:number){super(status===409?"تغيّرت المكتبة بجهاز ثاني.":status===404?"الرابط غير صالح أو انحذف.":status===429?"طلبات كثيرة، جرّب لاحقاً.":status===413?"المكتبة أكبر من سعة الرابط.":"ما اكتمل الاتصال بالمكتبة.")}}
export async function vault(key:string,method:"POST"|"PUT"|"DELETE",revision=0,s?:Shelf){
 if(!valid(key))throw Error("تأكّد من الرابط.")
 if(privatePreview)throw Error("المزامنة مع مكتبات الطلاب معطّلة في التجربة الخاصة.")
 if(s&&!legacyReadable(s)&&["oxyzain.github.io","med6-board.awakelynx64.chatgpt.site"].includes(location.hostname))
   throw Error("الدرس محفوظ هنا. أوقفنا المزامنة لأن القارئ القديم ما يفتح هالنوع من الدروس. نزّل نسخة احتياطية.")
 const body=JSON.stringify({revision,sealed:s?await pack(s,key):undefined})
 const response=await fetch(location.hostname==="oxyzain.github.io"?"https://med6-board.awakelynx64.chatgpt.site/api/vault":"/api/vault",{method,body,signal:AbortSignal.timeout(24000),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key.slice(0,64),"X-Classroom":"1"}})
 if(!response.ok)throw new Fault(response.status)
 const data=await response.json() as {revision:number,sealed?:string}
 if(!Number.isSafeInteger(data.revision))throw Error("النسخة غير سليمة.")
 return {revision:data.revision,shelf:method==="POST"?await unpack(data.sealed!,key):undefined}
}
export type Saved={revision:number,dirty:boolean,shelf:Shelf}
// Validate the return destination before asking the vault to revoke its link.
export function afterUnlink(linked:Shelf,guest?:Saved):Shelf{
 const rows=new Map(linked.rows.map(item=>[item.book.id,item]))
 if(guest!==undefined){
  let prior:Shelf
  try{prior=hydrate(guest.shelf)}
  catch{throw Error("ما قدرنا نقرا مكتبتك المحلية. ما غيّرنا النسخ ولا ألغينا الرابط.")}
  for(const item of prior.rows){
   const other=rows.get(item.book.id)
   if(!other||item.time>other.time)rows.set(item.book.id,item)
  }
 }
 if(rows.size>500)throw Error("دمج المكتبتين يتجاوز حدّ الحفظ. ما ألغينا الرابط.")
 return hydrate({active:linked.active,rows:Array.from(rows.values())})
}
let store:Promise<IDBDatabase>|undefined
export function disk(id:string,row?:Saved|null):Promise<Saved|undefined>{
 store??=new Promise((ok,no)=>{
 const open=indexedDB.open("oxyzain-med6-tutor-shelf-v1",1)
 open.onupgradeneeded=()=>open.result.createObjectStore("shelves")
 open.onsuccess=()=>ok(open.result)
 open.onerror=()=>no(open.error)
 })
 return store.then(db=>new Promise((ok,no)=>{
 const tx=db.transaction("shelves",row===undefined?"readonly":"readwrite"),table=tx.objectStore("shelves")
 const x=row===undefined?table.get(id):row===null?table.delete(id):table.put(row,id)
 tx.oncomplete=()=>ok(row===undefined?x.result:undefined)
 tx.onerror=()=>no(tx.error)
 tx.onabort=()=>no(tx.error)
 }))
}
export function backup(s:Shelf){
 const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
 const a=document.createElement("a");a.href=url;a.download="Med6-Library-"+new Date().toISOString().slice(0,10)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
