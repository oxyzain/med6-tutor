import {splitLectureText} from "./lecture"
type OCR={recognize:(x:HTMLCanvasElement|File)=>Promise<{data:{text:string}}>,terminate:()=>Promise<void>}
type OCRLib={createWorker:(langs:string[],mode:number,opt:object)=>Promise<OCR>}
type Zip={unzipSync:(data:Uint8Array,opt:{filter:(item:{name:string,originalSize:number})=>boolean})=>Record<string,Uint8Array>}
const abort=(signal:AbortSignal)=>{if(signal.aborted)throw Error("أُلغيت القراءة.")}
function limit<T>(job:Promise<T>,signal:AbortSignal,ms=90000){
 return new Promise<T>((resolve,reject)=>{
 const cancel=()=>reject(Error("توقّفت القراءة. جرّب صفحة أوضح."))
 const timer=setTimeout(cancel,ms)
 signal.addEventListener("abort",cancel,{once:true})
 job.then(resolve,reject).finally(()=>{clearTimeout(timer);signal.removeEventListener("abort",cancel)})
 })
}
async function makeReader(signal:AbortSignal){
 const path=new URL("./", document.baseURI).href
 const host=window as unknown as {Tesseract?:OCRLib}
 if(!host.Tesseract)await limit(new Promise<void>((ok,fail)=>{
 const script=document.createElement("script");script.src=path+"tesseract.min.js";script.onload=()=>ok();script.onerror=fail;document.head.appendChild(script)
 }),signal)
 abort(signal)
 let failure:(e:unknown)=>void=()=>{}
 const died=new Promise<never>((_,fail)=>{failure=fail})
 const init=host.Tesseract!.createWorker(["eng","ara"],1,{workerPath:path+"ocr-worker.min.js",corePath:path+"tesseract-core-lstm.wasm.js",langPath:path.slice(0,-1),gzip:false,workerBlobURL:false,cacheMethod:"none",errorHandler:failure})
 try{return await limit(Promise.race([init,died]),signal)}catch(e){init.then(w=>w.terminate()).catch(()=>{});throw e}
}
type Reader=Zip&{pdf:any}
let reader:Promise<Reader>|undefined
function openReader(){
 if(!reader)reader=new Promise<Reader>((ok,fail)=>{
 const script=document.createElement("script");script.type="module";script.src="./loader.mjs"
 const error=()=>{reader=undefined;script.remove();fail(Error("تعذر تحميل قارئ الملفات."))}
 script.onerror=error;script.onload=()=>{const r=(window as unknown as {Med6Reader?:Reader}).Med6Reader;if(r)ok(r);else error()}
 document.head.appendChild(script)
 })
 return reader
}
async function office(data:Uint8Array,doc:boolean){
 const zip=await openReader()
 let size=0
 const xml=zip.unzipSync(data,{filter:item=>{
 if(!(doc?item.name==="word/document.xml":/^ppt\/slides\/slide\d+\.xml$/.test(item.name)))return false
 size+=item.originalSize;if(size>24000000)throw Error("حجم النص كبير.")
 return true
 }})
 const list:string[]=[]
 const decoder=new TextDecoder()
 for(const name of Object.keys(xml).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}))){
 const dom=new DOMParser().parseFromString(decoder.decode(xml[name]),"application/xml")
 const lines:string[]=[]
 for(const p of Array.from(dom.getElementsByTagNameNS("*","p"))){
 if(!doc){
   const shape=p.closest("sp")
   const kind=shape?.getElementsByTagNameNS("*","ph")[0]?.getAttribute("type")
   if(kind==="sldNum"||kind==="ftr"||kind==="dt")continue
 }
 if(doc&&(p.getElementsByTagNameNS("*","lastRenderedPageBreak").length||Array.from(p.getElementsByTagNameNS("*","br")).some(b=>b.getAttribute("w:type")==="page"))&&lines.length)list.push(lines.splice(0).join("\n"))
 const line=Array.from(p.getElementsByTagNameNS("*","t")).map(t=>t.textContent).join("").trim()
 if(line)lines.push(line)
 }
 list.push(lines.join("\n"))
 }
 return list
}
type PdfWord={str?:string,hasEOL?:boolean,transform?:number[],height?:number}
export function pdfText(items:PdfWord[]){
 const rows:string[]=[]
 let line="",y:number|undefined
 for(const item of items){
   const top=item.transform?.[5]
   if(top!=null&&y!=null&&Math.abs(top-y)>Math.max(2,(item.height||10)*.65)){
     if(line.trim())rows.push(line.trim())
     line=""
   }
   if(item.str)line+=item.str+" "
   if(item.hasEOL){if(line.trim())rows.push(line.trim());line=""}
   if(top!=null)y=top
 }
 if(line.trim())rows.push(line.trim())
 return rows.join("\n")
}
export async function readLecture(file:File,progress:(s:string)=>void,signal:AbortSignal){
 if(file.size>40*1024*1024)throw Error("الحد ٤٠ ميغابايت لكل ملف.")
 const ext=file.name.toLowerCase().split(".").at(-1)
 const list:string[]=[]
 let worker:OCR|undefined
 async function scan(x:File|HTMLCanvasElement){
 abort(signal)
 worker??=await makeReader(signal)
 return (await limit(worker.recognize(x),signal)).data.text.trim()
 }
 try{
 if(/^(jpe?g|png|webp)$/i.test(ext||"")){
 progress("أقرأ الصورة على جهازك…")
 const pic=await createImageBitmap(file),canvas=document.createElement("canvas")
 const scale=Math.min(2,2100/Math.max(pic.width,pic.height));canvas.width=pic.width*scale;canvas.height=pic.height*scale
 const ctx=canvas.getContext("2d")!;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 list.push(await scan(canvas))
 }else if(ext==="pptx"||ext==="docx")list.push(...await office(new Uint8Array(await file.arrayBuffer()),ext==="docx"))
 else if(ext==="pdf"){
 const {pdf}=await openReader()
 pdf.GlobalWorkerOptions.workerSrc="./pdf.worker.min.mjs"
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true})
 try{
 const doc=await task.promise
 if(doc.numPages>250)throw Error("اقسم الملف إلى أجزاء بحد أقصى ٢٥٠ صفحة.")
 for(let i=1;i<=doc.numPages;i++){
 abort(signal);progress("قراءة صفحة "+i+" من "+doc.numPages)
 const p=await doc.getPage(i),data=await p.getTextContent()
 let text=pdfText(data.items)
 if(text.replace(/\s/g,"").length<55){
 progress("قراءة صورة الصفحة "+i+" من "+doc.numPages)
 const view=p.getViewport({scale:1}),canvas=document.createElement("canvas")
 const v=p.getViewport({scale:Math.min(3,1900/Math.max(view.width,view.height))})
 canvas.width=v.width;canvas.height=v.height
 try{
 await p.render({canvas,canvasContext:canvas.getContext("2d"),viewport:v}).promise
 const ocr=await scan(canvas);if(ocr.length>text.length)text=ocr
 }catch{abort(signal);if(!worker)throw Error("تعذّرت قراءة الصور. راجع الملف أو الصق النص.")}
 canvas.width=canvas.height=0
 }
 p.cleanup();list.push(text)
 }
 }finally{await task.destroy()}
 }else if(ext==="md"||ext==="txt")list.push(...splitLectureText(await file.text()))
 else throw Error("الصيغة غير مدعومة.")
 abort(signal)
 if(!list.length||list.every(t=>!t.trim()))throw Error("ما لگيت نص مقروء. جرّب تصدير السلايدات كملف PDF أو ارفع صورة أوضح.")
 if(list.length>250||list.join("").length>650000)throw Error("الملف أكبر من حدود الدرس. اقسمه وجرب مرة ثانية.")
 return list
 }finally{await worker?.terminate()}
}
