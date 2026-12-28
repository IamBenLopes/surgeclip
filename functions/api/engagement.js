// Only daily counters are stored. No IDs, addresses, arbitrary labels or event logs.
const origins = new Set(['https://surgeclip.app', 'https://www.surgeclip.app']);
const sources = new Set(['unknown', 'other', 'tiktok', 'instagram', 'facebook', 'youtube', 'google', 'bing', 'linkedin', 'x', 'threads']);
const columns = ['views', 'active_seconds', 'trybedaily', 'tiktok', 'instagram', 'brand', 'hello', 'demo', 'contact', 'email_copy', 'email_open', 'plan', 'camera'];
// Every SQL identifier comes from the static list above. All user values are bound.
const increment = 'INSERT INTO creator_daily (day, source, ' + columns.join(', ') +
  ") VALUES (date('now'), ?, " + columns.map(() => '?').join(', ') +
  ') ON CONFLICT (day, source) DO UPDATE SET ' +
  columns.map(name => name + ' = ' + name + ' + excluded.' + name).join(', ');

function reply(status) {
  return new Response(null, {status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin', 'Allow': 'POST'
  }});
}

export async function onRequest({request, env}) {
  const url = new URL(request.url);
  const h = request.headers;
  if (request.method !== 'POST') return reply(405);
  if (url.pathname !== '/api/engagement' || url.search ||
      !origins.has(url.origin) || h.get('Origin') !== url.origin ||
      (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== 'same-origin')) return reply(403);
  if (h.get('DNT') === '1' || h.get('Sec-GPC') === '1') return reply(204);
  if (h.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      h.has('Content-Encoding')) return reply(415);
  if (!request.body || Number(h.get('Content-Length')) > 512) return reply(413);
  let data;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder('utf-8', {fatal:true});
    let size = 0, text = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512) {
        reader.cancel().catch(() => {});
        return reply(413);
      }
      text += decoder.decode(value, {stream:true});
    }
    data = JSON.parse(text + decoder.decode());
  } catch { return reply(400); }
  if (!data || Object.keys(data).length !== 2 || !sources.has(data.source) ||
      !data.counts || typeof data.counts !== 'object' || Array.isArray(data.counts)) return reply(400);
  const entries = Object.entries(data.counts);
  if (!entries.length) return reply(400);
  for (const [key, value] of entries) {
    const limit = key === 'views' ? 1 : key === 'active_seconds' ? 120 : 30;
    if (!columns.includes(key) || !Number.isSafeInteger(value) || value < 1 || value > limit) return reply(400);
  }
  if (!env.METRICS) return reply(503);
  try {
    const result = await env.METRICS.prepare(increment)
      .bind(data.source, ...columns.map(name => data.counts[name] || 0)).run();
    return reply(result.success ? 204 : 503);
  } catch { return reply(503); }
}
