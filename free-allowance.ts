// Upstream 4201cd28: extensions/metering.ts, MeteringService.#readAddons,
// GeminiTTSProvider.getReportedCosts. No unrelated account usage leaves this module.
import {z} from "zod"
const amount=z.number().finite().nonnegative()
const zero=z.literal(0).optional()
const meter=z.object({
 remaining:amount.positive(),monthUsageAllowance:amount.positive(),
 unit:z.literal("credits").optional(),
 // No purchase record is returned as an explicitly empty object. A missing
 // envelope, refund, debt, unknown add-on, discount or paid storage is not zero.
 addons:z.object({
  purchasedCredits:amount.optional(),consumedPurchaseCredits:amount.optional(),
  purchasedStorage:zero,overdrawn:zero,rateDiscounts:z.object({}).strict().optional()
 }).strict()
})
export function freeMeter(raw:unknown){
 const result=meter.safeParse(raw)
 if(!result.success)throw Error("ما تأكّدنا من الحصّة ورصيد الشراء. توقّفنا بدون إرسال النص أو طلب الصوت.")
 const {remaining,monthUsageAllowance,addons,unit}=result.data
 if(remaining>monthUsageAllowance||(addons.purchasedCredits??0)!==(addons.consumedPurchaseCredits??0))
  throw Error("الحساب بيه رصيد إضافي أو أرقام الحصّة متعارضة. توقّفنا.")
 return {remaining,monthUsageAllowance,unit}
}
export const voiceModel="gemini-3.8-flash-tts"
// Never guess a conversion from a subscription plan or a hard-coded USD rate.
const rateRow=z.object({
 usageType:z.literal("gemini:"+voiceModel+":tts"),unit:z.literal("token"),
 source:z.literal("driver:aiTts/gemini"),registry:z.literal("driver"),registryKey:z.string().min(1),
 ucentsInputPerToken:amount.positive(),ucentsOutputAudioPerToken:amount.positive()
}).strict()
export function requireSpeechBudget(current:ReturnType<typeof freeMeter>,catalog:unknown){
 const list=z.object({costs:z.array(z.unknown())}).safeParse(catalog)
 const rows=list.success?list.data.costs.filter(r=>r&&typeof r==="object"&&"usageType" in r&&r.usageType==="gemini:"+voiceModel+":tts"):[]
 const rate=rateRow.safeParse(rows.length===1?rows[0]:null)
 if(!rate.success||current.unit!==undefined)
  throw Error("ما نكدر نطابق سعر Charon ويّا وحدة الحصّة المجانية. ما طلبنا التسجيل.")
 const reserve=8192*rate.data.ucentsInputPerToken+16384*rate.data.ucentsOutputAudioPerToken
 if(!Number.isSafeInteger(reserve)||reserve<=0||current.remaining<=reserve)
  throw Error("الحصّة ما تكفي لحجز طلب صوت كامل. بقى الشرح النصّي بدون طلب تسجيل.")
 return reserve
}
