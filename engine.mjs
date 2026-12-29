import * as ort from './ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
// Load the bundled runtime locally, verify its uncompressed contents before use.
let binaryReady
function loadRuntime(){
 if(binaryReady)return binaryReady
 return binaryReady=(async()=>{
  const result=await fetch(new URL("./ort-wasm-simd-threaded.wasm.bin",import.meta.url))
  if(!result.ok)throw Error("Runtime unavailable")
  const bytes=await new Response(result.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
  const sum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),c=>c.toString(16).padStart(2,"0")).join("")
  if(sum!=="71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4")throw Error("Incorrect runtime")
  ort.env.wasm.wasmBinary=new Uint8Array(bytes)
 })().catch(error=>{binaryReady=undefined;throw error})
}

ort.env.wasm.proxy=false
ort.env.logLevel="error"
const tensor=(data,dims=[data.length])=>new ort.Tensor('float32',data instanceof Float32Array?data:new Float32Array(data),dims)
const mask=len=>tensor(new Float32Array(len).fill(1),[1,1,len])
export const makeSession=async bytes=>{await loadRuntime();return ort.InferenceSession.create(bytes,{executionProviders:['wasm'],graphOptimizationLevel:"all",enableCpuMemArena:false,enableMemPattern:false})}
export function voice(style){
 const part=p=>tensor(p.data.flat(Infinity),p.dims)
 return {style_dp:part(style.style_dp),style_ttl:part(style.style_ttl)}
}
export const frequency=44100
export async function utter(sessions,table,style,part,steps=6){
 const [dp,enc,est,voc]=sessions,{style_dp,style_ttl}=style
 const lang=part.lang==="en"?"en":"ar"
 let t=part.text.normalize("NFKD").replace(/[<>]/g," ").replace(/\s+/g,' ').trim()
 if(!/[.!?؟]$/.test(t))t+="."
 const ids=Array.from('<'+lang+'>'+t+'</'+lang+'>',c=>table[c.codePointAt(0)]).filter(v=>v>=0)
 if(ids.length>450||ids.length<10)throw Error("length")
 const text_mask=mask(ids.length),text_ids=new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length])
 const {duration}=await dp.run({text_ids,text_mask,style_dp})
 const n=Math.floor(duration.data[0]*frequency/(lang==='en'?1.01:1.0))
 if(!(n>3000&&n<frequency*30))throw Error('duration')
 const {text_emb}=await enc.run({text_ids,text_mask,style_ttl})
 const length=Math.ceil(n/3072)
 const noise=new Float32Array(length*144)
 let seed=ids.reduce((v,k)=>Math.imul(v^k,16777619),2166136261)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)+.5)/4294967296
 for(let i=0;i<noise.length;i+=2){
 const r=Math.sqrt(-2*Math.log(rand())),a=2*Math.PI*rand()
 noise[i]=r*Math.sin(a);noise[i+1]=r*Math.cos(a)
 }
 const common={text_emb,text_mask,style_ttl,latent_mask:mask(length),total_step:tensor([steps])}
 let latent=tensor(noise,[1,144,length])
 for(let i=0;i<steps;i++)latent=(await est.run({...common,noisy_latent:latent,current_step:tensor([i])})).denoised_latent
 const {wav_tts}=await voc.run({latent})
 const samples=wav_tts.data.slice(0,n)
 let peak=0
 for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]))
 if(!(peak>.005))throw Error("silence")
 const gain=Math.min(.88/peak,2.2)
 for(let i=0;i<samples.length;i++)samples[i]*=gain*Math.min(i/200,1,(n-i)/400)
 return samples
}
