import {env,pipeline} from "./transformers.mjs"
env.allowLocalModels=false
env.backends.onnx.wasm.wasmPaths=new URL("./",import.meta.url).href
env.backends.onnx.wasm.numThreads=1
// Load the bundled runtime locally, verify its uncompressed contents before use.
let binaryReady
function loadRuntime(){
 if(binaryReady)return binaryReady
 return binaryReady=(async()=>{
  const result=await fetch(new URL("./ort-wasm-simd-threaded.jsep.wasm.bin",import.meta.url))
  if(!result.ok)throw Error("Runtime unavailable")
  const bytes=await new Response(result.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
  const sum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),c=>c.toString(16).padStart(2,"0")).join("")
  if(sum!=="c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39")throw Error("Incorrect runtime")
  env.backends.onnx.wasm.wasmBinary=new Uint8Array(bytes)
 })().catch(error=>{binaryReady=undefined;throw error})
}

let model,queue=Promise.resolve(),last
self.onmessage=({data:{id,lines}})=>{
 last=id
 queue=queue.then(async()=>{
 await loadRuntime()
 if(!model)model=await pipeline("translation","Xenova/opus-mt-en-ar",{device:"wasm",dtype:"q8",revision:"034a684356c19021a187cda4d7f823298b913921",
 progress_callback:v=>{if(v.status==="progress"&&v.total>4000000)postMessage({id:last,progress:Math.round(v.progress)})}})
 if(id!==last)return
 const result=[]
 for(const l of lines){
 if(last!==id)return
 if(!/[a-z]{3}/i.test(l)){result.push(l);continue}
 const r=await model(l,{max_new_tokens:140,do_sample:false})
 result.push(r[0].translation_text)
 }
 postMessage({id,result})
 }).catch(()=>{model=undefined;postMessage({id,fail:true})})
}
