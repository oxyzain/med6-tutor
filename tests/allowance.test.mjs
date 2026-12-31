import {test} from "node:test"
import assert from "node:assert/strict"
import {build} from "esbuild"
const bundle=await build({stdin:{contents:'export * from "./private-puter";export * from "./free-allowance"',resolveDir:process.cwd()},platform:"node",format:"esm",bundle:true,write:false})
const {freeMeter,requireSpeechBudget,privateConnection}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"))
const info={remaining:50000000,monthUsageAllowance:50000000,addons:{}}
const rate={usageType:"gemini:gemini-3.8-flash-tts:tts",source:"driver:aiTts/gemini",unit:"token",registry:"driver",registryKey:"ai-tts",ucentsInputPerToken:100,ucentsOutputAudioPerToken:1800}
test("account report must explicitly identify an empty purchase pool",()=>{
 assert.equal(freeMeter(info).remaining,50000000)
 assert.doesNotThrow(()=>freeMeter({...info,addons:{purchasedCredits:2,consumedPurchaseCredits:2}}))
 for(const addons of [null,undefined,[],{purchasedCredits:1},{purchasedCredits:"0"},{purchasedCredits:1,consumedPurchaseCredits:2},{overdrawn:1},{overdrawn:-1},{purchasedStorage:1},{unknown:0}]){
  assert.throws(()=>freeMeter({...info,addons}))
 }
 for(const patch of [{remaining:0},{remaining:NaN},{remaining:Infinity},{remaining:50000001},{unit:"other"}])assert.throws(()=>freeMeter({...info,...patch}))
})
test("full audio hold, no guessed conversion or stale-price fallback",()=>{
 const budget=(patch={},costs=[rate])=>requireSpeechBudget(freeMeter({...info,...patch}),{costs})
 assert.equal(budget(),30310400)
 for(const costs of [[],[rate,rate],[{...rate,unit:"unknown"}],[{...rate,ucentsOutputAudioPerToken:0}],[{...rate,ucentsOutputAudioPerToken:4000}],[{...rate,unknown:1}]])assert.throws(()=>budget({},costs))
 for(const patch of [{remaining:30310400},{remaining:29999999},{unit:"credits"}])assert.throws(()=>budget(patch))
})
test("one driver attempt per approved command, fixed destinations and refusal flags",async(t)=>{
 const account={APIOrigin:"https://api.puter.com",defaultGUIOrigin:"https://puter.com",env:"web",authToken:"fixture",auth:{isSignedIn:()=>true,signIn:()=>assert.fail()}}
 const controller=new AbortController()
 const api=privateConnection(account,controller.signal)
 let requests=0
 const old=globalThis.fetch
 t.after(()=>{globalThis.fetch=old})
 for(const status of [401,402,403,429,503]){
  globalThis.fetch=async (url,options)=>{
   assert.equal(url,"https://api.puter.com/drivers/call")
   assert.equal(options.redirect,"error")
   assert.equal(options.credentials,"omit")
   assert.equal(options.referrerPolicy,"no-referrer")
   assert.equal(options.cache,"no-store")
   const {args,driver}=JSON.parse(options.body)
   assert.equal(driver,"ai-chat")
   assert.equal(args.model,"gemma-4-31b-it")
   assert.equal(args.provider,"gemini")
   assert.equal(args.fallback,false)
   assert.equal(args.refusalFallback,false)
   assert.equal(args.stream,false)
   requests++
   return Response.json({error:{}},{status})
  }
  await assert.rejects(api.chat([],{fallback:true}),err=>err.status===status)
 }
 assert.equal(requests,5)
 account.authToken="other"
 await assert.rejects(api.chat([],{}))
 account.authToken="fixture"
 controller.abort()
 await assert.rejects(api.chat([],{}))
 assert.equal(requests,5)
})
