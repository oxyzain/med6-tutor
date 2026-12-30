import {prepare} from "./prepare"
import {samples,noise} from "./tutor-samples"
import {narration} from "./speech"

for(const [name,pages] of Object.entries(samples)){
  const {book:{steps}}=prepare(pages,name)
  console.log(name, {
    pages:pages.length, steps:steps.length,
    noise:steps.flatMap(s=>[s.term,...s.points]).filter(p=>noise.test(p)).length,
    blankOnly:steps.filter(s=>s.question.split("\n").at(-1)?.trim()==="_____").length,
    cloze:steps.filter(s=>s.question.includes("_____")).length,
    clinical:steps.filter(s=>s.evidence?.kind==="clinical").length,
    relation:steps.filter(s=>s.evidence?.kind==="relation").length,
    narratedCues:steps.filter(s=>narration(s.explain).some(p=>p.cue)).length
  })
}
