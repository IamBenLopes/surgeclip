(()=>{
const q = s=>document.querySelector(s);
const curves=Array.from({length:13},(_,i)=>'<path d="M-70 '+(610-i*35)+' C 90 '+(605-i*46)+' 106 '+(53+i*7)+' '+(345+i*8)+' '+(173+i*23)+' S 650 '+(903-i*7)+' 1044 '+(601-i*19)+' S 1292 '+(151+i*19)+' 1640 '+(202+i*57)+'"/>').join('');
q('.lines').innerHTML='<svg viewBox="0 0 1440 900" fill="none" stroke="currentColor" stroke-width="1" preserveAspectRatio="none">'+curves+'</svg>';

q('.end-lines').innerHTML=q('.lines').innerHTML;
const {reduce,plain}=window.creatorMotion;
const root=document.documentElement, hero=q('.hero'), picture=q('.picture'), director=q('.director');
const opening=q('.opening'), device=q('.device'), copy=q('.copy'), button=q('.peek');
const ghost=q('.ghost'),overlay=q('#reveal'), eye=new Image(),ctx=overlay.getContext('2d');
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{let k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const lerp=(a,b,t)=>a+(b-a)*t;
let held=false,auto=0,fade=0,last=0,paintFrame=0,strokes=[],canPaint=false,hover=null;
overlay.width=640;overlay.height=723;
function schedule(){if(canPaint)paintFrame=1}
eye.fetchPriority='low';eye.onload=()=>{canPaint=true;schedule()};
eye.src='./assets/shoulder.webp';
function dab(x,y,r,a){
 const g=ctx.createRadialGradient(x,y,r*.26,x,y,r);
 g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.65,'rgba(0,0,0,'+a*.88+')');g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function paint(time){
 paintFrame=0;
 const delta=Math.min(time-last,80);last=time;
 const goal=held?1:0;
 fade=reduce.matches?goal:lerp(fade,goal,1-Math.exp(-delta/90));
 if(Math.abs(fade-goal)<.002)fade=goal;
 ctx.clearRect(0,0,640,723);ctx.globalCompositeOperation='source-over';
 if(fade>0)dab(232,364,130+fade*1120,Math.min(1,fade*1.65));
 strokes=reduce.matches?[]:strokes.filter(s=>time-s.t<1060);
 for(const s of strokes){
  const age=clamp((time-s.t)/1060);
  dab(s.x,s.y,(208+122*s.power)*(1-age*.54),1-smooth(.12,1,age));
 }
 // Keep a live patch beneath a stationary mouse. No timed effect in reduced motion.
 if(hover&&!held)dab(hover.x,hover.y,hover.onCamera?475:310,1);
 ctx.globalCompositeOperation='source-in';ctx.drawImage(eye,0,0,640,723);
 ctx.globalCompositeOperation='source-over';
 if(strokes.length||fade!==goal)schedule();
}
function releasePatch(){if(hover){hover=null;schedule()}}
let lastStroke=-Infinity;
function trail(e){
 if(held||hero.inert||e.target.closest('a,button')||auto>.9){releasePatch();return}
 const r=overlay.getBoundingClientRect(),h=hero.getBoundingClientRect();
 const u=(e.clientX-r.x)/r.width,v=(e.clientY-r.y)/r.height;
 const onCamera=u>=0&&u<=1&&v>=0&&v<=1;
 const power=1-clamp(Math.hypot(u-.45,v-.5)-.5);
 const x=lerp(.12+.72*clamp((e.clientX-h.left)/h.width),clamp(u),power)*640;
 const y=lerp(.09+.82*clamp((e.clientY-h.top)/h.height),clamp(v),power)*723;
 const t=performance.now();
 if(e.pointerType==='mouse'||e.pointerType==='pen')hover={x,y,onCamera};
 if(!reduce.matches&&t-lastStroke>=13){
  lastStroke=t;strokes.push({x,y,t,power});if(strokes.length>12)strokes.shift();
 }
 schedule();
}
hero.addEventListener('pointermove',trail,{passive:true});
hero.addEventListener('pointerenter',trail,{passive:true});
hero.addEventListener('pointerleave',releasePatch);
hero.addEventListener('pointerdown',trail,{passive:true});
function setHeld(on){
 held=on;hover=null;strokes=[];button.setAttribute('aria-pressed',String(on));
 button.querySelector('span').textContent=on?'Show outline':'Reveal camera';schedule();
}
ghost.onclick=()=>setHeld(!held);
button.onclick=()=>setHeld(!held);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&held)setHeld(false)});


let frame=0,loaded=false;
function loadCamera(){
 if(loaded)return;
 loaded=true;
 const tag=document.createElement('script');tag.src='./assets/device.js?v=glide1';tag.async=true;document.body.append(tag);
}
const first=q('.first'),surname=q('.last'),lines=q('.lines'),bottom=q('.bottom'),role=q('.role'),finder=q('.finder'),hud=q('.hud'),signature=q('.autograph'),shutter=q('.shutter'),header=q('header'),pin=q('.pin');
const sweep=q('.sweep'),[trackA,trackB]=sweep.children,progress=q('.film-progress'),tilt=q('.tilt'),capture=q('.capture'),note=q('#capture-note');
q('.set-lines').innerHTML=lines.innerHTML;
root.classList.add('enhanced');
gsap.registerPlugin(ScrollTrigger,SplitText);
gsap.defaults({ease:'expo.out'});
ScrollTrigger.config({ignoreMobileResize:true});
let lenis,scene,shape,velocity=0,vs=0,reviewTrigger,resizeHandle,phase=0,openingTL;
const out=gsap.parseEase('power3.out');
// Keep the mask moving on the first notch and avoid an acceleration spike
// in the middle. The scroll itself already eases in and out.
const glide=u=>u+u*(1-u)*(.92*u-.20);
const transform=(el,str)=>{if(el.style.transform!==str)el.style.transform=str};
const opacity=(el,value)=>{if(el.style.opacity!==String(value))el.style.opacity=value};
function enabled(el,on){if(el.inert===on){el.inert=!on;el.classList.toggle('active',on)}}
function measure(){
 const w=pin.clientWidth,h=hero.offsetHeight,fw=finder.offsetWidth,fh=finder.offsetHeight,pw=picture.offsetWidth;
 shape={w,h,fw,fh,x:(w-fw)/2,y:h*.48-fh*.5,
  photoScale:(fh*.845)/pw,photoX:w*.5-picture.offsetLeft-pw*.5,photoY:h*.48-fh*.5+.045*fh-picture.offsetTop};
}
function draw(s){
 const flat=plain.matches;
 const {w,h,fw,fh,x,y,photoScale,photoX,photoY}=shape;
 const take=flat?0:glide(clamp(s/.282)),exit=flat?1:smooth(.422,.651,s);
 const gone=flat?0:1-(1-clamp(s/.222))**2,hide=flat?0:smooth(0,.094,s);
 const turn=flat?1:clamp((s-.586)/.51);
 const newAuto=flat?0:smooth(0,.042,s)*(1-smooth(.08,.154,s));
 if(auto!==newAuto){auto=newAuto;ghost.style.setProperty('--exposure',auto)}
 enabled(hero,flat||s<.095);enabled(finder,flat||(s>.237&&s<.52));enabled(director,flat||s>.62);
 if(!flat){
  sweep.style.visibility=s<.66?'visible':'hidden';
  const mat=take>.999?'inset('+y+'px '+x+'px '+(h-fh-y)+'px round 8px)':take===0?'none':'inset('+y*take+'px '+x*take+'px '+(h-fh-y)*take+'px round '+take*8+'px)';
  if(hero.style.clipPath!==mat)hero.style.clipPath=mat;
  picture.style.transformOrigin='50% 0';
  transform(picture,'translate3d('+photoX*take+'px,'+photoY*take+'px,0) scale('+lerp(1,photoScale,take)+')');
  transform(lines,'rotate('+(-23*take)+'deg) scale('+(1+.28*take)+')');
  first.style.translate=(-gone*42)+'vw 0';surname.style.translate=gone*42+'vw 0';
  opacity(ghost,1-smooth(.061,.154,s));opacity(bottom,1-hide);opacity(role,1-hide);
  const ui=smooth(.206,.281,s);
  opacity(finder,ui);opacity(signature,smooth(.126,.18,s)*(1-smooth(.253,.311,s)));
  signature.style.strokeDashoffset=1-out(clamp((s-.127)/.152));
  transform(trackA,'translate3d('+(-9-83*s)+'vw,0,0)');
  transform(trackB,'translate3d('+(-69+105*s)+'vw,0,0)');
  transform(shutter,'translate3d(0,'+(110-121*smooth(.404,.642,s))+'%,0) skewY(-3deg)');
  transform(director,'translate3d(0,'+((1-exit)*105)+'%,0)');
  const enter=out(clamp((s-.584)/.238));
  transform(copy,'translate3d(0,'+(1-enter)*11+'svh,0)');opacity(copy,enter);
  const drift=out(clamp((s-.535)/.308));
  transform(device,'translate3d('+(-13*(1-drift))+'%,'+((1-drift)*14)+'%,0) rotate('+(-11*(1-drift))+'deg) scale('+(1+.24*(1-drift))+')');
  device.style.setProperty('--glint',(Math.sin(Math.PI*clamp((s-.591)/.151))*.67).toFixed(2));
 }
 window.cameraProgress=turn;window.setCameraProgress?.(turn);
}
function setPlain(){
 for(const el of [first,surname,hero,lines,ghost,role,bottom,picture,finder,signature,device,copy,shutter,director,trackA,trackB])el.removeAttribute('style');
}
let wheelScroll=0,clock=0;
function syncLenis(_,ms){clock+=Math.min(ms,34);lenis?.raf(clock)}
function initMotion(){
 lenis?.destroy();lenis=null;gsap.ticker.remove(syncLenis);
 if(!reduce.matches){
  // creatorMotion already resolved OS preference + explicit visitor choice.
  // A second OS check in Lenis would silently jump to every requested anchor.
  lenis=new Lenis({respectReducedMotion:false,lerp:.109,smoothWheel:true,syncTouch:false,wheelMultiplier:.95,autoRaf:false,stopInertiaOnNavigate:true});
  lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(syncLenis,false,true);
 }
}
gsap.ticker.lagSmoothing(0);
const splitConfig={type:'chars,words',mask:'chars',aria:'auto',charsClass:'glyph'};
let requested=0;
function present(value){
 phase=value;
 openingTL.progress(value);
 draw(value);
}
function scrub(_,ms){
 if(plain.matches||requested===phase||!openingTL)return;
 // Filter discrete wheel, scrollbar and keyboard jumps in visual space only.
 // Native touch and document position always remain under the user's control.
 const dt=Math.min(ms,34)/1000,delta=requested-phase;
 const step=Math.min(Math.abs(delta)*(1-Math.exp(-dt*23)),dt*1.08);
 present(Math.abs(delta)<.00006?requested:phase+Math.sign(delta)*step);
}
gsap.ticker.add(scrub);
function sceneSetup(){
 scene?.revert();scene=gsap.context(()=>{
  initMotion();setPlain();measure();
  phase=requested=0;openingTL=null;
  if(!plain.matches){
   openingTL=gsap.timeline({paused:true}).to({},{duration:1},0);
   const topic=SplitText.create(q('.copy h2'),splitConfig);
   openingTL.from(topic.chars,{yPercent:110,stagger:.006,duration:.135,ease:'power3.out'},.575);
   ScrollTrigger.create({trigger:opening,start:'top top',end:'bottom bottom',onRefreshInit:measure,
    onUpdate:self=>{requested=self.progress},
    onRefresh:self=>present(requested=self.progress)});
   for(const [title,when] of [['#angles-title','top 94%'],['#contact h2','top 96%']]){
    const split=SplitText.create(title,splitConfig);
    gsap.from(split.chars,{yPercent:114,rotate:4,duration:1.08,stagger:.032,scrollTrigger:{trigger:title,start:when,toggleActions:'play none none reverse'}});
   }
   gsap.fromTo('#review',{clipPath:'polygon(0 0,100% 11%,100% 100%,0% 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0% 100%)',scrollTrigger:{trigger:'#review',start:'top bottom',end:'top 16%',scrub:true}});
   gsap.from('.studio .monitor',{yPercent:20,rotation:6,scale:.88,ease:'power3.out',scrollTrigger:{trigger:'.studio',start:'top 95%',end:'center 56%',scrub:true}});
   gsap.from('.selects',{y:56,opacity:0,duration:.76,scrollTrigger:{trigger:'.selects',start:'top 93%',toggleActions:'play none none reverse'}});
   gsap.fromTo('#contact',{clipPath:'polygon(0% 15%,100% 0%,100% 100%,0% 100%)'},{clipPath:'polygon(0% 0%,100% 0%,100% 100%,0% 100%)',ease:'power3.out',scrollTrigger:{trigger:'#contact',start:'top bottom',end:'top 25%',scrub:true}});
   gsap.from('.end-lines',{scale:1.45,rotation:22,scrollTrigger:{trigger:'#contact',start:'top bottom',end:'bottom bottom',scrub:true}});
  }
  reviewTrigger=ScrollTrigger.create({trigger:'#review',start:'top bottom',end:'bottom top',onUpdate:announceReview,onRefresh:announceReview});
  ScrollTrigger.create({start:0,end:'max',onUpdate:self=>{transform(progress,'scaleX('+self.progress+')');velocity=plain.matches?0:Math.max(-3500,Math.min(3500,self.getVelocity()));wheelScroll=performance.now()}});
  draw(phase);
 });ScrollTrigger.refresh();
}
function announceReview(trigger){
 window.dispatchEvent(new CustomEvent('reviewprogress',{detail:{progress:trigger.progress,velocity:plain.matches?0:trigger.getVelocity()}}));
}
const still=q('.device-still');
function prime(){
 if(loaded)return;
 still.fetchPriority='low';still.src=still.dataset.src;
 loadCamera();
}
// Let the high-priority portrait win the connection, then warm up WebGL
// behind the intro instead of compiling shaders during the first transition.
if(!plain.matches&&!navigator.connection?.saveData&&!location.hash){
 q('.face').decode().catch(()=>{}).then(prime);
}
const nearby=new IntersectionObserver(entries=>{
 if(entries.some(e=>e.isIntersecting)){prime();nearby.disconnect()}
},{rootMargin:'100% 0px'});
nearby.observe(q('#record'));nearby.observe(q('#inside'));
sceneSetup();
plain.addEventListener('change',sceneSetup);
addEventListener('pageshow',()=>{lenis?.resize();ScrollTrigger.refresh()});
let lastWidth=innerWidth,lastHeight=innerHeight;
addEventListener('resize',()=>{
 if(innerWidth===lastWidth&&matchMedia('(pointer:coarse)').matches&&Math.abs(innerHeight-lastHeight)<lastHeight*.22)return;
 lastWidth=innerWidth;lastHeight=innerHeight;
 clearTimeout(resizeHandle);resizeHandle=setTimeout(()=>{lenis?.resize();ScrollTrigger.refresh()},160)
});
function jumpTo(hash,push=false){
 const target=document.getElementById(hash.slice(1));if(!target)return;
 if(push&&hash!==location.hash)history.pushState(null,'',hash);
 const end=()=>{
  const focus=hash==='#record'?capture:hash==='#inside'?director:target;
  if(focus.matches('section,.director'))focus.setAttribute('tabindex','-1');
  if(focus.matches('section,.director,button'))focus.focus({preventScroll:true});
 };
 if(lenis){
  // Browser focus navigation can move the page before its scroll event.
  // Sample both coordinates together so anchors never inherit a stale offset.
  const y=window.scrollY, destination=target.getBoundingClientRect().top+y;
  if(Math.abs(lenis.animatedScroll-y)>1)lenis.reset();
  lenis.scrollTo(destination,{duration:hash==='#inside'?1.39:1.24,easing:t=>smooth(0,1,t),onComplete:end});
 }
 else{target.scrollIntoView();end()}
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]');if(!link||e.metaKey||e.shiftKey||e.ctrlKey||e.defaultPrevented||e.button!==0)return;
 e.preventDefault();jumpTo(link.hash,true);
});
addEventListener('popstate',()=>{requestAnimationFrame(()=>{lenis?.scrollTo(scrollY,{immediate:true});ScrollTrigger.update()})});
const cursor=q('.cursor');
let px=0,py=0,dx=0,dy=0,over=false,pointerTarget=null,tx=0,ty=0,currentX=0,currentY=0;
function point(e){
 if(reduce.matches||e.pointerType!=='mouse')return;
 root.classList.add('mouse-input');
 px=e.clientX;py=e.clientY;if(!over){dx=px;dy=py;over=true;transform(cursor,'translate3d('+dx+'px,'+dy+'px,0)');opacity(cursor,1)}
 const interactive=e.target.closest('a,button,input,label,canvas,[role=slider]');
 cursor.classList.toggle('over',!!interactive);cursor.classList.toggle('scan',!!e.target.closest('.ghost'));
 const next=e.target.closest('header a,.scroll,.peek,.jump,.emails a,.draft,.next-shot,.rv-edit,.capture');
 if(pointerTarget!==next){
  if(pointerTarget)gsap.to(pointerTarget,{x:0,y:0,duration:.56,overwrite:'auto'});
  pointerTarget=next;
  if(next){const r=next.getBoundingClientRect();next.anchor=[r.left+r.width/2,r.top+r.height/2]}
 }
 if(next)gsap.to(next,{x:Math.max(-7,Math.min(7,(px-next.anchor[0])*.14)),y:Math.max(-6,Math.min(6,(py-next.anchor[1])*.22)),duration:.52,overwrite:'auto'});
 tx=(px/shape.w-.5)*2;ty=(py/shape.h-.5)*2;
}
addEventListener('pointermove',point,{passive:true});
function clearMouse(){
 over=false;opacity(cursor,0);tx=ty=0;releasePatch();
 if(pointerTarget){gsap.set(pointerTarget,{x:0,y:0});pointerTarget=null}
}
document.documentElement.addEventListener('pointerleave',clearMouse);
addEventListener('blur',clearMouse);
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){clearMouse();root.classList.remove('mouse-input')}},{passive:true});
reduce.addEventListener('change',()=>{
 if(plain.matches)initMotion();
 clearMouse();strokes=[];schedule();currentX=currentY=0;
 lines.style.translate=ghost.style.translate=q('.face').style.translate='';
 if(reduce.matches){
  root.classList.remove('loading','mouse-input');
  tilted=false;removeEventListener('deviceorientation',orient);
  tilt.setAttribute('aria-pressed','false');tilt.textContent='Enable tilt';
 }
});
function seedMouse(){
 if(scrollY>8||!hero.matches(':hover')||held||hover)return;
 const g=ghost.getBoundingClientRect(),onCamera=ghost.matches(':hover');
 const pos=window.creatorMotion.arrival||{clientX:onCamera?g.x+g.width*.46:innerWidth*.48,clientY:onCamera?g.y+g.height*.44:innerHeight*.52,pointerType:'mouse'};
 const target=document.elementFromPoint(pos.clientX,pos.clientY);
 if(!target||!hero.contains(target))return;
 if(window.creatorMotion.arrival)point({...pos,target});
 if(window.creatorMotion.arrival||onCamera)trail({...pos,target});
}
addEventListener('focus',seedMouse);
addEventListener('pageshow',seedMouse);
requestAnimationFrame(seedMouse);
gsap.ticker.add((_,ms)=>{
 if(paintFrame)paint(performance.now());
 if(reduce.matches)return;
 if(performance.now()-wheelScroll>72)velocity=0;
 const ease=1-Math.exp(-ms/100);
 if(Math.abs(vs-velocity)>.8){
  vs+=(velocity-vs)*ease;
  if(phase<.67)transform(sweep,'skewY('+(-vs*.0012)+'deg) scaleX('+(1+Math.abs(vs)*.000012)+')');
 }
 if(over&&Math.abs(dx-px)+Math.abs(dy-py)>.12){
  dx+=(px-dx)*Math.min(1,ease*2.2);dy+=(py-dy)*Math.min(1,ease*2.2);
  transform(cursor,'translate3d('+dx+'px,'+dy+'px,0)');
 }
 if(phase<.66&&Math.abs(tx-currentX)+Math.abs(ty-currentY)>.001){
  currentX+=(tx-currentX)*ease;currentY+=(ty-currentY)*ease;
  lines.style.translate=(currentX*14)+'px '+(currentY*10)+'px';
  ghost.style.translate=(currentX*4)+'px '+(currentY*3)+'px';
  q('.face').style.translate=(-currentX*3)+'px '+(-currentY*2)+'px';
 }
});
let orientationOrigin=null,tilted=false;
function orient(e){
 if(e.gamma==null||e.beta==null||!tilted)return;
 if(!orientationOrigin)orientationOrigin=[e.gamma,e.beta];
 const angle=(screen.orientation?.angle||0)*Math.PI/180;
 const a=e.gamma-orientationOrigin[0],b=e.beta-orientationOrigin[1];
 tx=4*Math.tanh((a*Math.cos(angle)+b*Math.sin(angle))/20);
 ty=4*Math.tanh((b*Math.cos(angle)-a*Math.sin(angle))/20);
}
function supportTilt(){tilt.hidden=plain.matches||!window.DeviceOrientationEvent||!window.isSecureContext||!matchMedia('(any-pointer:coarse)').matches}
supportTilt();plain.addEventListener('change',supportTilt);
screen.orientation?.addEventListener('change',()=>{orientationOrigin=null});
tilt.onclick=async()=>{
 try{
  if(!tilted&&typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
  tilted=!tilted;orientationOrigin=null;tx=ty=0;
  if(tilted)addEventListener('deviceorientation',orient);else removeEventListener('deviceorientation',orient);
  tilt.textContent=tilted?'Tilt on':'Enable tilt';tilt.setAttribute('aria-pressed',String(tilted));
 }catch{tilt.textContent='Tilt unavailable';tilt.disabled=true}
};
let rolling=false,started=0;
function finishTake(){
 if(!rolling)return;
 rolling=false;gsap.ticker.remove(tickTake);finder.classList.remove('taking');
 note.textContent='Take 01 ready to review';capture.setAttribute('aria-label','Record another simulated take');
 q('.next-shot').textContent='Review the takes ↓';q('.next-shot').href='#review';
 window.dispatchEvent(new CustomEvent('takecaptured',{detail:{index:0}}));
 if(!reduce.matches)gsap.fromTo('.flash',{opacity:.72},{opacity:0,duration:.64});
}
function tickTake(){
 const count=Math.min(48,Math.floor((performance.now()-started)*.024));
 q('.readout time').textContent='00:00:0'+Math.floor(count/24)+':'+String(count%24).padStart(2,'0');
 if(count===48)finishTake();
}
capture.onclick=()=>{
 if(rolling)return finishTake();
 started=performance.now();rolling=true;finder.classList.add('taking');gsap.ticker.add(tickTake);
 note.textContent='Recording a sample…';capture.setAttribute('aria-label','Stop simulated recording');
 if(!reduce.matches){
  gsap.fromTo('.brackets',{scale:1.3,opacity:.2},{scale:.94,opacity:1,duration:.72,overwrite:true});
  gsap.fromTo('.face',{filter:'blur(5px)',scale:1.035},{filter:'blur(0px)',scale:1,duration:.84,clearProps:'filter,scale',overwrite:true});
 }
};
const intro=!plain.matches&&scrollY<2&&!location.hash&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward';
if(!intro)root.classList.remove('loading');
if(intro){
 root.classList.add('loading');
 const leader=gsap.timeline().from('#leader svg',{scale:.69,rotation:-9,duration:.56}).from('#leader i',{scaleX:0,duration:.69},0);
 // Composite the masked portrait, type and finder under the blue leader
 // before the first wheel event. Never move the document or focus.
 const cover=q('#leader');
 if(!navigator.connection?.saveData){
  cover.style.opacity='.998';
  requestAnimationFrame(()=>{
   if(scrollY||plain.matches||!root.classList.contains('loading')){cover.style.opacity='';return}
   hero.style.clipPath='inset(9% 18% 12% round 6px)';
   transform(picture,'translate3d(1px,2px,0) scale(.91)');
   transform(lines,'rotate(-8deg) scale(1.1)');
   transform(sweep,'skewY(-1deg)');
   ghost.style.setProperty('--exposure','.7');
   opacity(finder,.6);
   requestAnimationFrame(()=>{
    cover.style.opacity='';
    ghost.style.setProperty('--exposure',auto);
    sweep.style.transform='';
    if(!plain.matches)draw(phase);
   });
  });
 }
 Promise.race([Promise.all([document.fonts.ready,q('.face').decode().catch(()=>{})]),new Promise(r=>setTimeout(r,1100))]).then(()=>{
  leader.to('#leader',{yPercent:-110,skewY:-4,duration:.86,onComplete:()=>root.classList.remove('loading')},Math.max(.42,leader.time()))
   .from('.face',{yPercent:5,duration:1.12},'<.04')
   .from('h1 svg',{clipPath:'inset(100% -10% 0 -10%)',stagger:.095,duration:.9},'<.1')
   .from('header a,.role,.bottom>*',{opacity:0,y:12,stagger:.049,duration:.69,clearProps:'opacity,transform'},'<.11');
 });
}
document.fonts.ready.then(()=>{measure();ScrollTrigger.refresh();if(location.hash&&scrollY<2){const anchor=document.getElementById(location.hash.slice(1));if(anchor)anchor.scrollIntoView()}});


const choices=[...document.querySelectorAll('[name=angle]')],brand=q('#brand'),monitor=q('.monitor'),email=q('#email').textContent.trim();
const captions=['How did I get this shot?','Can it film in the dark?','Listen to that click.'];
function brief(){
 const i=choices.findIndex(el=>el.checked);
 const product=brand.value.trim();
 const title=choices[i].value;
 const subject=(product||'Video collaboration')+' — '+title;
 const body=['Hi Benjamin,','','I’d love to work with you on a TikTok video.','','Brand or product: '+product,'Opening: '+title+' — '+choices[i].parentElement.querySelector('small').textContent,'What we want people to remember: ','Timing: ','Budget: ','','Thanks,'].join('\r\n');
 q('.draft').href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 monitor.dataset.take=i;q('.subtitles').textContent=captions[i];q('.count span').textContent='0'+(i+1);
 q('.build textarea').value=body;
 return body;
}
function updateBrief(){q('.receipt').textContent='';q('.build textarea').hidden=true;brief()}
choices.forEach(el=>el.addEventListener('change',updateBrief));brand.addEventListener('input',updateBrief);brief();
async function copyText(text,status,area){
 clearTimeout(status.timeout);
 try{await navigator.clipboard.writeText(text);status.textContent=area?'Brief copied':'Email copied'}
 catch{
  if(area){area.hidden=false;area.focus();area.select()}
  else{const range=document.createRange();range.selectNodeContents(q('#email'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}
  status.textContent='Text selected. Use Copy to save it.';
 }
 status.timeout=setTimeout(()=>status.textContent='',3500);
}
q('.copy-email').onclick=()=>copyText(email,q('.notice'));
q('.copy-brief').onclick=()=>copyText(brief(),q('.receipt'),q('.build textarea'));

})();