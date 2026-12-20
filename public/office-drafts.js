// Pure validation and preview helpers: AI output is data, never markup or code.
export function officeKind(text) {
  const value = String(text || '').trim();
  if (!/^(?:please\s+)?(?:create|make|draft|write|prepare|build)\b/i.test(value)) return null;
  if (/\b(?:spreadsheet|excel|xlsx|sheet)\b/i.test(value)) return 'spreadsheet';
  if (/\b(?:document|word document|docx|report|letter)\b/i.test(value)) return 'document';
  return null;
}
export function parseOfficeDraft(reply, expected) {
  if (typeof reply !== 'string' || reply.length > 50000) throw new Error('The brain returned an invalid draft. Nothing was created.');
  let draft;
  try { draft = JSON.parse(reply.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); }
  catch { throw new Error('The brain did not return a valid draft. Please try again.'); }
  const validText = (s, max) => typeof s === 'string' && s.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff]/u.test(s);
  if (!draft || draft.kind !== expected || !validText(draft.title, 120) || !draft.title.trim()) throw new Error('The draft did not match the requested format. Nothing was created.');
  if (expected === 'document') {
    if (!Array.isArray(draft.paragraphs) || !draft.paragraphs.length || draft.paragraphs.length > 100 || draft.paragraphs.some(p => !validText(p, 3000)) || draft.paragraphs.join('').length > 30000) throw new Error('The document draft is invalid or too large.');
    return {kind:expected, title:draft.title, paragraphs:draft.paragraphs};
  }
  if (!Array.isArray(draft.rows) || !draft.rows.length || draft.rows.length > 100 || draft.rows.some(row => !Array.isArray(row) || !row.length || row.length > 26 || row.some(cell => !validText(cell, 1000))) || draft.rows.flat().join('').length > 30000) throw new Error('The spreadsheet draft is invalid or too large.');
  return {kind:expected, title:draft.title, rows:draft.rows};
}
export function officePreview(draft) {
  return draft.kind === 'document' ? draft.paragraphs.join('\n\n') : draft.rows.map(row => row.join(' | ')).join('\n');
}
