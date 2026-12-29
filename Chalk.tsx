import {Activity,Footprints,Clock3,HeartPulse,PersonStanding,Eye,Zap,Brain,Stethoscope,ShieldCheck,CalendarDays,Volume2,Flag,Orbit,Sun,AudioLines,TriangleAlert,Pill,ShieldPlus,BookOpen} from "lucide-react";
import type { Step } from "./lesson";
const ink="#18385c", blue="#3061b2",red="#cf4f48",green="#0e8274",purple="#7752ac";
export const cueTimes=[[0,7.9,10.9],[0,5.3,10.6],[0,5.75,11.6],[0,5.8,10.05],[0,5.3,8.6],[0,6.1,11.45],[0,5.4,9.95],[0,6.85,12.0]];
export const durations=[15.55,15.92,16.2,15.95,14.62,18.5,17.44,17.46];
function Head({pathway=false}:{pathway?:boolean}){
 return <g fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
 <path d="M60 308 Q110 305 122 279 L119 249 Q69 257 67 237 L66 221 Q52 216 63 206 Q48 200 58 192 L58 183 L36 179 Q30 175 35 167 L60 133 Q52 95 76 53 Q106 0 179 7 C259 12 283 84 261 139 C246 175 214 190 226 263 Q230 282 285 297" fill="#fdf6f1"/>
 <path d="M62 309 Q149 290 123 249 Q151 246 176 220 Q151 264 171 300 L82 312 M261 149 C225 177 211 238 228 267 Q205 260 195 220 Q197 195 219 177Z" stroke="none" fill="#f6dfd4"/>
 <path d="M59 308Q113 302 122 279L119 249 Q148 246 167 225 M224 250Q223 282 285 297 M63 128Q80 121 99 137 M68 145 q15 12 28 1 M73 148l-5 4M60 180Q68 174 72 181 M59 205Q74 205 82 201 M166 167C180 139 211 154 197 188 Q190 205 177 201 M179 169Q194 162 187 178L181 185" />
 <path d="M89 115 Q66 104 83 80 Q76 63 97 53 Q100 32 128 31 Q142 16 165 26 Q188 14 204 34 Q231 30 237 55 Q260 63 250 87 Q264 105 240 125 Q235 143 209 138 Q182 143 166 126 Q139 139 124 119 Q102 131 89 115Z" fill="#f9bdad" stroke="#ad5550"/>
 <g stroke="#af5a55" strokeWidth="2.7">
 <path d="M82 79Q105 63 112 84C114 67 126 74 130 62Q132 53 124 49 M95 53Q117 46 115 61 M120 119Q105 99 125 90 T144 103Q151 122 169 113 M127 31Q147 30 145 49T157 72Q141 70 137 86 M204 34Q184 36 193 54T186 75Q176 84 176 62T162 50 M167 25Q159 34 165 39 M237 55Q212 45 209 65 Q207 80 194 89 M250 87Q231 78 224 96 T199 103Q174 89 167 107 M165 125Q186 124 185 108 M240 124Q231 112 223 121 T201 118 M84 99Q95 86 100 103 M226 72Q239 70 238 80 M156 72Q172 83 155 94"/>
 </g>
 <path d="M207 138Q229 143 237 136Q236 154 222 159Q216 164 203 160L191 143" fill="#f2ac9e" stroke="#aa5954"/>
 <path d="M201 146l26 2M204 152l18 3" stroke="#aa5954" strokeWidth="2.2"/>
 {pathway?<g stroke={green} strokeWidth="4.5"><path d="M214 191 Q209 149 164 152 Q115 126 77 115 M163 153 Q119 142 63 173 M160 153 Q167 211 93 232"/><circle cx="164" cy="152" r="8" fill={green}/></g>:<>
 <circle cx="116" cy="120" r="72" stroke="none" fill="url(#pain)"/>
 <path d="M66 79L47 55M54 99L23 90 M64 67L59 43 M87 62L79 29" stroke={red} strokeWidth="4"/>
 <path d="M130 72L90 126L115 121L101 161L148 104L121 109Z" stroke="#b63631" fill="#f76b4e" strokeWidth="2.3"/>
 </>}
 <path d="M17 316 Q132 304 289 302" stroke="#b9d1cb" strokeWidth="2.4" strokeDasharray="6 7"/>
 </g>
}
function EyeSketch(){return <g transform="translate(6 56)" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
 <path d="M10 95Q132 -45 275 95Q140 230 10 95Z" fill="#f6ffff"/>
 <circle cx="143" cy="95" r="62" fill="#bbede2"/><circle cx="143" cy="95" r="31" fill={ink}/><circle cx="159" cy="79" r="11" fill="#fff" stroke="none"/>
 <path d="M50 50l-17 -19M84 33L73 10M127 22L124 0M175 23L180 1M207 33L221 10"/>
 <path d="M165 10L214 52L186 55L241 85L211 104L255 129L214 152L237 174L177 197" stroke="#ffbd39" strokeWidth="14"/>
 <path d="M169 9L217 50L190 55L244 84L213 103L259 129L216 153L241 176L180 200" stroke={purple} strokeWidth="3.5"/>
 </g>}
function Calendar(){return <g transform="translate(16 45)" strokeLinecap="round"><rect width="264" height="234" rx="21" stroke={ink} strokeWidth={4} fill="white"/><path d="M3 54H261M53 -10V16M210 -10V16" stroke={ink} strokeWidth="5"/><text x="130" y="35" fontSize={31} fill={blue} textAnchor="middle">One month</text>
{Array.from({length:28},(_,i)=><g key={i}><circle cx={31+(i%7)*34} cy={82+Math.floor(i/7)*40} r="14" fill={i<8?"#fec0b0":i<15?"#ffe19a":"#e1eeef"}/><text fontSize="19" fontFamily="Plex" textAnchor="middle" x={31+(i%7)*34} y={88+Math.floor(i/7)*40} fill={ink}>{i+1}</text></g>)}</g>}
function Clock({alert=false}:{alert?:boolean}){
 return <g transform="translate(142 158)" stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none">
 <path d="M-22 -131h44 M0 -129v22 M80 -78l19 -18 M88 -104l18 17" strokeWidth="8"/>
 <circle r="108" fill="#e0f4ee"/><circle r="96" fill="white" strokeWidth="2"/>
 <path d={alert?"M0 0V-91 A91 91 0 0 1 52 -74Z":"M0 0V-91 A91 91 0 1 1 -80 45Z"} fill={alert?"#ffbfb5":"#c1eee0"} stroke="none"/>
 {Array.from({length:12},(_,i)=><path key={i} d="M0 -86V-79" transform={"rotate("+i*30+")"}/>)}
 <path d="M0 -65V0L49 28" strokeWidth="7"/><circle r="7" fill={ink}/>
 {alert?<TriangleAlert x={38} y={21} size={110} color={red} fill="#ffe8e1" strokeWidth={1.6}/>:<text y={55} textAnchor="middle" fill={green} fontSize={28} stroke="none">4–72 hours</text>}
 </g>
}
function Treatments(){return <g transform="translate(15 40)" stroke={ink} strokeWidth="4" strokeLinejoin="round">
 <g transform="translate(90 44) rotate(28)"><rect x="-52" y="-15" width="104" height="196" rx="52" fill="#fff"/><path d="M-52 76V38a52 52 0 1 1 104 0V76Z" fill="#fca08b"/><path d="M-31 42Q-32 10 -5 6" stroke="#ffeae4" strokeWidth="9" strokeLinecap="round" fill="none"/></g>
 <ShieldCheck x={117} y={93} size={155} fill="#caf1e6" color={green} strokeWidth={1.25}/>
 </g>}
const items=[
 [["Pulsating pain","On one side",Activity],["Worse with activity","Climbing stairs",Footprints],["Nausea","Feeling sick",HeartPulse]],
 [["5 or more attacks","Adult • untreated",Clock3],["2 of 4 features","Site, pulse, severity, activity",Activity],["1 symptom group","Nausea, vomiting or light + sound",Sun]],
 [["Shimmering lines","Positive symptom",Eye],["Gradual spread","Vision returns to normal",Orbit],["5–60 minutes","Per typical visual symptom",Clock3]],
 [["Sudden, severe pain","Peak in seconds",Zap],["New weakness","Or difficulty speaking",PersonStanding],["Urgent assessment","Even if symptoms resolve",TriangleAlert]],
 [["Trigeminal nerve","Sensory pathway",Brain],["Pain messenger","Calcitonin gene-related peptide",AudioLines],["More than vessels","Nerve signaling matters",Activity]],
 [["Relieve an attack","Sumatriptan",Pill],["Prevent attacks","Propranolol",ShieldCheck],["Check safety","Risks and other conditions",Stethoscope]],
 [["15+ headache days","In a month",CalendarDays],["8+ migraine days","Included in those 15",Brain],["Over 3 months","Count headache days",Clock3]],
 [["Trigeminal neuralgia","Split second to 2 minutes",Zap],["Cluster headache","15–180 minutes",Eye],["Migraine","4–72 hours in adults",Clock3]]
] as const;
export default function Chalk({at,step,stage,original}:{at:number,step:Step,stage:number,original:boolean}){
 if(!original)return <div className="customDrawing" dir="ltr"><h2 dir="auto">{step.term}</h2>{step.points.map((p,i)=><div className={stage>=0&&i>stage?"dim":""} key={i}><span>{i+1}</span><b dir="auto">{p}</b></div>)}</div>;
 const colors=[red,blue,green];const light=["#ffe0d8","#e2edff","#d6f5e6"];
 return <svg className="chalk" viewBox="0 0 810 414" direction="ltr" role="img" aria-label={step.term+" — "+step.points.join(" · ")}>
 <defs><radialGradient id="pain"><stop stopColor="#fb5042" stopOpacity=".55"/><stop offset="1" stopColor="#ff8876" stopOpacity="0"/></radialGradient></defs>
 <g transform="translate(28 23)"><path d="M45 48 Q145 42 264 45" stroke="#f8da79" strokeWidth="13" strokeLinecap="round" opacity=".75"/>
 <text x="155" y="46" textAnchor="middle" fontSize={step.term.length>13?42:52} fill={ink} transform="rotate(-3 155 40)">{step.term}</text>
 <path d="M48 61Q133 52 265 55" stroke={blue} fill="none" strokeWidth="2.6" strokeLinecap="round"/>
 </g>
 <g transform="translate(52 95) scale(.92)">{at===0?<Head/>:at===1?<Clock/>:at===2?<EyeSketch/>:at===3?<Clock alert/>:at===4?<Head pathway/>:at===5?<Treatments/>:at===6?<Calendar/>:<><Head pathway/><path d="M89 151Q71 175 88 178Q104 176 89 151" fill="#85cbf0" stroke={blue} strokeWidth="2.4"/></>}</g>
 {items[at].map(([text,sub,Icon],i)=><g key={i} className={stage>=0?(stage<i?"future":stage===i?"selectedCue":""):""}>
 <g transform={"translate(400 "+(70+i*118)+")"}>
 <g transform="translate(-4 0)" stroke={colors[i]} strokeWidth="3.1" fill="none" strokeLinecap="round">
 <path d={i===0?"M-8 5Q-57 7 -84 49M-82 35L-86 50L-71 45":i===1?"M-10 0Q-49 -19 -82 0 M-69 -13L-82 0L-66 3":"M-8 0Q-68 13 -99 -26 M-98 -12L-101 -28L-84 -25"} />
 </g>
 <circle cx="31" cy="0" r="31" fill={light[i]}/><Icon x={13} y={-18} size={36} color={colors[i]} strokeWidth={1.8}/>
 <path d={"M84 10 q82 -7 "+Math.min(279,text.length*14)+" -4"} stroke={light[i]} strokeWidth="13" strokeLinecap="round" fill="none"/>
 <text x="81" y="7" fontSize={text.length>=20?31:34} fill={colors[i]}>{text}</text>
 <text x="82" y="38" fontFamily="Plex" fontWeight="500" fontSize={sub.length>27?17:20} fill="#3a536d">{sub}</text>
 </g></g>)}
 </svg>;
}

export {Head as HeadStudy}
