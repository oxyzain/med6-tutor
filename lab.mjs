// Assemble only the private static preview. Leave Pages and runtime.json unchanged.
import "./standalone.mjs"
import "./private-sdk.mjs"
import {readFileSync,writeFileSync,readdirSync,unlinkSync} from "node:fs"
import {join} from "node:path"
const path="dist/index.html"
const localVoice=new Set(["reader.mjs","engine.mjs","M1.json","M3.json","unicode_indexer.json"])
for(const name of readdirSync("dist")){
 if(/^prompt[1-6]\.pcm$/.test(name)||localVoice.has(name)||/^case-[a-f0-9]{64}\.wav$/.test(name))unlinkSync(join("dist",name))
}
// This document cannot control the dedicated Puter sign-in window.
const csp=["default-src 'self'","base-uri 'none'","object-src 'none'","form-action 'none'",
 "script-src 'self' 'wasm-unsafe-eval'","style-src 'self' 'unsafe-inline'","worker-src 'self' blob:",
 "media-src 'self' blob: data:","img-src 'self' data: blob:","frame-src 'none'",
 "connect-src 'self' blob: data: https://api.puter.com"].join("; ")
const page=readFileSync(path,"utf8")
 .replace("مكتبة للدروس والمراجعة بدون تسجيل.","تحضير المحاضرات بحساب Puter.")
 .replace('<meta charset="utf-8">','')
 .replace("<head>",'<head>\n<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">\n<meta name="med6-lab" content="private">\n<meta name="robots" content="noindex,nofollow">')
writeFileSync(path,page)
