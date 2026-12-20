import { createFileRoute } from '@tanstack/react-router';
import { searchWeb, validSearchQuery } from '@/lib/web-search.server';

export const Route = createFileRoute('/api/public/web-search')({
  server: { handlers: { POST: async ({request}) => {
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return Response.json({error:'Expected JSON.'},{status:415});
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > 4096) return Response.json({error:'Search request is too large.'},{status:413});
    let body: unknown;
    try { const raw = await request.text(); if (raw.length > 4096) return Response.json({error:'Search request is too large.'},{status:413}); body = JSON.parse(raw); }
    catch { return Response.json({error:'Expected JSON.'},{status:400}); }
    let query: string;
    try { query = validSearchQuery((body as {query?:unknown})?.query); }
    catch (e) { return Response.json({error:e instanceof Error ? e.message : 'Invalid query.'},{status:400}); }
    try { return Response.json(await searchWeb(query),{headers:{'Cache-Control':'no-store'}}); }
    catch { return Response.json({error:'Web search is unavailable right now. Try again or open a search in your browser.'},{status:502,headers:{'Cache-Control':'no-store'}}); }
  } } },
});
