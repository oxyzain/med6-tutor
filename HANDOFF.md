# Med6 Tutor — developer handoff, 2026-12-30 (Baghdad)
## Coordination
Original handoff read in full. This branch starts from feature/tutor at 792d924066a2b2613ce124c7f4fe4f6c7d3f48db. PR #1 remains a draft; do not merge or publish yet. Main, existing classroom code, Migraine and library data are untouched by this branch's new commits.
## Changes
- a390283a5dd1a7e3dc43ead3b7cb4426eb11ec2a: isolated experiments/ai-contract.mjs; validates exact quotes and source-row coverage and provides an audio readiness gate.
- d843cc59ba0f574224c730cd60830f0f29695af3: experiments/ai-contract.test.mjs; 11 offline unit tests passed using Node 22.16.0 before upload. Reproduce with node --test experiments/ai-contract.test.mjs. Local SHA-256: module 86e2744522890744ab08f46056d7b35783e6b1c451507d18e8863792853d36b7; tests 239f7d40d8737c98b068bf4289255769bd753cb6173f084282ae2113439e60aa.
## Review findings and release blockers
- prepare.ts and teach.ts remain rule-based; no actual generative provider. The existing ChatGPT tool schema still requires exactly three points.
- speech.ts creates plans and caches playback, not durable full-lesson recordings during preparation. Do not mark ready-audio until actual files are verified after storage read-back; the prototype accepts caller-supplied IDs only.
- lesson.ts permits 1–3 points, but older readers require 3; a mixed-version library may fail hydration. Design safe migration/version negotiation; do not fabricate filler or overwrite existing student data.
- cleanLecture and concepts are heuristics: short headings and repeated margins may drop content; audit clinical values, tables and mixed objective/content pages. Exact quote coverage is not semantic or clinical verification.
- shelf.ts encrypts synced libraries using AES-GCM and a separate capability; this is code inspection, not an account isolation test. Never expose library URLs or patient data.
- Git clone blocked by network/DNS in this environment. No independent full npm build/test, real lecture benchmark, actual audio playback/read-back, Safari/iPad or two-user test performed here. No workflow runs returned for PR head.
## Next agreed direction (not implemented)
Investigate official Sign in with ChatGPT token-sharing eligibility for remotely hosted sites; requires OpenAI approval. https://developers.openai.com/siwc/token-sharing-open-source . Puter or local generative model are alternatives to evaluate with explicit consent, quotas and privacy; no paid service enabled. Do not use ChatGPT session cookies or browser-exposed secrets.
Provider-neutral structured output: source row IDs and verbatim quotes; Iraqi explanation, English clinical questions, semantic board events, narration; then independent medical/content review and actual audio generation, verification and local persistence. Keep text-only mode explicit; keep old lessons and all study state. Prototype is deliberately outside the build and does not call a provider. The next developer should coordinate in PR #1, review the remaining patches, and use an isolated test environment before integration. No deployment or merge.

## User-operated Puter proof of concept — 2026-12-30
- Safari on iPad: user supplied screenshot and generated migraine explanation from Puter AI Chat playground. Text generation succeeded for one generic prompt, not a full uploaded lecture. Clinical question about aura was plausible; CGRP was not expanded. Model identity and quota consumption not independently verified.
- OpenAI voice via Puter (requested gpt-4o-mini-tts, onyx): user reported male clear voice and correct medical pronunciation, but failed natural Iraqi dialect and original tutor style. Audio not independently heard by this assistant. Do not treat this voice as accepted for release.
- Next candidate: Gemini TTS via Puter or Azure Iraqi male BasselNeural; compare identical short script, verify consent/limits and no paid activation. No integration or publication performed.
