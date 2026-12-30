"use client"
import {useEffect,useRef,useState} from "react"
import {privatePreview,disk,starter,storageId,valid,vault,newKey,Fault,hydrate,afterUnlink,type Saved,type Shelf} from "./shelf"
const errorText=(e:unknown)=>e instanceof Error&&/[ء-ي]/.test(e.message)?e.message:"تعذّر الاتصال. تأكد من الإنترنت وجرّب مرّة ثانية."
type State={key:string,id:string,revision:number,dirty:boolean,shelf:Shelf}
const empty=():State=>({key:"",id:"guest",revision:0,dirty:false,shelf:starter()})
export function useShelf(){
 const value=useRef<State>(empty())
 const [view,show]=useState<State>(value.current)
 const [busy,lock]=useState(true),[pending,sending]=useState(false),[error,warn]=useState(""),[localErr,localWarn]=useState(false),[conflict,setConflict]=useState(false)
 const queue=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),uploading=useRef(false),version=useRef(0),clash=useRef(false)
 const [failed,setFailed]=useState("")
 const slot=useRef("")
 const [launch,launchLink]=useState(false)
 function refresh(){show({...value.current})}
 function save(){
 const {key,id,shelf,dirty,revision}=value.current
 void disk(id,{shelf,dirty,revision}).then(()=>localWarn(false)).catch(()=>localWarn(true))
 if(key&&dirty&&!clash.current){clearTimeout(queue.current);queue.current=setTimeout(sync,1200)}
 refresh()
 }
 function change(fn:(s:Shelf)=>Shelf){
 const s=value.current
 s.shelf=fn(s.shelf)
 s.dirty=!!s.key
 if(!clash.current)warn("")
 save()
 }
 async function sync(){
 const s=value.current
 if(!s.key||!s.dirty||uploading.current||clash.current)return
 clearTimeout(queue.current)
 uploading.current=true;sending(true)
 const snapshot=s.shelf
 try{
 const {revision}=await vault(s.key,"PUT",s.revision,snapshot)
 if(s!==value.current)return
 s.revision=revision;s.dirty=snapshot!==s.shelf;warn("");save()
 }catch(e){if(s===value.current){
 if(e instanceof Fault&&e.status===409){clash.current=true;setConflict(true)}
 warn(errorText(e))
 }}finally{uploading.current=false;sending(false)}
 }
 function remember(key:string){
 try{if(key)localStorage.setItem("med6-tutor-connected",key);else localStorage.removeItem("med6-tutor-connected")}catch{}
 }
 function clean(){
 const url=new URL(location.href)
 url.hash="";url.search=""
 history.replaceState(null,"",url.pathname)
 }
 async function open(key:string,force=false){
 const ticket=++version.current
 lock(true);warn("");setFailed("");clearTimeout(queue.current)
 try{
 if(key&&!valid(key))throw Error("رابط المكتبة ناقص أو غير صحيح.")
 const id=await storageId(key)
 let cached:Saved|undefined
 try{
 cached=await disk(id)
 if(cached)cached={...cached,shelf:hydrate(cached.shelf)}
 localWarn(false)
 }catch{
   // Never save a newly initialized shelf over unreadable or future-version data.
   localWarn(true)
   throw Error("تعذّرت قراءة النسخة المحفوظة. أبقيناها مثل ما هي، بدون كتابة فوقها.")
 }
 if(ticket!==version.current)return
 let s:State={...empty(),...(cached||{}),key,id}
 let collision=false
 if(key){
 try{
 const res=await vault(key,"POST")
 if(force||!s.dirty){s={...s,revision:res.revision,dirty:false,shelf:res.shelf!}}
 else if(res.revision!==s.revision){collision=true;warn("تغيّرت المكتبة بجهاز ثاني. نزّل نسخة قبل استرجاع التحديث.")}
 }catch(e){
 if(!cached||force||e instanceof Fault&&e.status===404)throw e
 warn("فتحت النسخة المحفوظة بجهازك. "+errorText(e))
 }
 }
 if(ticket!==version.current)return
 value.current=s;slot.current=key;clash.current=collision;setConflict(collision)
 remember(key);save()
 }catch(e){
 if(ticket===version.current){setFailed(errorText(e));slot.current=key}
 }finally{if(ticket===version.current)lock(false)}
 }
 useEffect(()=>{
 const incoming=new URLSearchParams(location.hash.slice(1)).get("library")
 let k=""
 try{k=localStorage.getItem("med6-tutor-connected")||""}catch{}
 if(incoming!==null)clean()
 // Preserve the incoming link through Strict Mode's double effect.
 if(privatePreview){void open("");return ()=>{version.current++;clearTimeout(queue.current)}}
 if(incoming!==null){slot.current=incoming||"invalid";launchLink(true)}
 void open(slot.current||k)
 const receive=()=>{const key=new URLSearchParams(location.hash.slice(1)).get('library');if(key!==null){location.reload()}}
 const retry=()=>{if(value.current.dirty)void sync()}
 const hide=()=>{if(document.hidden)retry()}
 window.addEventListener("online",retry);window.addEventListener("hashchange",receive);document.addEventListener("visibilitychange",hide)
 return()=>{version.current++;window.removeEventListener("online",retry);window.removeEventListener("hashchange",receive);document.removeEventListener("visibilitychange",hide);clearTimeout(queue.current)}
 },[])
 async function connect(){
 if(privatePreview||busy||pending||value.current.key)return
 const current=value.current
 lock(true);warn("")
 try{
 const key=newKey(),id=await storageId(key)
 const {revision}=await vault(key,"PUT",0,current.shelf)
 value.current={...current,key,id,revision,dirty:false};slot.current=key
 remember(key);save()
 }catch(e){warn(errorText(e))}
 finally{lock(false)}
 }
 async function remove(){
 if(privatePreview||uploading.current||!value.current.key)return
 lock(true);clearTimeout(queue.current)
 const here=value.current
 try{
 const guest=await disk("guest").catch(()=>{throw Error("تعذّر فتح مكتبتك المحلية. ما ألغينا الرابط.")})
 const shelf=afterUnlink(here.shelf,guest)
 // Confirm the current study data is durable before removing its remote copy.
 await disk(here.id,{revision:here.revision,dirty:here.dirty,shelf:here.shelf})
   .catch(()=>{throw Error("ما تمّ حفظ دروسك على الجهاز. ما ألغينا الرابط.")})
 await vault(here.key,"DELETE",here.revision)
 remember("");clash.current=false;setConflict(false);warn("")
 value.current={...empty(),shelf};slot.current="";refresh()
 try{
  await disk("guest",{shelf,revision:0,dirty:false})
  await disk(here.id,null)
  localWarn(false)
 }catch{
  localWarn(true)
  warn("انلغى الرابط وتعذّر إكمال الحفظ المحلّي. نزّل نسخة من المكتبة قبل إغلاق الصفحة.")
 }
 }catch(e){warn(errorText(e))}
 finally{lock(false)}
 }
 function leave(){
 if(uploading.current)return
 const key=value.current.key
 if(key&&!value.current.dirty)void disk(value.current.id,null).catch(()=>{})
 remember("");slot.current="";launchLink(false);clean();void open("")
 }
 return {...view,launch,ackLaunch:()=>launchLink(false),change,connect,remove,leave,busy,pending,error,localErr,failed,conflict,sync,retry:()=>open(slot.current,true),link:view.key&&typeof location!=="undefined"?location.origin+location.pathname+"#library="+view.key:""}
}
