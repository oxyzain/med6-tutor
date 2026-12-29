import { mkdirSync, readFileSync, copyFileSync } from 'node:fs'
mkdirSync('dist',{recursive:true})
const files=Object.keys(JSON.parse(readFileSync('runtime.json','utf8')))
for(const file of [...files,'index.html','med6.js','med6.css'])copyFileSync(file,'dist/'+file)
