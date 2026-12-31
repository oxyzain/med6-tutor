import {clip,concepts} from "./concepts"
import type {Step} from "./lesson"

// The private preparation dialog needs only the source, never a provisional lesson.
export type SourceStep=Pick<Step,"term"|"title"|"points"|"page"|"passage"|"layout"|"enhanced"|"evidence">
export type LectureSource={title:string,steps:SourceStep[],skipped?:number[]}
export function lectureSource(pages:string[],filename:string):LectureSource{
 const title=clip(filename.replace(/\.(pdf|txt|md|docx|pptx|jpe?g|png|webp)$/i,"").trim(),104)
 const {units,skipped}=concepts(pages,title)
 const steps=units.map(({term,page,rows,layout}):SourceStep=>({
  title:term,term,page,layout,enhanced:true,points:rows.map(r=>clip(r.text,160)),
  passage:rows.map(r=>r.text).join("\n"),
  evidence:{lines:rows.map(r=>r.line),focus:0,kind:"self"}
 }))
 return {title:title||steps[0].term,steps,skipped}
}
