// A hand-written listening and comprehension exercise. Never present these lines as model output.
import type {Step} from "./lesson"
import {sourceFor,validateTeaching} from "./teaching-plan"
export const casePages=[
 "Study sequence\nRemember the order of the observations.\nThe patient reports palpitations.\nNo syncope.",
 "Clinical findings\nThe patient reports chest pain.\nECG shows an irregular rhythm."
]
export const caseTitle="قراءة الحالة السريرية"
const discussion=[
 {
  lines:[
   ["رتّب القصة قبل ما تفكّر بالتشخيص. شنو موجود، وشنو منفي؟","دُكْتُورْ، لَحْظَةْ! تْرِيدْ تِشَخِّصْ، وَإِحْنَا بَعَدْنَا مَا سِمَعْنَا الْقِصَّةْ؟ خَلِّينَا نْرَتِّبْهَا سَوَهْ."],
   ["المريض حسّ بخفقان. هاي شكواه، وسبب الخفقان بعده مفتوح.","شِنُو حَسّ الْمَرِيضْ؟ حَسّ بِخَفَقَانْ. هَايْ شَكْوَاهْ، وَبَعْدْنَا مَا نَعْرِفْ السَّبَبْ."],
   ["دير بالك على No. المريض ما فقد وعيه. النفي يخصّ الإغماء وحده.","هَسَّهْ دِيرْ بَالَكْ. فَقَدْ وَعْيَهْ؟ لَا. الْخَفَقَانْ مَوْجُودْ، بَسْ الْإِغْمَاءْ مَا صَارْ."]
  ],
  simple:"غطّي آخر سطر. إذا سألتك عن الخفقان، الجواب إي. وإذا سألتك عن الإغماء، الجواب لا. رجّع السطر وشوف وين إجت كلمة No.",
  question:"Which history summary preserves the patient's report?",
  options:["Syncope without palpitations","Palpitations without syncope","Both palpitations and syncope"],
  answer:1,why:"الخفقان مذكور كشكوى. كلمة No سبقت syncope، فتنفي الإغماء وحده. إذا نقلتها للخفقان، تقلب القصة."
 },
 {
  lines:[
   ["ألم الصدر وصفه المريض بنفسه. خلي الشكوى بجهة ونتيجة التخطيط بجهة ثانية.","ضِيفْ وِيَّايْ شَكْوَى ثَانْيَةْ. الْمَرِيضْ يِشْتَكِي مِنْ أَلَمْ بِالصَّدْرْ. هَسَّهْ شِنُو طِلَعْ بِالْفَحْصْ؟"],
   ["تخطيط القلب بيّن عدم انتظام النَّظم. السطر ما يحدّد نوع اضطراب النَّظم. شنو الفرق بين الوصف والتشخيص؟","Electrocardiogram. تَخْطِيطْ الْقَلْبْ شِنُو بَيَّنْ؟ ضَرَبَاتْ الْقَلْبْ مَا بِيهَا انْتِظَامْ. نِعْرَفْ النَّوْعْ؟ لَا. عَدْنَا وَصْفْ، بَسْ مَا عَدْنَا تَشْخِيصْ."]
  ],
  simple:"اسأل نفسك، منين عرفنا كل معلومة؟ الألم من كلام المريض. عدم الانتظام من التخطيط. تحديد النوع يحتاج معلومات ما عدنا إيّاها بالسطر.",
  question:"Which observation came from the ECG rather than the patient's history?",
  options:["Chest pain","Palpitations","An irregular rhythm"],
  answer:2,why:"المريض وصف الألم والخفقان. أمّا عدم الانتظام فمذكور بنتيجة التخطيط، وما مذكور اسم اضطراب محدّد."
 }
]
export function exactCase(step:Step){
 return casePages.findIndex(p=>p===step.term+"\n"+step.passage)
}
export function localCaseStep(step:Step){
 const index=exactCase(step)
 if(index<0)return
 const {lines,...question}=discussion[index]
 const rows=sourceFor(step).rows.map(({id,quote},i)=>({id,quote,display:lines[i][0],speech:lines[i][1]}))
 return validateTeaching(step,JSON.stringify({...question,rows}))
}
export const matchesCase=(steps:Step[])=>steps.length===casePages.length&&steps.every((s,i)=>exactCase(s)===i)
export const packedCase=typeof document!=="undefined"&&document.querySelector('meta[name="med6-case"][content="M1"]')!==null
