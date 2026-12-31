// Puter.js handles its official, user-initiated sign-in. For metered requests
// use the same API once: 2.6.5 SDK retries refusals and discards fallback:false.
import {freeMeter} from "./free-allowance"
import {modelId,providerId,requireZeroPrice} from "./puter-offer"

export type WebPuter={
 env:string, APIOrigin:string, defaultGUIOrigin:string,authToken?:string,
 auth:{isSignedIn:()=>boolean,signIn:(o:{attempt_temp_user_creation:false,request_auth:true})=>Promise<unknown>}
}
export function trustedWeb(api:WebPuter|undefined){
 if(!api||api.env!=="web"||api.APIOrigin!=="https://api.puter.com"||api.defaultGUIOrigin!=="https://puter.com"||
    typeof api.auth?.signIn!=="function"||typeof api.auth.isSignedIn!=="function")
  throw Error("ما تأكّدنا من نافذة Puter الرسمية. توقّف الربط.")
 return api
}
type DataPath="/whoami"|"/metering/usage"|"/metering/allCosts"|"/puterai/chat/models/details?provider=gemini"
type Send={interface:"puter-chat-completion"|"puter-tts",driver:"ai-chat"|"ai-tts",method:"complete"|"synthesize",args:Record<string,unknown>}
export function privateConnection(api:WebPuter,signal:AbortSignal){
 const signed=()=>{trustedWeb(api);return api.auth.isSignedIn()&&typeof api.authToken==="string"&&api.authToken.length>0}
 if(!signed())throw Error("نحتاج جلسة Puter صالحة.")
 const token=api.authToken!
 function same(){
  signal.throwIfAborted()
  if(!signed()||token!==api.authToken)throw Error("تغيّرت جلسة Puter. توقّفنا بدون إعادة.")
 }
 async function call(path:DataPath|"/drivers/call",driver?:Send){
  same()
  const timeout=new AbortController(),stop=()=>timeout.abort()
  signal.addEventListener("abort",stop,{once:true})
  const timer=setTimeout(stop,driver?145000:18000)
  try{
   const opts:RequestInit=driver?{
    method:"POST",headers:{"Content-Type":"text/plain;actually=json"},
    body:JSON.stringify({...driver,test_mode:false,auth_token:token})
   }:{headers:{Authorization:"Bearer "+token}}
   const response=await fetch("https://api.puter.com"+path,{...opts,
    credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:timeout.signal})
   same()
   if(!response.ok){
    const err=await response.json().catch(()=>null)
    throw {status:response.status,code:err?.code??err?.error?.code??err?.errorCode}
   }
   if(driver?.driver==="ai-tts"){
    const blob=await response.blob()
    same()
    if(!/^audio\//.test(blob.type)||blob.size>16*1024*1024)throw Error("توقّفنا لأنّ ملف التسجيل غير صالح.")
    return {src:URL.createObjectURL(blob)}
   }
   const data=await response.json()
   same()
   if(!data||typeof data!=="object"||data.error||data.success===false)throw {code:data?.error?.code??data?.code}
   return driver?data.result??data:data
  }finally{clearTimeout(timer);signal.removeEventListener("abort",stop)}
 }
 return {
  same,
  user:()=>call("/whoami"),
  meter:async()=>freeMeter((await call("/metering/usage")).allowanceInfo),
  rates:()=>call("/metering/allCosts"),
  quote:async()=>requireZeroPrice((await call("/puterai/chat/models/details?provider=gemini")).models),
  chat:(messages:{role:string,content:string}[],options:Record<string,unknown>)=>{
   const {signal:_,...params}=options
   return call("/drivers/call",{interface:"puter-chat-completion",driver:"ai-chat",method:"complete",
    args:{...params,messages,model:modelId,provider:providerId,fallback:false,refusalFallback:false,stream:false}})
  },
  record:(text:string,options:Record<string,unknown>)=>call("/drivers/call",
    {interface:"puter-tts",driver:"ai-tts",method:"synthesize",args:{text,...options}})
 }
}
