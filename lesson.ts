import {z} from "zod";
const str=(limit:number)=>z.string().trim().min(1).max(limit);
export const deliverySchema=z.object({
 tone:z.enum(["playful","firm","serious","calm"]),speech:str(620),pause:z.number().int().min(120).max(900)
})
export type Delivery=z.infer<typeof deliverySchema>
export const stepSchema=z.object({
 delivery:z.array(deliverySchema).min(1).max(3).optional(),
 layout:z.enum(["map","sequence","compare"]).optional(),passage:z.string().max(2300).optional(),enhanced:z.boolean().optional(),title:str(120),term:str(100),points:z.array(str(160)).min(1).max(3),
 evidence:z.object({lines:z.array(z.number().int().positive()).min(1).max(3),focus:z.number().int().min(0).max(2),kind:z.enum(["clinical","relation","recall","self"])}).optional(),
 explain:str(950),simple:str(500),question:str(520),options:z.array(str(230)).min(2).max(5),
 answer:z.number().int().min(0).max(4),why:str(650),page:z.string().max(60).optional(),source:z.string().max(540).url().refine(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password}catch{return false}}).optional()
}).refine(x=>(!x.delivery||x.delivery.length===x.points.length)&&(!x.evidence||x.evidence.lines.length===x.points.length&&x.evidence.focus<x.points.length)&&x.answer<x.options.length && new Set(x.options.map(s=>s.toLowerCase())).size===x.options.length);
export const lessonSchema=z.object({
 tutor:z.object({version:z.literal(1),engine:z.enum(["puter","local"]),mode:z.enum(["text","audio"]),sourceId:z.string().regex(/^[a-z0-9-]{8,64}$/),voice:z.enum(["Charon","M1","M3"])}).optional(),
 auto:z.boolean().optional(),title:str(120),subject:str(120),year:str(32).optional(),teacher:str(100).optional(),excerpt:z.boolean().optional(),steps:z.array(stepSchema).min(1).max(1800)});
export type Lesson=z.infer<typeof lessonSchema>;
export type Step=Lesson["steps"][number];
export type Book=Lesson&{id:string};
const section=z.string().regex(/^[0-9]{1,4}$/),day=z.number().int().min(0).max(500000);
const review=z.object({due:day,level:z.number().int().min(0).max(5),attempts:z.number().int().positive(),wins:z.number().int().nonnegative(),confidence:z.number().int().min(0).max(2),last:day,ok:z.boolean(),advanced:z.boolean()});
export const studySchema=z.object({
 reviews:z.record(section,review).optional(),days:z.array(day).max(400).optional(),
 cardPlan:z.record(section,z.object({due:day,last:day,level:z.number().int().min(0).max(5)})).optional(),
 cards:z.record(section,z.union([z.literal(1),z.literal(-1)])).optional(),
 issues:z.record(section,z.object({text:str(440),day,reference:z.string().max(2550).optional()})).optional(),
 tags:z.object({year:z.string().max(32),teacher:z.string().max(80),subject:z.string().max(90)}).optional(),
 cases:z.record(z.string().regex(/^[0-4]$/),z.object({day,score:z.number().int().min(0).max(5),attempts:z.number().int().positive()})).optional(),
 at:z.number().int().min(0).max(1799),answers:z.record(z.string().regex(/^\d{1,4}$/),z.number().int().min(0).max(4)),notes:z.record(z.string().regex(/^\d{1,4}$/),z.string().max(5000)),seen:z.array(z.number().int().min(0).max(1799)).max(1800),stars:z.array(z.number().int().min(0).max(1799)).max(1800)});
export type Study=z.infer<typeof studySchema>;
export const fresh:Study={at:0,answers:{},seen:[],stars:[],notes:{}};
export const builtIn="migraine";
