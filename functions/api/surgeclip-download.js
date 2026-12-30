// Exact public routes only. Never use a request segment, query or header as an R2 key.
const files = new Map([
  ['/api/surgeclip-download', {zip:'SurgeClip.zip', count:true}],
  ['/api/surgeclip-claude', {zip:'SurgeClip-Claude.zip', count:true}],
  ['/api/surgeclip-captions', {zip:'SurgeClip-Captions.zip', count:false}]
]);
const base = {
  'Allow':'GET, HEAD',
  'Cache-Control':'private, no-store, no-transform',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer'
};
const countStart = "INSERT INTO surgeclip_downloads(day,starts) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET starts=starts+1";

function empty(status, more = {}) {
  return new Response(null, {status, headers:{...base, ...more}});
}
function parseBytes(value, size) {
  const m = /^bytes=(\d{0,16})-(\d{0,16})$/i.exec(value.trim());
  if (!m || !(m[1] || m[2]) || size < 1) return null;
  const a = Number(m[1]), b = Number(m[2]);
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return null;
  const offset = m[1] ? a : Math.max(0, size - b);
  const last = m[1] && m[2] ? Math.min(b, size - 1) : size - 1;
  return offset <= last ? {offset, length:last - offset + 1} : null;
}
function track(ctx) {
  const h = ctx.request.headers;
  if (!ctx.env.METRICS || h.get('DNT') === '1' || h.get('Sec-GPC') === '1' ||
      /prefetch|prerender/i.test([h.get('Purpose'), h.get('Sec-Purpose')].join(' '))) return;
  // No identifiers or feedback join. Never wait for D1 before delivering the stream.
  ctx.waitUntil(Promise.resolve().then(() => ctx.env.METRICS.prepare(countStart).run()).catch(() => {}));
}
export async function onRequest(ctx) {
  const {request,env} = ctx;
  const head = request.method === 'HEAD';
  if (!head && request.method !== 'GET') return empty(405);
  const entry = files.get(new URL(request.url).pathname);
  if (!entry) return empty(404);
  const {zip, count} = entry;
  const bucket = env.SURGECLIP_FILES;
  if (!bucket) return empty(503);
  const raw = request.headers.get('Range');
  const condition = request.headers.get('If-Range');
  let obj, range;
  try {
    if (head || raw !== null) {
      obj = await bucket.head(zip);
      if (!obj) return empty(404);
      if (!head && (!condition || condition === obj.httpEtag || condition === obj.uploaded.toUTCString())) {
        range = parseBytes(raw, obj.size);
        if (!range) return empty(416, {'Content-Range':'bytes */'+obj.size, 'Accept-Ranges':'bytes'});
      }
    }
    if (!head) {
      // Pin the object generation during a ranged read so a replaced ZIP cannot be mixed in.
      obj = range ? await bucket.get(zip, {range, onlyIf:{etagMatches:obj.etag}}) : await bucket.get(zip);
      if (!obj) return empty(404);
      if (!obj.body) return empty(412);
    }
  } catch { return empty(503); }
  const headers = new Headers({
    ...base,
    'Content-Type':'application/zip',
    'Content-Disposition':'attachment; filename="'+zip+'"',
    'Accept-Ranges':'bytes',
    'Content-Length':String(range ? range.length : obj.size),
    'ETag':obj.httpEtag,
    'Last-Modified':obj.uploaded.toUTCString()
  });
  if (range) headers.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+obj.size);
  const response = new Response(head ? null : obj.body, {status:range ? 206 : 200,headers});
  if (count && !head && raw === null) track(ctx);
  return response;
}
