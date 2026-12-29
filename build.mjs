import { build } from 'esbuild'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const assets = JSON.parse(readFileSync('runtime.json','utf8'))
for(const [file, expected] of Object.entries(assets)){
  if(!existsSync(file) || createHash('sha256').update(readFileSync(file)).digest('hex')!==expected)
    throw Error('Missing or modified asset: '+file)
}
await build({
  entryPoints:['client.tsx'],bundle:true,minify:true,legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'},jsx:'automatic',
  external:['*.woff2'],outfile:'med6.js',target:'es2022',logLevel:'info'
})
