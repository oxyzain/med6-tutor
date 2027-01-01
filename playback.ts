// Keep timing outside the lesson, vault, ink and transcript data.
export function resumeKey(storage:string,simple:boolean){
 return "med6-playback-v1:"+storage+(simple?":simple":":full")
}
export function resumeTime(raw:string|null,duration:number){
 if(!raw||!Number.isFinite(duration)||duration<=0)return 0
 try{
  const v=JSON.parse(raw)
  if(!Number.isFinite(v?.duration)||Math.abs(v.duration-duration)>.2)return 0
  return Number.isFinite(v?.second)&&v.second>0&&v.second<duration-.15?v.second:0
 }catch{return 0}
}
export function cueIndex(starts:number[],time:number,duration:number){
 if(time<0||time>=duration||!Number.isFinite(time)||!Number.isFinite(duration))return -1
 let at=-1
 for(let i=0;i<starts.length;i++){
  if(!Number.isFinite(starts[i])||starts[i]<0||starts[i]>=duration||
    (i===0?starts[i]!==0:starts[i]<=starts[i-1]))return -1
  // Browsers truncate fractional seeks to their media clock. Tolerate a single millisecond.
  if(time+.001>=starts[i])at=i
 }
 return at
}

// Recorded explanations do not always mention all three facts. Each cue maps
// to a board row. The simplified examples can focus on a single row.
const originalCues=[
 [[0,0],[5.8,1],[8.4,2]], [[0,0],[9.3,1],[17.3,2]],
 [[0,0],[3.8,1],[8.2,2],[13.6,1]], [[0,0],[5.3,1],[9.1,2]],
 [[0,0],[8.1,1],[14.2,2]], [[0,0],[8.5,1],[14.5,2]],
 [[0,0],[11,1],[17,2]], [[0,0],[7.5,1],[15.1,2]]
]
const simplifiedCues=[
 [[0,0],[7.6,1],[11.7,2]], [[0,2]],
 [[0,0],[3.65,1],[5.45,2]], [[0,0],[8.15,2]],
 [[0,0],[2.9,1],[3.9,2],[5.15,0],[7.55,1],[9.55,2]],
 [[0,0],[3.5,1],[7.4,0],[10.3,1]],
 [[0,0],[2.3,1],[5.0,2],[8.3,1]], [[0,1]]
]
export function boardTiming(at:number,simple:boolean,recordedStarts:number[],duration:number,isDemo:boolean){
 const times=isDemo?(simple?simplifiedCues:originalCues)[at]:undefined
 const rows=times??recordedStarts.map((v,i)=>[v,i])
 const starts=rows.map(([time])=>time)
 const points=rows.map(([,point])=>point)
 if(cueIndex(starts,0,duration)<0)return {starts:[],points:[],links:[]}
 const links=rows.filter(([,point],i)=>points.indexOf(point)===i).sort((a,b)=>a[1]-b[1])
 return {starts,points,links}
}
