// Public catalog used by Puter.js listModels(provider). No session or lesson data needed.
import {z} from "zod"
export const modelId="gemma-4-31b-it"
export const providerId="gemini"
export const offerUrl="https://api.puter.com/puterai/chat/models/details?provider="+providerId
const priceRow=z.object({
 id:z.literal(modelId),puterId:z.literal("google:google/gemma-4-31b-it"),provider:z.literal(providerId),
 costs_currency:z.literal("usd-cents"),input_cost_key:z.literal("prompt_tokens"),output_cost_key:z.literal("completion_tokens"),
 modalities:z.object({input:z.array(z.string()).refine(a=>a.includes("text")),output:z.array(z.string()).refine(a=>a.includes("text"))}),
 costs:z.object({tokens:z.number().positive(),prompt_tokens:z.literal(0),completion_tokens:z.literal(0)}).catchall(z.literal(0)),
 pricingOverrides:z.array(z.unknown()).length(0).optional(),
 serviceSpeedRates:z.object({}).strict().optional()
})
export function requireZeroPrice(rows:unknown){
 const matches=Array.isArray(rows)?rows.filter(row=>row?.id===modelId):[]
 if(matches.length!==1||!priceRow.safeParse(matches[0]).success)
  throw Error("ما تأكّدنا إنّ سعر نموذج الشرح صفر. أوقفنا الطلب، وما راح نحوّله لنموذج ثاني.")
 return modelId
}
async function lookup(signal:AbortSignal):Promise<unknown>{
 signal.throwIfAborted()
 const task=new AbortController(),stop=()=>task.abort()
 signal.addEventListener("abort",stop,{once:true})
 const timer=setTimeout(stop,20000)
 try{
  const response=await fetch(offerUrl,{signal:task.signal,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"})
  if(!response.ok)throw Error()
  return (await response.json()).models as unknown
 }catch{
  throw Error("تعذّر فحص أسعار Puter. ما أرسلنا هالفقرة. تگدر تكمّل على الجهاز.")
 }finally{
  clearTimeout(timer)
  signal.removeEventListener("abort",stop)
 }
}
export async function publicOffer(signal:AbortSignal){
 const rows=await lookup(signal)
 signal.throwIfAborted()
 return requireZeroPrice(rows)
}
