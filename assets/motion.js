// The URL can preview a mode. Only an explicit button press remembers it in this tab.
(()=>{
  const root=document.documentElement, system=matchMedia('(prefers-reduced-motion: reduce)');
  const short=matchMedia('(max-height: 319px), (max-height:540px) and (max-aspect-ratio:6/5)');
  const reduce=new EventTarget(), plain=new EventTarget();
  function preference(){
    const value=new URL(location.href).searchParams.get('motion');
    if(value==='full'||value==='reduce')return value;
    try{return sessionStorage.getItem('bl.motion')}catch{return null}
  }
  let choice=preference();
  let control;
  function apply(){
    const minimal=choice==='full'?false:choice==='reduce'?true:system.matches;
    const flat=minimal||short.matches;
    const reducedChange=minimal!==reduce.matches, layoutChange=flat!==plain.matches;
    const chapter=document.querySelector('#review');
    const relative=chapter?.getBoundingClientRect().top;
    const height=window.innerHeight, y=window.scrollY;
    const returnTo=relative<=height*.12?'review':y<height*.56?'home':y<(plain.matches?height*1.8:height*2.05)?'record':'inside';
    reduce.matches=minimal;plain.matches=flat;
    root.classList.toggle('reduced',minimal);
    root.classList.toggle('flat',flat);
    if(control){
      control.hidden=false;
      control.setAttribute('aria-pressed',String(!minimal));
      control.title=minimal?'Use full motion':'Reduce motion';
      control.querySelector('span').textContent=control.title;
    }
    if(reducedChange)reduce.dispatchEvent(new Event('change'));
    if(layoutChange)plain.dispatchEvent(new Event('change'));
    if(chapter&&layoutChange&&y>0){
      const dest=returnTo==='review'?chapter.getBoundingClientRect().top+scrollY-relative:document.getElementById(returnTo).offsetTop;
      window.scrollTo({top:dest,behavior:'instant'});
    }
  }
  window.creatorMotion={reduce,plain};
  // Keep the most recent actual mouse position during the introductory wipe.
  const early=e=>{if(e.pointerType==='mouse')window.creatorMotion.arrival={clientX:e.clientX,clientY:e.clientY,pointerType:'mouse'}};
  window.addEventListener('pointermove',early,{passive:true});
  window.addEventListener('pointerover',early,{passive:true});
  document.addEventListener('DOMContentLoaded',()=>{
    window.removeEventListener('pointermove',early);
    window.removeEventListener('pointerover',early);
    control=document.querySelector('.motion-switch');
    control.onclick=()=>{
      choice=reduce.matches?'full':'reduce';
      try{sessionStorage.setItem('bl.motion',choice)}catch{}
      const url=new URL(location.href);
      url.searchParams.set('motion',choice);
      try{history.replaceState(history.state,'',url)}catch{/* Some local file readers disallow changing a query. */}
      apply();
    };
    apply();
  },{once:true});
  system.addEventListener('change',()=>{try{sessionStorage.removeItem('bl.motion')}catch{}choice=null;apply()});
  short.addEventListener('change',apply);
  window.addEventListener('popstate',()=>{choice=preference();apply()});
  apply();
  if(!location.hash&&!plain.matches&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
    root.classList.add('loading');setTimeout(()=>root.classList.remove('loading'),2600);
  }
})();
