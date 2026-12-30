// Anonymous unless the visitor explicitly supplies an email. No public read method.
const hosts = new Set(['https://surgeclip.app','https://www.surgeclip.app']);
const purposes = new Set(['social','brand','personal','explore','other']);
const sources = new Set(['tiktok','instagram','friend','search','other']);
const maxBytes = 768;
const lifetime = 30 * 24 * 60 * 60;
const headers = {
  'Allow':'POST',
  'Cache-Control':'no-store',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow'
};
const reject = (status, extra) => new Response(null,{status,headers:{...headers,...extra}});

// Aggregate local burst guard only. Use edge rate limiting as well. No client keys retained.
let windowStart = 0, accepted = 0;
function allowWrite() {
  const now = Date.now();
  if (now - windowStart >= 10000) {windowStart = now; accepted = 0;}
  return ++accepted <= 40;
}
function validEmail(value) {
  if (value.length > 254 || !/^[\x21-\x7e]+$/.test(value)) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [name, domain] = parts;
  if (name.length > 64 || !/^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+$/i.test(name) ||
      name.startsWith('.') || name.endsWith('.') || name.includes('..')) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(l => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(l)) &&
    /^[a-z]{2,63}$/i.test(labels.at(-1));
}
function clean(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const record = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!['email','purpose','source'].includes(key) || typeof raw !== 'string' ||
        /[\x00-\x1f\x7f]/.test(raw)) return null;
    const value = raw.trim();
    if (!value) continue;
    if (key === 'email' && !validEmail(value)) return null;
    if (key === 'purpose' && !purposes.has(value)) return null;
    if (key === 'source' && !sources.has(value)) return null;
    record[key] = value;
  }
  return Object.keys(record).length ? record : null;
}
export async function onRequest({request,env}) {
  if (request.method !== 'POST') return reject(405);
  const url = new URL(request.url), h = request.headers;
  if (!hosts.has(url.origin) || h.get('Origin') !== url.origin ||
      url.search || url.pathname !== '/api/surgeclip-feedback' ||
      (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== 'same-origin')) return reject(403);
  if (h.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      h.has('Content-Encoding')) return reject(415);
  if (!request.body) return reject(400);
  if (Number(h.get('Content-Length')) > maxBytes) return reject(413);
  let record;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder('utf-8', {fatal:true});
    let bytes = 0, text = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        reader.cancel().catch(() => {});
        return reject(413);
      }
      text += decoder.decode(value, {stream:true});
    }
    record = clean(JSON.parse(text + decoder.decode()));
  } catch { return reject(400); }
  if (!record) return reject(400);
  if (!env.SURGECLIP_FEEDBACK) return reject(503);
  if (!allowWrite()) return reject(429, {'Retry-After':'10'});
  const receipt = crypto.randomUUID();
  try {
    await env.SURGECLIP_FEEDBACK.put('feedback:'+receipt, JSON.stringify(record), {expirationTtl:lifetime});
    return Response.json({receipt}, {status:201,headers});
  } catch { return reject(503); }
}
