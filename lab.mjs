// Assemble the private static preview without changing Pages or its runtime manifest.
import "./standalone.mjs"
import {readFileSync,writeFileSync} from "node:fs"
const path="dist/index.html"
writeFileSync(path,readFileSync(path,"utf8").replace("<head>",'<head>\n<meta name="med6-lab" content="private">\n<meta name="robots" content="noindex,nofollow">'))
