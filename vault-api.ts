const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}
const out=(status:number,value:object)=>new Response(JSON.stringify(value),{status,headers})
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,'0')).join('')
export async function handle(req:Request,db?:D1Database){
 const origin=req.headers.get("origin")
 if(origin==="https://oxyzain.github.io"){
 const cors={"Access-Control-Allow-Origin":origin,"Vary":"Origin","Access-Control-Allow-Methods":"POST, PUT, DELETE, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type, X-Classroom","Access-Control-Max-Age":"600"}
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors})
 const response=await serve(req,db)
 for(const [k,v] of Object.entries(cors))response.headers.set(k,v)
 return response
 }
 if(origin!==new URL(req.url).origin)return out(403,{})
 return serve(req,db)
}
async function serve(req:Request,db?:D1Database){
 if(!db)return out(503,{error:'offline'})
 if(!['POST','PUT','DELETE'].includes(req.method))return out(405,{})
 if(req.headers.get("x-classroom")!=="1"||!req.headers.get("content-type")?.startsWith("application/json"))return out(403,{})
 const key=req.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
 if(!key)return out(401,{})
 if(Number(req.headers.get('content-length'))>1470000)return out(413,{})
 const token=await hash("med6-cap-v1"+key)
 try{
 const data=await req.text()
 if(data.length>1470000)return out(413,{})
 const parsed=JSON.parse(data)
 if(!parsed||typeof parsed!=="object")return out(400,{})
 const {revision,sealed}=parsed
 if(req.method!=="POST"&&(!Number.isSafeInteger(revision)||revision<0))return out(400,{})
 if(req.method==="PUT"&&(typeof sealed!=="string"||sealed.length>1460000||sealed.length<48||!/^[A-Za-z0-9+/]+={0,2}$/.test(sealed)))return out(400,{})
 const now=Date.now()
 const creating=req.method==="PUT"&&revision===0
 const bucket=Math.floor(now/3600000)
 const ip=req.headers.get('CF-Connecting-IP')||'unavailable'
 const id=await hash([ip,bucket,creating?'add':req.method==='POST'?'open':'save'].join(':'))
 const limit=creating?48:1400
 const rate=await db.prepare("INSERT INTO bursts (id,n,until) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 WHERE n<? RETURNING n").bind(id,now+7200000,limit).first()
 if(!rate)return out(429,{})
 if(creating)await db.prepare('DELETE FROM bursts WHERE until < ?').bind(now).run()
 if(req.method==="POST"){
 const row=await db.prepare('SELECT revision,sealed FROM vaults WHERE token=?').bind(token).first<{revision:number,sealed:string}>()
 return row?out(200,row):out(404,{})
 }
 const action=req.method==="DELETE"?
 db.prepare('DELETE FROM vaults WHERE token=? AND revision=?').bind(token,revision):
 revision===0?db.prepare('INSERT OR IGNORE INTO vaults (token,revision,sealed,updated) VALUES(?,1,?,?)').bind(token,sealed,now):
 db.prepare('UPDATE vaults SET sealed=?,revision=revision+1,updated=? WHERE token=? AND revision=?').bind(sealed,now,token,revision)
 const result=await action.run()
 return result.meta.changes===1?out(200,{revision:revision+1}):out(409,{})
 }catch(e){return out(e instanceof SyntaxError?400:503,{})}
}
