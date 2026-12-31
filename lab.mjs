// Assemble only the private static preview. Leave Pages and runtime.json unchanged.
import "./standalone.mjs"
import {readFileSync,writeFileSync,readdirSync,unlinkSync} from "node:fs"
import {join} from "node:path"
const path="dist/index.html",dir=process.env.MED6_CASE_AUDIO
const pattern=/^case-[a-f0-9]{64}\.wav$/
for(const name of readdirSync("dist"))if(pattern.test(name))unlinkSync(join("dist",name))
if(dir){
 const names=readdirSync(dir).filter(n=>pattern.test(n))
 if(names.length!==5)throw Error("Need the five verified exercise clips.")
 for(const name of names){
  const data=readFileSync(join(dir,name))
  if(data.length<1000||data.length>4000000||data.toString("ascii",0,4)!=="RIFF"||data.toString("ascii",8,12)!=="WAVE")
   throw Error("Invalid case recording")
  writeFileSync(join("dist",name),data)
 }
}
const sample=dir?'<meta name="med6-case" content="M1">\n':''
writeFileSync(path,readFileSync(path,"utf8").replace("<head>",'<head>\n'+sample+'<meta name="med6-lab" content="private">\n<meta name="robots" content="noindex,nofollow">'))
