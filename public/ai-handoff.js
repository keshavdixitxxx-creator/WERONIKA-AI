// External services are manual handoffs: no prompt, history or files go into a URL.
export const AI_SERVICES = Object.freeze({
  image: Object.freeze({ name: 'Gemini', url: 'https://gemini.google.com/' }),
  song: Object.freeze({ name: 'Suno', url: 'https://suno.com/' }),
  video: Object.freeze({ name: 'Meta AI', url: 'https://www.meta.ai/' }),
  chat: Object.freeze({ name: 'ChatGPT', url: 'https://chatgpt.com/' }),
});

export function parseAiHandoff(text) {
  const value = String(text || '').trim();
  if (!value || value.length > 8000) return null;
  // Avoid capturing requests to discuss, analyse, find, or write code about media.
  if (/\b(?:code|script|program|app|website|html|javascript|python|api|lyrics|prompt|explain|analy[sz]e|describe|search|find|download)\b/i.test(value)) return null;
  if (!/\b(?:generate|create|make|draw|paint|compose|produce)\b/i.test(value)) return null;
  if (/\b(?:image|picture|photo|photograph|illustration|artwork|portrait)\b/i.test(value)) return 'image';
  if (/\b(?:song|music|track|melody|instrumental)\b/i.test(value)) return 'song';
  if (/\b(?:video|animation|movie|film|clip)\b/i.test(value)) return 'video';
  return null;
}

export function handoffNotice(kind) {
  const service = AI_SERVICES[kind];
  if (!service) throw new Error('Unknown service');
  return `Weronika cannot generate this media in the current cloud brain. You can copy your request and open ${service.name} to create it there, then download and upload the result into Workspace. Nothing is sent automatically. Sign-in, availability, limits or charges may apply.`;
}

export async function copyHandoffPrompt(text) {
  if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Clipboard unavailable. Please select and copy your request manually.');
  await navigator.clipboard.writeText(text);
}

export function openHandoff(kind) {
  const service = AI_SERVICES[kind];
  if (!service) throw new Error('Unknown service');
  const link = document.createElement('a');
  link.href = service.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.click();
}
