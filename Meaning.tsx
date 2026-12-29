"use client"
import {useState,useEffect} from "react"
import {Languages,LoaderCircle,TriangleAlert} from "lucide-react"
let worker:Worker|undefined,serial=0,expiry:ReturnType<typeof setTimeout>|undefined
const saved=new Map<string,string[]>()
function halt(){worker?.terminate();worker=undefined}
const normalized=(s:string)=>s.replace(/[٠-٩]/g,v=>String(v.charCodeAt(0)-1632)).match(/[0-9]+(?:[.,][0-9]+)?/g)?.join("-")||""
export default function Meaning({lines}:{lines:string[]}){
 const key=JSON.stringify(lines)
 const [result,set]=useState<string[]>(saved.get(key)||[]),[text,note]=useState(""),[working,wait]=useState(false),[err,warn]=useState("")
 const english=lines.some(l=>/[A-Za-z]+ [A-Za-z]+/.test(l))
 function run(){
 if(!english||result.length||working)return
 wait(true);note("أجهّز الترجمة…");warn("")
 const current=++serial
 clearTimeout(expiry)
 const fail=()=>{if(current!==serial)return;halt();wait(false);warn("تعذّرت الترجمة. راجع النص الأصلي، وتأكد من الاتصال والمساحة.")}
 try{
 worker??=new Worker("./translate.mjs",{type:'module'})
 worker.onmessage=({data:d})=>{
 if(d.id!==current||serial!==current)return
 if(d.progress!=null){note("تحميل ملف الترجمة · "+d.progress+"٪");return}
 if(d.fail||!d.result)return fail()
 wait(false)
 const words=d.result.map((v:string,i:number)=>{
 const src=lines[i]
 if(!v||normalized(v)!==normalized(src)||(/\b(no|not|without|never|avoid)\b/i.test(src)&&!/(لا |ليس|دون |تجنب|غير |منع |عدم |ما من)/.test(v)))return "راجِع الأصل هنا، ما تأكّدت من الأرقام أو النفي."
 return v
 })
 saved.set(key,words);set(words);clearTimeout(expiry);expiry=setTimeout(halt,90000)
 }
 worker.onerror=fail
 expiry=setTimeout(fail,190000)
 worker.postMessage({id:current,lines})
 }catch{fail()}
 }
 useEffect(()=>{
 let on=false;try{on=localStorage.getItem("med6-translate")==="yes"}catch{}
 if(on)run()
 return()=>{serial++;clearTimeout(expiry);expiry=setTimeout(halt,100000)}
 },[key])
 if(!english)return null
 return <div className="meaning">
 {result.length>0?<><div className="counter"><b><Languages/> المعنى بالعربي</b><button onClick={()=>{try{localStorage.removeItem("med6-translate")}catch{};set([]);saved.delete(key)}}>أوقف الترجمة</button></div>
 {result.map((v,i)=><p key={i}>{v}</p>)}<small>ترجمة آلية للمراجعة. طابق المصطلحات والأرقام بالنص الأصلي.</small></>:working?<div className="counter"><span role="status"><LoaderCircle className="spin"/> {text}</span><button onClick={()=>{serial++;halt();wait(false);try{localStorage.removeItem("med6-translate")}catch{}}}>إلغاء</button></div>:<><button className="simplify" onClick={()=>{try{localStorage.setItem("med6-translate","yes")}catch{};run()}}><Languages/>ترجم الشرح للعربي</button><small>مرة وحدة، حوالي ١٤٠ ميغابايت. بعدها تترجم الفقرات تلقائياً على جهازك.</small></>}
 {err&&<small role="alert"><TriangleAlert/>{err}</small>}
 </div>
}
