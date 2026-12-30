(() => {
  const $ = id => document.getElementById(id);
  const production = ['https://surgeclip.app','https://www.surgeclip.app'].includes(location.origin);
  // Use only an owner-verified, one-time Payment Link with a fixed return to /editor-download.
  const checkout = 'https://buy.stripe.com/dRm28r13Y82o97M5xdcjS00';
  const active = production && /^https:\/\/buy\.stripe\.com\/(?!test_)[a-zA-Z0-9_-]+$/.test(checkout);
  const views = document.querySelectorAll('[data-view]');
  views.forEach(b => b.onclick = () => {
    const captions = b.dataset.view === 'captions';
    views.forEach(v => v.setAttribute('aria-pressed', String(v === b)));
    const img = $('screen').querySelector('img');
    $('screen').href = $('enlarge').href = img.src = './assets/'+b.dataset.view+'.webp';
    img.alt = captions ? 'Generated words on the timeline and caption styles' :
      'SurgeClip editing Benjamin’s portrait clip with a timeline and editing tools';
  });
  if ($('tip')) {
    if (active) {
      $('tip').hidden = false;
      $('tip').href = checkout;
      $('preview').textContent = 'Choose your amount on Stripe. You’ll return to the free download page.';
    } else {
      $('tip').remove();
      document.querySelector('h1').textContent = 'Get SurgeClip';
      document.querySelector('.lead').textContent = 'You can download the editor for free.';
      $('preview').textContent = 'Tips are currently unavailable.';
    }
    try {
      const ref = sessionStorage.getItem('sc.feedback');
      if(ref && production) {
        $('reference').textContent='To request early deletion of your answers, keep this reference: '+ref;
        $('reference').hidden=false;
        sessionStorage.removeItem('sc.feedback');
      }
    } catch {}
  }
  const form = $('questions');
  if (form) {
    const next = () => location.assign('./editor-choice.html');
    if (production) {
      $('next').disabled=false;
      $('notice').innerHTML='I use your answers to improve SurgeClip. Email is only for replies. Answers expire after 30 days. <a href="./editor-privacy.html">Privacy</a>';
      $('next').textContent='Send and continue →';
    }
    $('skip').addEventListener('click',()=>form.reset());
    window.addEventListener('pageshow',()=>{$('next').disabled=false;});
    form.onsubmit = async event => {
      event.preventDefault();
      const data = Object.fromEntries([...new FormData(form)].map(([key,v])=>[key,v.trim()]).filter(([,v])=>v));
      const button = $('next'), result = $('receipt');
      if (!production || !Object.keys(data).length) { form.reset(); next(); return; }
      if(button.disabled) return;
      button.disabled = true;
      result.textContent = 'Sending…';
      try {
        const res = await fetch('/api/surgeclip-feedback', {
          method:'POST', headers:{'Content-Type':'application/json'},credentials:'omit',
          referrerPolicy:'strict-origin', body:JSON.stringify(data),signal:AbortSignal.timeout(12000)
        });
        if (res.status === 400) throw Error('Check the email address or leave it blank.');
        if (res.status !== 201) throw Error();
        const {receipt} = await res.json();
        if (!receipt) throw Error();
        try {sessionStorage.setItem('sc.feedback',receipt)} catch {}
        form.reset();
        result.textContent='';
        next();
      } catch (err) {
        result.textContent = err.message.startsWith('Check the email') ? err.message : 'Couldn’t confirm your answers. Try again or skip to download.';
        button.disabled = false;
      }
    };
  }
  if ($('download')) $('download').addEventListener('click',()=>{
    $('status').textContent = 'Check your downloads for SurgeClip.zip. If it didn’t start, try the button again.';
  });
})();
