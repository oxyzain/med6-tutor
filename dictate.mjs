import {pipeline,env} from "./transformers.mjs"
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

let model
self.onmessage=async ({data:{samples,lang}})=>{
 try{
 await loadRuntime()
 model??=await pipeline("automatic-speech-recognition","onnx-community/whisper-tiny",{
 revision:"ff4177021cc41f7db950912b73ea4fdf7d01d8e7",device:"wasm",dtype:"q8",
 progress_callback:p=>{if(p.status==="progress"&&p.total>4000000)postMessage({percent:Math.round(p.progress)})}})
 postMessage({decode:true})
 const r=await model(samples,{language:lang,task:"transcribe",max_new_tokens:95})
 postMessage({text:r.text.trim()})
 }catch{postMessage({error:true})}
}
