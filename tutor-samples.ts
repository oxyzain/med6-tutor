import {migraine} from "./migraine"

// Invented teaching snippets. The first set uses only the terms and board points of the demo.
export const samples = {
  demo: migraine.steps.map(s=>[s.term,...s.points].join("\n")),
  neurology: [
    "Learning Objectives\n• Define migraine.\n• List the clinical features.",
    "Visual aura\nGradual spread.\n١٢\nFully reversible.\n5–60 minutes",
    "Motor findings\nWeakness is absent.\nSlide 12\nReflexes are preserved.",
    "References\nhttps://example.org/lesson"
  ],
  cardiology: [
    "Cardiology — Week 2\nCase A\n• The patient reports palpitations.\n• ECG shows a regular rhythm.\n• No syncope.\nPage 1 of 2",
    "Cardiology — Week 2\nCase B\n• The patient reports chest pain.\n• ECG shows an irregular rhythm.\n• Syncope is present.\nPage 2 of 2"
  ],
  renal: [
    "الأهداف التعليمية\n• تعريف الفحص\n• اذكر عوامل الخطورة",
    "وظائف الكلية\n• سجّلنا قيمة GFR بالجدول.\n• ماكو تغيّر بالمقارنة السابقة.\n١٢ / ٣٥",
    "خطة المتابعة\nمدة المتابعة ٣–٥ أيام.\nلا تشمل العينة الأطفال.\nصفحة ٣"
  ],
  physiology: [
    "Gas exchange\nDiffusion is the movement of particles along a concentration gradient.\n12.",
    "Study protocol\nDuration was 5\nminutes.\nA decrease in volume leads to an increase in pressure in this model.\n12 / 35"
  ],
  pharmacology: [
    "Protocol A\n• The example uses 0.5 mg.\n• Do not exceed the stated limit.\n• Exclude samples with pH < 7.2.",
    "Protocol B\n• The example uses 2 mg.\n• Include samples with pH ≥ 7.2.\n• The study lasted 48 hours."
  ]
}

export const noise = /^(?:[٠-٩۰-۹0-9 .\/]+|(?:slide|page|صفحة|شريحة)\s*[\d٠-٩].*|ارجع للنص|(?:learning )?objectives?|الأهداف(?: التعليمية)?|references|التعليمية)$/i
