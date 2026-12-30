import type {Step} from "./lesson"
import {GitFork,ArrowDown,Columns2} from "lucide-react"
export default function MapBoard({step,stage=-1,layout=step.layout||"map"}:{step:Step,stage?:number,layout?:Step["layout"]}){
 const Icon=layout==="map"?GitFork:layout==="sequence"?ArrowDown:Columns2
 return <div className={"sketch "+layout} dir="ltr" aria-label={step.term}>
 <div className="diagramCore"><Icon/><strong dir="auto">{step.term}</strong></div>
 <div className="diagramRows" style={{"--points":step.points.length} as React.CSSProperties}>{step.points.map((p,i)=><div key={i} className={"diagramRow "+(stage===i?"lit":stage>=0&&stage<i?"later":"")}>
 {layout==="map"&&<svg className="branch" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={"M0 "+(step.points.length*50-i*100)+" C55 "+(step.points.length*50-i*100)+" 45 50 100 50"} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth="2.6"/></svg>}
 <span>{i+1}</span><b dir="auto">{p}</b></div>)}</div></div>
}
