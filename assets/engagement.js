// First-party homepage counters. No cookies, local storage, identifiers or form values.
(() => {
  'use strict';
  const path = location.pathname.replace(/\/$/, '');
  const sourcePaths = new Map([
    ['/ig', 'instagram'], ['/tt', 'tiktok'], ['/fb', 'facebook'],
    ['/instagram', 'instagram'], ['/tiktok', 'tiktok']
  ]);
  if (!['https://surgeclip.app', 'https://www.surgeclip.app'].includes(location.origin) ||
      (path !== '' && path !== '/index.html' && !sourcePaths.has(path)) ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
      window.doNotTrack === '1' || typeof fetch !== 'function') return;

  function acquisition() {
    if (sourcePaths.has(path)) return sourcePaths.get(path);
    const tag = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
    const tags = new Map([
      ['ig','instagram'], ['tt','tiktok'], ['fb','facebook'], ['yt','youtube'], ['twitter','x']
    ]);
    if (tags.has(tag)) return tags.get(tag);
    if (['instagram','tiktok','facebook','youtube','google','bing','linkedin','threads','x'].includes(tag)) return tag;
    if (!document.referrer) return 'unknown';
    try {
      const host = new URL(document.referrer).hostname.toLowerCase();
      const hosts = [
        ['tiktok.com','tiktok'], ['instagram.com','instagram'], ['facebook.com','facebook'],
        ['youtube.com','youtube'], ['youtu.be','youtube'], ['google.com','google'], ['bing.com','bing'],
        ['linkedin.com','linkedin'], ['x.com','x'], ['twitter.com','x'], ['t.co','x'],
        ['threads.net','threads'], ['threads.com','threads'], ['surgeclip.app','unknown']
      ];
      for (const [domain, name] of hosts) if (host === domain || host.endsWith('.' + domain)) return name;
      return host ? 'other' : 'unknown';
    } catch { return 'unknown'; }
  }

  const source = acquisition();
  let counts = {}, started = false, visible = false;
  let tick = 0, until = 0, remainder = 0, pending;
  function accrue(now) {
    if (visible) remainder += Math.max(0, Math.min(now, until) - tick);
    tick = now;
  }
  function flush() {
    clearTimeout(pending);
    pending = 0;
    accrue(performance.now());
    const seconds = Math.floor(remainder / 1000);
    remainder -= seconds * 1000;
    if (seconds) counts.active_seconds = Math.min(120, seconds);
    if (!Object.keys(counts).length) return;
    const payload = JSON.stringify({source, counts});
    // Clear synchronously. A later pagehide must never resend the visibilitychange batch.
    counts = {};
    try {
      fetch('/api/engagement', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:payload,
        mode:'same-origin', credentials:'omit', referrerPolicy:'origin',
        keepalive:true, cache:'no-store', redirect:'error'
      }).catch(() => {});
    } catch { /* Analytics must never block a link or retry a possibly written batch. */ }
  }
  function resume() {
    if (visible || document.visibilityState !== 'visible') return;
    visible = true;
    tick = performance.now();
    until = tick + 30000;
    if (!started) {
      started = true;
      counts.views = 1;
      pending = setTimeout(flush, 1000);
    }
  }
  function pause() {
    if (!visible) return;
    flush();
    visible = false;
  }
  function activity(e) {
    if (!visible || !e.isTrusted) return;
    const now = performance.now();
    accrue(now);
    until = now + 30000;
  }
  const actions = [
    ['a.featured-link[href^="https://trybedaily.com/"]', 'trybedaily'],
    ['a[href^="https://www.tiktok.com/"]', 'tiktok'],
    ['a[href^="https://www.instagram.com/"]', 'instagram'],
    ['[data-contact="brand"]', 'brand'], ['[data-contact="hello"]', 'hello'],
    ['a.scroll[href="#record"]', 'demo'], ['.top-contact,.rv-edit', 'contact'],
    ['.copy-email,.reach-copy', 'email_copy'], ['.reach-mail', 'email_open'],
    ['.reach-build', 'plan'], ['.peek,.ghost', 'camera']
  ];
  function count(e) {
    if (!e.isTrusted || !visible || (e.type === 'auxclick' && e.button !== 1)) return;
    activity(e);
    const target = e.target.closest?.('a,button,.ghost');
    if (!target) return;
    const action = actions.find(([selector]) => target.matches(selector))?.[1];
    if (!action) return;
    counts[action] = Math.min(30, (counts[action] || 0) + 1);
    if (!pending) pending = setTimeout(flush, 700);
  }
  for (const name of ['pointerdown','keydown','wheel','touchstart','scroll'])
    document.addEventListener(name, activity, {capture:true, passive:true});
  for (const name of ['click','auxclick']) document.addEventListener(name, count, {capture:true, passive:true});
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' ? resume() : pause());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  setInterval(() => { if (visible) flush(); }, 30000);
  resume();
})();
