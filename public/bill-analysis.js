// Only explicit requests with a bill subject trigger this mode.
export function parseBillRequest(input) {
  const text = String(input || '').trim();
  const match = text.match(/^(?:please\s+)?(?:analy[sz]e|explain|check|review)\s+(?:my |this |the )?(?:(?:electricity|electric|water|gas|utility)\s+)?bill\b\s*[:\-]?\s*([\s\S]*)$/i);
  return match ? {text:match[1].trim()} : null;
}
