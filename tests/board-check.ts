import assert from "node:assert/strict"
import {resumeKey,resumeTime,cueIndex} from "../playback"
import {cues} from "../doctor"
import {readFileSync} from "node:fs"
const storage="ink4-local-migraine-0"
assert.notEqual(resumeKey(storage,false),resumeKey(storage,true))
assert.notEqual(resumeKey(storage,false),resumeKey("ink4-other-migraine-0",false))
assert.equal(resumeTime(JSON.stringify({second:7.3,duration:16}),16),7.3)
for(const invalid of [null,"", "x","{}",'{"second":"7","duration":16}',...[-1,0,15.98,16,999].map(second=>JSON.stringify({second,duration:16}))])
 assert.equal(resumeTime(invalid,16),0)
assert.equal(resumeTime(JSON.stringify({second:4,duration:17}),16),0)
for(const bad of [[1],[0,0],[0,5,2],[0,Infinity],[0,9]])assert.equal(cueIndex(bad,1,9),-1)
assert.equal(cueIndex([0,3,6],5.99,9),1)
assert.equal(cueIndex([0,5.18116666,10.36],5.181166,15.5435),1)
assert.equal(cueIndex([0,5,10],5,NaN),-1)
assert.equal(cueIndex([0,3,6],9,9),-1)
const data=JSON.parse(readFileSync("runtime.json","utf8"))
assert.equal(Object.keys(data).filter(x=>x.startsWith("doctor-")).length,16)
for(let i=0;i<8;i++)for(const variant of ["h","e"]){
 const name="doctor-"+variant+(i+1)+".mp3"
 const timing=cues(name,i,30)
 assert.equal(timing.length,3)
 for(const [j,start] of timing.entries())assert.equal(cueIndex(timing,start,30),j)
}
console.log("PASS playback offsets, variants, scope, invalid entries, cue boundaries")
import {boardTiming} from "../playback"
import {execFileSync} from "node:child_process"
// Cue changes on a phrase boundary, even if a browser truncates the seek.
for(let at=0;at<8;at++)for(const simple of [false,true]){
 const file="doctor-"+(simple?"e":"h")+(at+1)+".mp3"
 const duration=process.env.MED6_AUDIO_TIMING==="1"?Number(execFileSync("ffprobe",["-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",file])):30
 const plan=boardTiming(at,simple,[],duration,true)
 assert(plan.links.length>0)
 assert.equal(new Set(plan.links.map(pair=>pair[1])).size,plan.links.length)
 assert(plan.points.every(i=>i>=0&&i<3))
 for(const [time,i] of plan.links)assert.equal(plan.points[cueIndex(plan.starts,Math.floor(time*1000)/1000,duration)],i)
}
assert.deepEqual(boardTiming(7,true,[],16,true).points,[1])
assert.deepEqual(boardTiming(4,false,[0,2.53,8.317],11,false).starts,[0,2.53,8.317])
console.log("PASS cue-to-row maps for 16 originals and generated segment boundaries")
