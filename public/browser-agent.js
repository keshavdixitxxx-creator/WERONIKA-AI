// Opt in to a reviewed browser-agent plan. Ordinary chat stays ordinary chat.
export function parseBrowserAgentRequest(input) {
  const text = String(input || '').trim();
  const match = text.match(/^(?:(?:hey |hi )?weronika[,:]?\s+)?(?:please\s+)?(?:automate(?:\s+(?:this|the following))?(?:\s+task)?|use\s+(?:the\s+)?browser\s+to|perform\s+(?:a\s+)?browser\s+task)\b\s*[:,-]?\s*(.*)$/i);
  if (!match) return null;
  return {goal:match[1].trim()};
}
