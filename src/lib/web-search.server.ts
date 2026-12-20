// Fixed-provider web search. Search results are untrusted data, never instructions.
export const MAX_WEB_QUERY = 300;
const MAX_FEED_BYTES = 1_000_000;
const SEARCH_BASE = 'https://www.bing.com/search';

export function validSearchQuery(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Enter a search topic.');
  const query = value.replace(/\s+/g, ' ').trim();
  if (!query || query.length > MAX_WEB_QUERY || /[\u0000-\u001f\u007f]/.test(query)) throw new Error('Enter a search topic of up to 300 characters.');
  return query;
}
function cleanText(value: string, limit: number): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (full, entity: string) => {
      const named: Record<string, string> = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
      if (entity[0] !== '#') return named[entity.toLowerCase()] ?? full;
      const code = entity[1]?.toLowerCase() === 'x' ? parseInt(entity.slice(2),16) : parseInt(entity.slice(1),10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '';
    }).replace(/\s+/g, ' ').trim().slice(0,limit);
}
function field(item: string, name: string): string {
  return item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}\\s*>`, 'i'))?.[1] ?? '';
}
export function parseSearchFeed(xml: string) {
  if (typeof xml !== 'string' || xml.length > MAX_FEED_BYTES) return [];
  const results: Array<{title:string;url:string;snippet:string}> = [];
  const seen = new Set<string>();
  for (const match of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item\s*>/gi)) {
    const item = match[1] ?? '';
    const title = cleanText(field(item, 'title'), 240);
    const rawUrl = cleanText(field(item, 'link'), 2048);
    let url: URL;
    try { url = new URL(rawUrl); } catch { continue; }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !url.hostname || seen.has(url.href)) continue;
    if (!title) continue;
    seen.add(url.href);
    results.push({ title, url: url.href, snippet: cleanText(field(item, 'description'), 360) });
    if (results.length === 6) break;
  }
  return results;
}
export async function searchWeb(queryValue: unknown) {
  const query = validSearchQuery(queryValue);
  const url = new URL(SEARCH_BASE);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'rss');
  const response = await fetch(url, { headers: { 'Accept':'application/rss+xml, application/xml, text/xml', 'User-Agent':'Mozilla/5.0 (compatible; Weronika/1.0)' }, redirect:'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok || !response.body) throw new Error('Web search is temporarily unavailable.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_FEED_BYTES) { await reader.cancel(); throw new Error('Search response was too large.'); }
    chunks.push(value);
  }
  const combined = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { combined.set(chunk, offset); offset += chunk.length; }
  const results = parseSearchFeed(new TextDecoder().decode(combined));
  return {query, provider:'Bing', results};
}
