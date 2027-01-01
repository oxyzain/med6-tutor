// Offline ordering checks. Never contact Puter or use account data here.
import {test} from "node:test"
import assert from "node:assert/strict"
import {build} from "esbuild"

const buildResult=await build({
 entryPoints:["puter.ts"],write:false,bundle:true,format:"esm",platform:"node",
 banner:{js:'const document={querySelector:name=>name===\'meta[name="med6-lab"]\'?{}:null}'}
})
const {puterSession}=await import("data:text/javascript;base64,"+Buffer.from(buildResult.outputFiles[0].contents).toString("base64"))
function setup(t,signIn){
 const events=[]
 const api={env:"web",APIOrigin:"https://api.puter.com",defaultGUIOrigin:"https://puter.com",
  auth:{isSignedIn:()=>!!api.authToken,signIn:async options=>{
   events.push("login")
   assert.deepEqual(options,{attempt_temp_user_creation:false,request_auth:true})
   await signIn()
   api.authToken="test-only"
  }}}
 const previous=globalThis.fetch
 globalThis.fetch=async url=>{
  events.push(new URL(url).pathname)
  if(url==="https://api.puter.com/whoami")
   return Response.json({uuid:"test",is_temp:false,subscribed:false})
  if(url==="https://api.puter.com/metering/usage")
   return Response.json({allowanceInfo:{remaining:5,monthUsageAllowance:5,addons:{purchasedCredits:1}}})
  throw Error("Unexpected request")
 }
 t.after(()=>{globalThis.fetch=previous})
 const ctrl=new AbortController()
 return {events,ctrl,api,run:(approved=true)=>puterSession(api,ctrl.signal,approved,false,stage=>events.push(stage))}
}
test("no login before approval and no account checks after a closed popup",async t=>{
 const {run,events}=setup(t,async()=>{throw {error:"auth_window_closed"}})
 await assert.rejects(run(false),/موافقتك/)
 assert.deepEqual(events,[])
 await assert.rejects(run(),/تسجيل الدخول/)
 assert.deepEqual(events,["popup","login"])
})
test("late popup return after cancellation cannot start the allowance check",async t=>{
 let finish
 const pending=new Promise(resolve=>{finish=resolve})
 const {run,events,ctrl}=setup(t,()=>pending)
 const result=run()
 assert.deepEqual(events,["popup","login"])
 ctrl.abort()
 finish()
 await assert.rejects(result,{name:"AbortError"})
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(events,["popup","login"])
})
test("check the account only after sign-in and stop before any content when credit is present",async t=>{
 const {run,events}=setup(t,async()=>{})
 await assert.rejects(run(),/رصيد/)
 assert.deepEqual(events,["popup","login","account","/whoami","/metering/usage"])
})
test("existing sessions still require the meter and never trigger a fresh popup automatically",async t=>{
 const {run,events,api}=setup(t,async()=>assert.fail())
 api.authToken="test-only"
 await assert.rejects(run(),/رصيد/)
 assert.deepEqual(events,["account","/whoami","/metering/usage"])
})
