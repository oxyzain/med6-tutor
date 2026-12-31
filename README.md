# Med6 Tutor · سبّورة المحاضرات

[افتح السبّورة](https://oxyzain.github.io/med6-tutor/) · [النسخة المستضافة](https://med6-board.awakelynx64.chatgpt.site/)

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

Run `npm run build` and `node lab.mjs` to stage the private static app in dist. Keep it behind owner-only access on its own origin. This build never calls the student vault. It checks the public Gemma 4 31B listing before SDK login and rechecks the exact zero-priced provider entry before each approved lesson request. New audio uses the existing local reader. The SDK needs a guest session or explicit opt-in to a non-subscribed free account with no purchased credits. The SDK does not expose a guaranteed zero-cost spending cap. Opening its popup alone does not verify model inference. See HANDOFF.md for actual test coverage.

After staging, run `python tests/browser.py webkit` or replace webkit with chromium. Install Python Playwright and its selected browser first. The test uses the tracked main baseline 60a508c and current dist bytes on a disposable origin. For document tests install ReportLab, PyMuPDF, python-docx and python-pptx. Run tests/documents.py with the engine name. For tests/recording.py set MED6_WEIGHTS to the local directory containing the four ONNX files specified in reader.mjs. MED6_CHROMIUM can select a local Chromium executable. The optional MED6_AUDIO_CHECK path saves a temporary WAV of the synthetic test only.

For linked libraries, build the client and run `python tests/linked.py webkit` or `python tests/linked.py chromium`. This starts a temporary HTTP server bound only to loopback using the repository's handler, SQL schema and a Node SQLite adapter. It creates synthetic library links, tests separate profiles and conflicting writes, then checks failed and successful revocation. No hosted accounts or live student storage are involved.

For the synthetic case only, run `MED6_WEIGHTS=/path/to/models MED6_RENDER_CASE=/path/to/empty-clips python tests/seminar.py chromium` after staging without packaged audio. Listen to the result. Stage the five checked WAVs with `MED6_CASE_AUDIO=/path/to/empty-clips node lab.mjs`. Without model environment variables run `python tests/seminar.py webkit` and `python tests/seminar.py chromium` to check the shortcut, playback, highlights and progress. Do not commit rendered audio or model files. The separate, optional `python tests/offer.py webkit` checks the live public listing using curl, without sign-in, lesson data or chat generation.
