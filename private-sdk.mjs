// Only loaded after explicit consent on the separate lab origin.
import {readFileSync,readdirSync,writeFileSync} from "node:fs"
import {createHash} from "node:crypto"
const source="node_modules/@heyputer/puter.js/"
const bundle=readFileSync(source+"dist/puter.cjs")
if(JSON.parse(readFileSync(source+"package.json")).version!=="2.6.5"||
 createHash("sha256").update(bundle).digest("hex")!=="0e5665b9fd76839e14a56a65dd10c78f43a8d556f51b48a66f67781419d04c2d")
 throw Error("Unexpected Puter.js build. Review the vendor build before updating.")
writeFileSync("dist/puter-2.6.5.js",bundle)
const notices=["Puter.js 2.6.5, Copyright 2024-present Puter Technologies Inc.\nUnmodified distribution from https://www.npmjs.com/package/@heyputer/puter.js/v/2.6.5",readFileSync("neural-LICENSE.txt","utf8")]
for(const n of ["@heyputer/kv.js","@socket.io/component-emitter","debug","engine.io-client","engine.io-parser","ms","path-browserify","postal-mime","socket.io-client","socket.io-parser","ws","xmlhttprequest-ssl"]){
 const dir="node_modules/"+n+"/",license=readdirSync(dir).find(x=>/^license(\.(txt|md))?$/i.test(x))
 if(!license)throw Error("Missing license for "+n)
 notices.push(n+"\n"+readFileSync(dir+license,"utf8"))
}
writeFileSync("dist/puter-NOTICE.txt",notices.join("\n\n"))
