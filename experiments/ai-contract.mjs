// Experimental, not wired to the classroom or storage. No network or billing.
// Input rows must come from the reviewed extraction, not the model.
export function checkEvidence(rows, sections) {
  const source = new Map();
  for (const row of rows) {
    if (typeof row.id !== 'string' || !row.id || source.has(row.id) ||
        typeof row.text !== 'string' || !row.text.trim()) throw Error('Invalid source row');
    source.set(row.id, row.text);
  }
  const errors = [], seen = new Set();
  if (!source.size) errors.push('empty-source');
  if (!Array.isArray(sections) || !sections.length) return ['empty-lesson', ...errors];
  for (const [i, section] of sections.entries()) {
    if (!section || !Array.isArray(section.evidence) || !section.evidence.length) {
      errors.push(`missing-evidence:${i}`); continue;
    }
    for (const ref of section.evidence) {
      if (!ref || !source.has(ref.id) || source.get(ref.id) !== ref.quote) {
        errors.push(`invalid-evidence:${i}`); continue;
      }
      seen.add(ref.id);
    }
  }
  for (const id of source.keys()) if (!seen.has(id)) errors.push(`uncovered:${id}`);
  return errors;
}

// Caller supplies read-back verification from the actual audio store, not model output.
// This gate alone does not establish clinical accuracy, audio quality or persistence.
export function preparationState({mode, evidenceErrors, requiredAudio, verifiedAudio}) {
  if (!Array.isArray(evidenceErrors) || evidenceErrors.length) return 'review-required';
  if (mode === 'text') return 'ready-text';
  if (mode !== 'audio' || !Array.isArray(requiredAudio) || !requiredAudio.length ||
      !Array.isArray(verifiedAudio) || requiredAudio.some(id => typeof id !== 'string' || !id) ||
      new Set(requiredAudio).size !== requiredAudio.length) return 'not-ready';
  const verified = new Set(verifiedAudio);
  return requiredAudio.every(id => verified.has(id)) ? 'ready-audio' : 'audio-incomplete';
}
