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
  function set(value){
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
      preference='off';clearTimeout(timer);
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
  note.innerHTML='<p>Toolkit uses Cloudflare to count page views and see how quickly public pages load. <a href="/privacy/#analytics">Privacy &amp; settings</a></p><button type="button">Turn off analytics</button>';
  document.body.prepend(note);
  note.querySelector('button').addEventListener('click',event=>{
    set('off');
    note.querySelector('p').textContent=canStore?'Analytics is off in this browser.':'Analytics will not run on this page. Browser storage is unavailable.';
    event.currentTarget.hidden=true;
    note.tabIndex=-1;
    note.focus({preventScroll:true});
  });
  const waitUntilVisible=()=>{
    clearTimeout(timer);
    if(document.visibilityState==='visible' && preference!=='off') timer=setTimeout(start,8000);
  };
  document.addEventListener('visibilitychange',waitUntilVisible);
  waitUntilVisible();
})();
