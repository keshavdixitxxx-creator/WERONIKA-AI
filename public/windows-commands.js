// Deliberately narrow commands shared by typed and transcribed voice chat.
export function parseWindowsCommand(raw) {
  const text = String(raw || '').trim();
  let match = text.match(/^(?:please\s+)?(?:find|search for|search)\s+(?:the\s+)?(?:file|folder)\s+(?:named\s+|called\s+|for\s+)?(.+?)\s*[.!?]?$/i);
  if (match) return {action:'search', query:match[1]};
  match = text.match(/^(?:please\s+)?(?:turn|increase|decrease|raise|lower)\s+(?:the\s+)?(volume|brightness)(?:\s+(up|down))?\s*[.!?]?$/i);
  if (match) {
    const verb = text.replace(/^please\s+/i, '').split(/\s/)[0].toLowerCase();
    const direction = match[2]?.toLowerCase() || ({increase:'up',raise:'up',decrease:'down',lower:'down'})[verb];
    if (direction) return {action:match[1].toLowerCase(), direction};
  }
  if (/^(?:please\s+)?mute\s+(?:the\s+)?(?:volume|sound)\s*[.!?]?$/i.test(text)) return {action:'volume', direction:'mute'};
  match = text.match(/^(?:please\s+)?type\s+(?:this\s*:\s*|this\s+|exactly\s+)([\s\S]+)$/i);
  if (match) return {action:'type', text:match[1]};
  return null;
}
