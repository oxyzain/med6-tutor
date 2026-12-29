// Student study reader. Only fixed model resources are fetched. No study text is uploaded.
import {makeSession,voice,utter} from "./engine.mjs"
const revision="95618f5d61cef4923c3b802a332fd603723718f7"
const root="https://huggingface.co/askurios8/supertonic-3-int8/resolve/"+revision+"/onnx/"
const manifest=[
 ["duration_predictor",3700147,"c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db"],
 ["text_encoder",9734378,"67b0975e50689f599a7834255d53a7cfd72a9f028b0f56e0040ba7dc5007d9cf"],
 ["vector_estimator",65769855,"f903a5ed046bb92cf1e557393623d7e709b527d338b042cc0bf9bce417185e5a"],
 ["vocoder",25820373,"ab337d1a10ed54c24cb42e0ea9be3733603149517fa0a8f54d07ef816cb766df"]
]
const total=manifest.reduce((sum,x)=>sum+x[1],0)
let loaded=0,percent=-1,ready=false,table,styles={},queue=Promise.resolve(),current=0
const sessions=[]
function progress(count){
 loaded+=count
 const value=Math.min(99,Math.floor(loaded*100/total))
 if(value!==percent){percent=value;postMessage({percent})}
}
async function model(cache,[name,length,sha]){
 const url=root+name+".onnx"
 const key=new URL("./cache-"+sha,import.meta.url)
 async function verify(data){
 if(data.byteLength!==length)return false
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",data))
 return Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("")===sha
 }
 const hit=await cache?.match(key).catch(()=>null)
 if(hit){
 const b=await hit.arrayBuffer()
 if(await verify(b)){progress(length);return new Uint8Array(b)}
 await cache.delete(key).catch(()=>{})
 }
 const res=await fetch(url,{referrerPolicy:"no-referrer",credentials:"omit",signal:AbortSignal.timeout(180000)})
 if(!res.ok||!res.body)throw Error("network")
 const buf=new Uint8Array(length),reader=res.body.getReader()
 let size=0
 while(true){
 const {done,value}=await reader.read()
 if(done)break
 buf.set(value,size);size+=value.byteLength;progress(value.byteLength)
 }
 if(size!==length||!await verify(buf))throw Error("checksum")
 if(cache)await cache.put(key,new Response(buf)).catch(()=>{})
 return buf
}
async function load(){
 const json=async file=>(await fetch(new URL(file,import.meta.url))).json()
 const cache=await self.caches?.open("med6-speech-v4").catch(()=>null)
 table=await json("unicode_indexer.json")
 for(const id of ["M1","M3"])styles[id]=voice(await json(id+".json"))
 for(const row of manifest)sessions.push(await makeSession(await model(cache,row)))
 ready=true
 postMessage({ready:true})
}
async function generatePart(part,style){
 if(part.cue>=1&&part.cue<=6&&Number.isInteger(part.cue)){
 try{
 const res=await fetch(new URL("./prompt"+part.cue+".pcm",import.meta.url))
 if(!res.ok)throw Error()
 const raw=new Int16Array(await res.arrayBuffer())
 const data=new Float32Array(raw.length*2)
 for(let j=0;j<raw.length;j++){
 data[j*2]=raw[j]/32768
 data[j*2+1]=(raw[j]+(raw[j+1]||0))/65536
 }
 return data
 }catch{}
 }
 return utter(sessions,table,style,part,4)
}
self.onmessage=({data:m})=>{
 current=m.id
 if(m.cancel)return
 queue=queue.then(async()=>{
 if(!ready)await load()
 if(!m.parts)return
 for(let index=0;index<m.parts.length;index++){
 if(current!==m.id)return
 const samples=await generatePart(m.parts[index],styles[m.style]||styles.M1)
 if(current!==m.id)return
 postMessage({id:m.id,index,samples},[samples.buffer])
 }
 }).catch(()=>postMessage({id:m.id,fail:true,loaded:ready}))
}
