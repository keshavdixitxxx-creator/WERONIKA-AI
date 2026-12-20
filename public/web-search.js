// Only explicitly requested web searches are sent to the search provider.
export function parseWebSearch(input) {
  const text = String(input || '').trim();
  const match = text.match(/^(?:(?:hey |hi |okay )?weronika[,:]?\s+)?(?:please\s+)?(?:search(?:\s+(?:the\s+)?web|\s+online)?(?:\s+for|\s+about)?|look\s+up|google|find\s+(?:online|on\s+the\s+web)(?:\s+for)?)\s+(.+?)\s*[.!?]*$/i);
  if (!match) return null;
  const query = match[1].trim();
  // Preserve local file and multi-step browser automations instead of intercepting them.
  if (!query || /^(?:a |the |my )?(?:file|folder)\b/i.test(query) || /\b(?:then|and then|in (?:my |the )?(?:browser|chrome|edge|firefox)|on youtube)\b/i.test(query)) return null;
  return query;
}
export function safeWebResults(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value.slice(0, 6)) {
    if (!item || typeof item.title !== 'string' || typeof item.url !== 'string' || item.url.length > 2048) continue;
    try {
      const url = new URL(item.url);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) continue;
      const title = item.title.trim().slice(0,240);
      if (title) out.push({title, url:url.href, snippet:typeof item.snippet === 'string' ? item.snippet.trim().slice(0,360) : ''});
    } catch { /* discard invalid URLs */ }
  }
  return out;
}

export function browserSearchFallback(query) {
  const url = new URL('https://www.bing.com/search');
  url.searchParams.set('q', String(query || '').slice(0, 300));
  return [{title:'Open this search on Bing', url:url.href, snippet:'Your browser will send the search words to Bing.'}];
}
