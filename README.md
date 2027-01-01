# Med6 Tutor · سبّورة المحاضرات

[افتح السبّورة](https://oxyzain.github.io/med6-tutor/) · [النسخة المستضافة](https://med6-board.awakelynx64.chatgpt.site/)

**التجربة الخاصة** تتطلّب تسجيل الدخول إلى Puter بحساب مجاني لتحضير درس جديد. راجع النص قبل الإرسال. صوت Gemini يحتاج موافقة منفصلة لأنّه يستهلك من حصّة الحساب. لا تستخدم حساباً فيه اشتراك أو رصيد مشتَرى.

**نسخة الطلاب الحالية**

اختَر ملف المحاضرة، تنفتح أول فقرة مباشرة. اضغط «اختبرني» وقيّم ثقتك بالجواب. ارجع من «مكتبتي» حتى تكمّل من آخر جزء، أو جرّب درس الشقيقة بصوت عراقي. علامة ⓘ تشرح لك كل خطوة.

- يقرأ المتصفّح المستندات والصور محلياً. الحد ٤٠ ميغابايت و٢٥٠ صفحة و٦٥٠ ألف حرف. الشرائح المصوّرة تحتاج تصديرها بصيغة PDF قبل الرفع.
- يحوّل نص المحاضرة إلى نقاط وأسئلة استرجاع وخرائط. الترجمة والقراءة الصوتية اختياريتان، وتحتاجان تنزيل ملفات نموذج عند أول تشغيل. راجع النص الأصلي وخصوصاً النفي والأرقام والجداول.
- المثال الجاهز يتضمن حالات سريرية وصوتاً عراقياً مولّداً. للمحاضرات الجديدة قارئ مختلف. الدروس والأسئلة المستخرجة تعتمد على النص، ولا تتطلب تسجيل الدخول إلى ChatGPT أو مفتاحاً مدفوعاً.
- كل عنوان موقع يحتفظ بمكتبته المحلية. استخدم «رابط مكتبتي» للانتقال بين الأجهزة أو «الحفظ والخصوصية» للنسخ الاحتياطي. الرابط يفتح المكتبة ويتيح تعديلها وحذفها. احتفظ به سراً ولا تضف معلومات مرضى.
- للدراسة فقط. راجع مصادر الدرس والمحاضر قبل اعتماد أي معلومة.

## Implementation

The tracked index, JavaScript, styles and runtimes run directly on GitHub Pages. The app reads Portable Document Format (PDF), PowerPoint, Word, plain text and images. It runs text extraction, study prompts, question selection and review scheduling locally. It is a study companion, with no remote generative chat service. It never needs a ChatGPT password. Optional models download from Hugging Face. Browser speech recognition can use the browser provider's service.

Storage defaults to IndexedDB. Private library links use a random capability and a separate client-side encryption key. Only encrypted records and the request credential reach the library service. Access is by possession of the link. The original file and ink stay on the device. Anyone using the same browser profile may access saved data. Keep plain-text backups safe. The server accepts approximately 1.09 MB of ciphertext per library and checks revisions to avoid overwriting concurrent edits. The GitHub edition calls the Med6 Board service for this optional feature. Local records are scoped to the origin.

## Development

Use Node.js 22.13 or later. Run `npm install`, `npm test`, then `npm run build`. Serve this directory over local HTTP for testing. Commit the generated `med6.js` and `med6.css` for Pages on the main branch. The integrity manifest covers runtime assets. Update it deliberately after editing those files.

For independent hosting run `npm run prepare:worker`. Use `worker.ts` as the Cloudflare Worker entry, bind the static directory `dist` to ASSETS and a D1 database to DB, and apply `classroom.sql` to an empty database. Use your own domain for the app and endpoint. Configure the trusted origin in `vault-api.ts` for your own deployment. The demo library uses fictional patient cases. The repository contains no student libraries, tokens or account credentials.

## Credits and use

Voice, translation, transcription, fonts, optical character recognition and document reading have separate third-party notices and license files here. See [speech terms](speech-license.txt), [speech sources](speech-about.txt), [runtime notice](neural-NOTICE.txt), [font licenses](fonts-licenses.txt), [reader license](reader-LICENSE.txt) and [vision license](vision-LICENSE.md). The synthesized study reader is for education and must not be used to give medical advice or interpret an individual's medical results.

### Private integration branch

Use `npm run build` followed by `node lab.mjs` to stage the owner-only site in dist. The lab has its own origin and ignores student vault links. It excludes the on-device speech worker, voice presets and prerecorded practice WAVs. The original 16 Migraine MP3s and saved study data remain available.

Imports and the sample link open a source review. The public catalog check precedes SDK approval and user-initiated sign-in. Only a registered account with no subscription, paid storage or purchased balance is eligible. The user must confirm that the account holds no purchased credits. The two top-level allowance numbers alone are insufficient. Check the account's add-ons on every use and refuse missing or ambiguous proof. Recheck the zero-priced Gemma 4 31B text listing before each request and pin the provider. No guest or automatic fallback.

The user can request text alone or separately authorize Gemini 3.8 Flash TTS with the Charon voice. It consumes monthly credit and may use credit even when a request fails. Puter reserves a full request budget for Gemini, so the free allowance may be insufficient even for a short segment. Stop on an error or a change in account. No purchase, upgrade or automatic retry. See [Puter usage rules](https://docs.puter.com/rate-limits-and-quotas/) and [speech options](https://docs.puter.com/AI/txt2speech/).

The private build verifies the unmodified Puter.js 2.6.5 file and serves it from the lab origin. The document policy restricts scripts and connections. It cannot restrict Puter's external login page, which requires explicit opt-in. The app sends one fixed-origin request per step, with no SDK retry, upgrade dialog or model switching. The account meter and price endpoints use the signed-in app session. Nothing is written to server logs by the lab.

For speech the lab checks the [metering response](https://github.com/HeyPuter/puter/blob/4201cd281da2e635eba3f0961d599bc0f75b2e7b/extensions/metering.ts) and [Gemini prices](https://github.com/HeyPuter/puter/blob/4201cd281da2e635eba3f0961d599bc0f75b2e7b/src/backend/drivers/ai/providers/gemini/textToSpeech/GeminiTTSProvider.ts). The upstream account store returns an explicit empty add-on object for no purchases. Missing add-on data, nonzero unspent purchases, unknown rates, debt, changed sessions, or incompatible currency units halt the relevant request. Checks are point-in-time. Only Puter itself can enforce the final hold and account-wide spending across simultaneous clients. Avoid concurrent changes or top-ups during preparation. Run `node --test tests/allowance.test.mjs` for the isolated wire checks.

Use Python Playwright with Chromium or WebKit. `MED6_CHROMIUM` can specify a local executable. Run `python tests/browser.py webkit` for the main and v4 transition, `tests/migraine.py` for the original tracks and `tests/seminar.py` for the private import flow. Run `tests/documents.py` with ReportLab, PyMuPDF, python-docx and python-pptx installed. Set `MED6_V4_DIST` to the previous private distribution for `tests/recording.py`. Use only disposable profiles. Never commit the old WAVs.

`tests/offer.py` requests real public model metadata via curl without a login. `tests/consent.py` uses an offline provider fixture and calibration tone. Neither verifies authenticated chat or voice quality. `tests/linked.py` runs the real vault handler with SQLite over loopback and disposable libraries. Pass the engine name to each script. See HANDOFF.md for verification limits.
