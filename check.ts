import "./tests/board-check"
import "./tutor-integration-check"
import "./tutor-check"
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {starter,hydrate,pack,unpack,newKey,valid} from './shelf'
import {prepare,explain} from './prepare'
import {mark} from './practice'
import {handle} from './vault-api'
async function tests(){
 const raw=new DatabaseSync(":memory:")
 raw.exec(readFileSync("classroom.sql","utf8"))
 const db:any={prepare(sql:string){return {bind(...p:any[]){return {first:async()=>raw.prepare(sql).get(...p),run:async()=>({meta:{changes:raw.prepare(sql).run(...p).changes}})}}}}}
 const s=starter(),id=newKey(),other=newKey()
 assert(valid(id));assert.notEqual(id,other)
 const doc=prepare(['Learning\nPlanning is a helpful skill in the classroom. Tests are useful in the class.','المكتبة\nالمكتبة هي مكان الدراسة والمراجعة. تسهل القراءة عند تنظيمها.',''], 'Review.pdf')
 assert.equal(doc.book.steps.length,2)
 assert.equal(doc.book.steps[0].page,'1');assert.equal(doc.book.steps[1].page,'2')
 assert.deepEqual(doc.skipped,[3]);assert(explain(doc.book.steps[0]).parts.length)
 const big=prepare(Array(100).fill('Chapter Title\nIn order to learn this technique, follow the steps and read the instructions before you begin.'),'Big test')
 assert.equal(big.book.steps.length,100)
 s.rows.unshift(doc,big);s.active=doc.book.id
 const a=doc.book.steps[0]
 let day=30000
 for(const offset of [1,3,7,14,30]){
 Object.assign(doc.study,mark(doc.study,0,a.answer,2,a,false,a,day));assert.equal(doc.study.reviews![0].due,day+offset);day+=offset
 }
 doc.study.at=1;doc.study.notes[0]='private-measure'
 assert.deepEqual(hydrate(s),s)
 const sealed=await pack(s,id);assert(!sealed.includes('private-measure'));assert.deepEqual(await unpack(sealed,id),s)
 await assert.rejects(()=>unpack(sealed,other))
 const call=(method:string,revision=0,k=id,origin='https://class.example')=>handle(new Request("https://class.example/api/vault",{method,headers:{'Origin':origin,'X-Classroom':'1','Content-Type':'application/json','Authorization':'Bearer '+k.slice(0,64)},body:JSON.stringify({sealed,revision})}),db)
 assert.equal((await call("PUT",0,id,'https://elsewhere.example')).status,403)
 const preflight=await call("OPTIONS",0,id,"https://oxyzain.github.io")
 assert.equal(preflight.status,204)
 assert.equal(preflight.headers.get("Access-Control-Allow-Origin"),"https://oxyzain.github.io")
 assert.equal((await call("OPTIONS",0,id,"https://example.bad")).status,403)
 assert.equal((await call("PUT")).status,200)
 const checkExternal=await call("POST",0,id,"https://oxyzain.github.io")
 assert.equal(checkExternal.status,200)
 assert.equal(checkExternal.headers.get("Access-Control-Allow-Origin"),"https://oxyzain.github.io")
 assert.equal((await call("POST",0,other)).status,404)
 assert.equal((await call("POST",0,"invalid")).status,401)
 const res:any=await (await call("POST")).json()
 assert.deepEqual(await unpack(res.sealed,id),s);assert.equal(res.revision,1)
 assert.equal((await call("PUT",1)).status,200)
 assert.equal((await call("PUT",1)).status,409)
 assert.equal((await call("DELETE",1)).status,409)
 assert.equal((await call("DELETE",2)).status,200)
 assert.equal((await call("POST")).status,404)
 console.log('PASS lesson import, 2 languages, 100 pages, review progression, encryption, db roundtrip, access control, conflict, revocation')
}
tests().catch(e=>{console.error(e.message.slice(0,450),e.stack?.slice(-300));process.exit(1)})
