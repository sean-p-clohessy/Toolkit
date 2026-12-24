(() => {
  'use strict';
  const key='edutools-analytics-v1';
  const shownKey='edutools-analytics-info-v1';
  const measured=new Set(['/','/smarttargets/','/progresstracking/','/ehcp/','/cpd/','/assessment/','/exambooker/','/evidence-please/']);
  const normalize=p=>p==='/'?p:p.replace(/\/+$/,'')+'/';
  if(location.protocol!=='https:' || location.hostname!=='edutools.uk' || window.top!==window) return;
  const path=normalize(location.pathname);
  let preference=null,seen=false,canStore=true,enabled=false,timer;
  try {
    preference=localStorage.getItem(key);
    seen=localStorage.getItem(shownKey)==='seen';
  } catch { canStore=false; }
  const browserProtects=()=>navigator.globalPrivacyControl===true || ['1','yes'].includes(navigator.doNotTrack || window.doNotTrack);
  const buttons=document.querySelector('[data-analytics-controls]');
  const status=document.querySelector('[data-analytics-status]');
  function update(){
    if (status) status.textContent=!canStore?'Analytics is off because this browser does not allow the site to save your choice.':browserProtects()?'Analytics is off because your browser sends a privacy preference.':preference==='off'?'Analytics is off in this browser.':'Analytics is on for eligible Toolkit pages in this browser.';
    if(buttons) {
      buttons.hidden=false;
      buttons.querySelector('[data-analytics-off]').disabled=!canStore || browserProtects() || preference==='off';
      buttons.querySelector('[data-analytics-on]').disabled=!canStore || browserProtects() || preference!=='off';
    }
  }
  // An already-loaded beacon can report again as this page is hidden.
  // Keep first-party tool requests working while blocking further cross-origin connections.
  function stopLoadedBeacon(){
    if(!enabled || document.querySelector('[data-analytics-stop-network]')) return;
    const policy=document.createElement('meta');
    policy.httpEquiv='Content-Security-Policy';
    policy.content="connect-src 'self' blob:;";
    policy.setAttribute('data-analytics-stop-network','');
    document.head.append(policy);
  }
  function set(value){
    if(value==='off')stopLoadedBeacon();
    clearTimeout(timer);
    preference=value;
    try {
      localStorage.setItem(key,value);
      localStorage.setItem(shownKey,'seen');
      seen=true;
    } catch {canStore=false;}
    update();
  }
  if(buttons){
    buttons.querySelector('[data-analytics-off]').addEventListener('click',()=>set('off'));
    buttons.querySelector('[data-analytics-on]').addEventListener('click',()=>set('on'));
    update();
  }
  if(!measured.has(path) || location.search || location.hash) return;
  // Do not measure navigation carrying a learner or administrative page as referrer.
  if (document.referrer) {
    try {
      const from=new URL(document.referrer);
      if(from.origin===location.origin && (from.search || from.hash || !measured.has(normalize(from.pathname)))) return;
    } catch {return;}
  }
  if(!canStore || browserProtects() || preference==='off') return;
  const start=()=>{
    if(enabled || location.search || location.hash || browserProtects() || preference==='off' || document.visibilityState!=='visible') return;
    try {
      if(localStorage.getItem(key)==='off') return;
      // If the choice cannot be stored, do not start measurement.
      localStorage.setItem(shownKey,'seen');
      if(localStorage.getItem(shownKey)!=='seen') return;
    } catch {return;}
    const beacon=document.createElement('script');
    beacon.type='module';
    beacon.src='https://static.cloudflareinsights.com/beacon.min.js';
    beacon.referrerPolicy='no-referrer';
    beacon.setAttribute('data-cf-beacon',JSON.stringify({token:'91c6962293dc4116be4c2ea6b91564ca',spa:false}));
    enabled=true;
    document.body.append(beacon);
  };
  window.addEventListener('storage',event=>{
    if(event.key===key && event.newValue==='off'){
      preference='off';clearTimeout(timer);stopLoadedBeacon();
      update();
    }
  });
  if(seen){
    if(document.visibilityState==='visible') start();
    else document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')start();});
    return;
  }
  const note=document.createElement('aside');
  note.className='toolkit-analytics-note';
  note.setAttribute('aria-label','Analytics choices');
  note.innerHTML='<p>Toolkit uses Cloudflare to count page views and see how quickly public pages load. <a href="/privacy/#analytics">Privacy &amp; settings</a></p><div class="toolkit-analytics-actions"><button type="button" data-analytics-keep>That’s fine</button><button type="button" data-analytics-stop>Turn off analytics</button></div>';
  const announcement=document.createElement('p');
  announcement.className='toolkit-analytics-status';
  announcement.setAttribute('role','status');
  const spacer=document.createElement('div');
  spacer.className='toolkit-analytics-spacer';
  spacer.setAttribute('aria-hidden','true');
  document.body.append(note,spacer,announcement);
  const measure=()=>document.documentElement.style.setProperty('--toolkit-analytics-dock',Math.ceil(note.getBoundingClientRect().height)+'px');
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(note);
  measure();
  let restoreFocus=null;
  note.addEventListener('focusin',event=>{
    if(event.relatedTarget && !note.contains(event.relatedTarget)) restoreFocus=event.relatedTarget;
  });
  function dismiss(message){
    observer?.disconnect();
    note.remove();
    spacer.remove();
    document.documentElement.style.removeProperty('--toolkit-analytics-dock');
    if(restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    announcement.textContent=message;
  }
  note.querySelector('[data-analytics-stop]').addEventListener('click',()=>{
    set('off');
    dismiss(canStore?'Analytics is off in this browser.':'Analytics will not run on this page. Browser storage is unavailable.');
  });
  note.querySelector('[data-analytics-keep]').addEventListener('click',()=>{
    set('on');
    if(canStore)start();
    dismiss(canStore?'Analytics stays on. You can turn it off in Privacy & settings.':'Analytics will not run because browser storage is unavailable.');
  });
  const waitUntilVisible=()=>{
    clearTimeout(timer);
    if(document.visibilityState==='visible' && preference!=='off') timer=setTimeout(start,8000);
  };
  document.addEventListener('visibilitychange',waitUntilVisible);
  waitUntilVisible();
})();
