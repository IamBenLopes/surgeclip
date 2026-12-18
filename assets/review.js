(() => {
  'use strict';
  const section = document.querySelector('#review');
  if (!section) return;
  const choices = [...document.querySelectorAll('input[name="angle"]')];
  const cuts = [
    ['The reveal', 'I’ll show the finished shot first, then rewind to how we got it.', 'portrait-960.webp'],
    ['The test', 'Can it shoot after dark? Let’s take it out at night and see.', 'eye-camera.webp'],
    ['The detail', 'I’ll open on the click of a dial, then pull back to show what changed.', 'device.webp'],
  ];
  const arrow = '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M1 12h36M26 1l11 11-11 11" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>';
  const frames = cuts.map(([title, , file], i) => `
    <div class="rv-shot rv-shot-${i}" data-index="${i}" aria-hidden="true">
      <div class="rv-stock">
        <div class="rv-scene">
          <img alt="" loading="lazy" decoding="async" draggable="false" data-src="assets/${file}">
        </div>
        ${i === 1 ? '<div class="rv-night"><img alt="" loading="lazy" decoding="async" draggable="false" data-src="assets/review-night.jpg"></div>' : ''}
        <span class="rv-id">TAKE 0${i + 1}</span>
        <span class="rv-indicator"><svg viewBox="0 0 30 24"><path d="m3 12 8 8L27 4" fill="none" stroke="currentColor" stroke-width="4"/></svg></span>
        <span class="rv-title">${title}</span>
      </div>
    </div>`).join('');
  section.innerHTML = `
    <div class="rv-plate">
      <h2 aria-label="Pick a take." class="rv-heading">
        <span aria-hidden="true">Pick a</span>
        <span aria-hidden="true">take.<svg viewBox="0 0 400 203" preserveAspectRatio="none" fill="none">
          <path pathLength="1" d="M266 21C188 9 13 68 11 140C9 204 252 195 352 114C441 42 351 -19 186 33C138 47 93 69 69 90" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
        </svg></span>
      </h2>
      <div class="rv-track" role="slider" tabindex="0" aria-label="Choose an opening for your brief" aria-valuemin="1" aria-valuemax="3" aria-valuenow="1" aria-valuetext="The reveal">${frames}</div>
      <button class="rv-back" type="button" aria-label="Previous take">${arrow}</button>
      <button class="rv-next" type="button" aria-label="Next take">${arrow}</button>
    </div>
    <div class="rv-caption">
      <p aria-live="polite" aria-atomic="true"></p>
      <a class="rv-edit" href="#angles">Edit the brief ${arrow}</a>
    </div>`;
  const approaching = new IntersectionObserver(entries => {
    if(!entries.some(e => e.isIntersecting))return;
    document.querySelectorAll('#review img[data-src], #angles img[data-src]').forEach(img=>{img.src=img.dataset.src});
    approaching.disconnect();
  }, {rootMargin:'85% 0px'});
  approaching.observe(section);
  approaching.observe(document.querySelector('#angles'));
  const get = s => section.querySelector(s);
  const track = get('.rv-track');
  const heading = get('.rv-heading');
  const ring = get('.rv-heading path');
  const cards = [...track.children].map(frame => ({
    frame, art: frame.querySelector('.rv-scene')
  }));
  const reduced = window.creatorMotion?.reduce || matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 740px) and (min-height: 561px), (max-aspect-ratio: 9/10)');
  const ticker = window.gsap?.ticker;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = n => ((n % 3) + 3) % 3;
  const cyc = d => wrap(d + 1.5) - 1.5;
  const quart = t => 1 - (1 - clamp(t, 0, 1)) ** 4;
  let selected = Math.max(0, choices.findIndex(x => x.checked));
  let target = selected, current = selected, speed = 0;
  let before = 0, running = false, drag = null, dragged = false;
  let progress = .5, impulse = 0, pitch, lift, radius;
  function layout() {
    const { offsetWidth: w, offsetHeight: h } = track;
    const width = cards[0].frame.offsetWidth;
    pitch = narrow.matches ? width * 1.007 : Math.min(width * 1.42, w * .285);
    radius = narrow.matches ? 5.5 : 6.5;
    lift = narrow.matches ? .082 * h : .20 * h;
    render();
  }
  function render() {
    const p = reduced.matches ? .5 : progress;
    const begin = 1 - quart((p - .035) / .34);
    const end = 1 - quart((.97 - p) / .285);
    ring.style.strokeDashoffset = 1 - quart((p - .12) / .35);
    const momentum = reduced.matches ? 0 : clamp(speed * .05 + impulse, -1, 1);
    const between = reduced.matches ? 0 : Math.sin(Math.PI * current) ** 2;
    // Make room above the moving prints, keeping the title clear of the arc.
    heading.style.transform = narrow.matches ? '' :
      `translate3d(0,${-35 * between}%,0) scale(${1 - .025 * between})`;
    for (const [i, {frame, art}] of cards.entries()) {
      const d = cyc(i - current), a = Math.abs(d);
      const alpha = clamp((1.5 - a) * 3.8, 0, 1);
      const s = 1 - Math.min(1, a) * (narrow.matches ? .26 + d * .055 : .206);
      const ride = Math.min(1.26, a * a);
      const x = d * pitch * (1 + .2 * begin + .1 * end);
      const arc = narrow.matches ? -d * .94 : ride;
      const y = lift * (arc + (1 + a) * (begin * 1.9 - end * 1.6));
      const rot = d * radius * (1 + begin + end) + momentum * 2;
      frame.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg) skewY(${momentum * 1.8}deg) scale(${s})`;
      frame.style.opacity = alpha;
      art.style.transform = `translate3d(${-d * 3}%,${(p - .5) * 10}%,0)`;
    }
  }
  function tick() {
    const now = performance.now(), dt = clamp((now - before)/1000, .001, .04);
    before = now;
    const prev = current;
    current += (target - current) * (reduced.matches ? 1 : 1 - Math.exp(-dt * (drag ? 46 : 13)));
    speed = (current - prev) / dt;
    impulse *= Math.exp(-dt * 9);
    if (Math.abs(target - current) < .00035 && Math.abs(impulse) < .003) {
      current = target;
      speed = impulse = 0;
      running = false;
      ticker?.remove(tick);
    } else if (!ticker) requestAnimationFrame(tick);
    render();
  }
  function animate() {
    if (running) return;
    if (reduced.matches) { current = target; render(); return; }
    before = performance.now();
    running = true;
    if (ticker) ticker.add(tick);
    else requestAnimationFrame(tick);
  }
  function choose(index, notify = true) {
    target = index;
    selected = wrap(index);
    const [name, line] = cuts[selected];
    track.setAttribute('aria-valuenow', selected + 1);
    track.setAttribute('aria-valuetext', name);
    cards.forEach(({frame}, i) => frame.classList.toggle('rv-picked', i === selected));
    const p = get('.rv-caption p');
    p.innerHTML = '<span class="rv-sr">' + name + '. </span>' + line;
    if (!reduced.matches && p.animate) p.animate([
      {opacity: .2, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}
    ], {duration: 410, easing:'cubic-bezier(.16,1,.3,1)'});
    if (notify && choices[selected]) {
      choices[selected].checked = true;
      choices[selected].dispatchEvent(new Event('change', {bubbles:true}));
    }
    animate();
  }
  const nearest = index => Math.round(target) + cyc(index - Math.round(target));
  choices.forEach((choice, index) => choice.addEventListener('change', () => {
    if (choice.checked && index !== selected) choose(nearest(index), false);
  }));
  window.addEventListener('takecaptured', e => {
    const index = e.detail?.index;
    if (Number.isInteger(index) && cuts[index]) choose(nearest(index));
  });
  window.addEventListener('reviewprogress', e => {
    if (reduced.matches) return;
    const {progress: value, velocity} = e.detail;
    if (value === progress && !velocity) return;
    progress = clamp(value, 0, 1);
    impulse = clamp((velocity || 0)/3000, -1, 1);
    animate();
  });
  get('.rv-back').onclick = () => choose(Math.round(target) - 1);
  get('.rv-next').onclick = () => choose(Math.round(target) + 1);
  track.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const n = Math.round(target);
    const moves = { ArrowLeft:n - 1, ArrowRight:n + 1, Home:nearest(0), End:nearest(2) };
    if (!(event.key in moves)) return;
    event.preventDefault();
    choose(moves[event.key]);
  });
  track.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    dragged = false;
    drag = {id:e.pointerId, origin:current, x:e.clientX, y:e.clientY, previous:e.clientX, time:e.timeStamp, v:0};
  });
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      track.setPointerCapture(e.pointerId);
      track.classList.add('rv-dragging');
      dragged = true;
    }
    const dt = Math.max(1, e.timeStamp - drag.time);
    drag.v = .36 * drag.v + .64 * (e.clientX - drag.previous) / dt;
    drag.previous = e.clientX;
    drag.time = e.timeStamp;
    target = drag.origin - dx / pitch;
    animate();
  });
  function release(e) {
    // A touch starts with implicit capture on the artwork. Its loss bubbles
    // when the track takes over and must not end the gesture.
    if (e.type === 'lostpointercapture' && e.target !== track) return;
    if (!drag || e.pointerId !== drag.id) return;
    const state = drag;
    drag = null;
    if (!dragged) return;
    track.classList.remove('rv-dragging');
    const fresh = e.type === 'pointerup' && e.timeStamp - state.time < 110;
    const coast = !reduced.matches && fresh ? clamp(state.v * 146 / pitch, -.79, .79) : 0;
    const next = Math.round(target - coast);
    choose(clamp(next, Math.floor(target), Math.ceil(target)));
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) track.addEventListener(event, release);
  track.addEventListener('pointerleave', () => { if (!dragged) drag = null; });
  track.onclick = e => {
    if (dragged) return;
    const card = e.target.closest('.rv-shot');
    if (card) choose(nearest(Number(card.dataset.index)));
  };
  new ResizeObserver(layout).observe(track);
  reduced.addEventListener('change', layout);
  narrow.addEventListener('change', layout);
  layout();
  choose(selected, false);
})();
