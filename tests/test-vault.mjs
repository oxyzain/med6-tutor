// Loopback only. Use the shipped handler and SQL schema with Node's in-memory SQLite.
// Runs from the repository root. No access to student servers, disks or credentials.
import {createServer} from "node:http"
import {readFileSync} from "node:fs"
import {DatabaseSync} from "node:sqlite"
import {handle} from "../vault-api.ts"
const raw=new DatabaseSync(":memory:")
raw.exec(readFileSync("classroom.sql","utf8"))
const db={prepare(sql){return {bind(...args){return {
 first:async()=>raw.prepare(sql).get(...args),
 run:async()=>({meta:{changes:raw.prepare(sql).run(...args).changes}})
}}}}}
const assets=new Set([...Object.keys(JSON.parse(readFileSync("runtime.json","utf8"))),"index.html","med6.js","med6.css"])
const types={html:"text/html; charset=utf-8",js:"text/javascript",mjs:"text/javascript",css:"text/css",svg:"image/svg+xml",woff2:"font/woff2",mp3:"audio/mpeg"}
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1:"+server.address().port)
  if(url.pathname==="/api/vault"){
   const body=[]
   for await(const chunk of req)body.push(chunk)
   const response=await handle(new Request(url,{method:req.method,headers:req.headers,body:Buffer.concat(body)}),db)
   res.writeHead(response.status,Object.fromEntries(response.headers))
   res.end(new Uint8Array(await response.arrayBuffer()))
   return
  }
  const file=url.pathname.slice(1)||"index.html"
  if(req.method!=="GET"||!assets.has(file)){res.writeHead(404);res.end();return}
  res.writeHead(200,{"Content-Type":types[file.split(".").pop()]||"application/octet-stream","Cache-Control":"no-store"})
  res.end(readFileSync(file))
 }catch{res.writeHead(500);res.end()}
})
server.listen(0,"127.0.0.1",()=>console.log(server.address().port))
