// Assemble only the private static preview. Leave Pages and runtime.json unchanged.
import "./standalone.mjs"
import {readFileSync,writeFileSync,readdirSync,unlinkSync} from "node:fs"
import {join} from "node:path"
const path="dist/index.html"
const localVoice=new Set(["reader.mjs","engine.mjs","M1.json","M3.json","unicode_indexer.json"])
for(const name of readdirSync("dist")){
 if(localVoice.has(name)||/^case-[a-f0-9]{64}\.wav$/.test(name))unlinkSync(join("dist",name))
}
const page=readFileSync(path,"utf8")
 .replace("مكتبة للدروس والمراجعة بدون تسجيل.","تحضير المحاضرات بحساب Puter.")
 .replace("<head>",'<head>\n<meta name="med6-lab" content="private">\n<meta name="robots" content="noindex,nofollow">')
writeFileSync(path,page)
