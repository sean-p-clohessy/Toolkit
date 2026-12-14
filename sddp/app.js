(() => {
  'use strict';
  const KEY = 'edutools-sddp-progress-v1';
  let state = { reviewed: [], last: null }, storageOK = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.reviewed)) state = { reviewed: saved.reviewed.filter(x => typeof x === 'string'), last: typeof saved.last === 'string' ? saved.last : null };
  } catch { storageOK = false; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { storageOK = false; } }
  const e = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const page = document.body.dataset.page;
  // Keep the original links usable without JS; create players only on request.
  document.querySelectorAll('.lesson-body a[href]').forEach(link => {
    let url;
    try { url = new URL(link.href); } catch { return; }
    const host = url.hostname.toLowerCase();
    const youtubeHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];
    let id;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (youtubeHosts.includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (/^\/(embed|shorts)\//.test(url.pathname)) id = url.pathname.split('/')[2];
    }
    if (!/^[\w-]{11}$/.test(id || '')) return;
    const table = link.closest('table');
    if (table && Array.from(table.rows).every(row => row.cells.length === 1 && row.cells[0].colSpan === 1)) table.classList.add('video-table');
    const rawTime = url.searchParams.get('start') || url.searchParams.get('t') || new URLSearchParams(url.hash.slice(1)).get('t') || '';
    let start = 0;
    if (/^\d+$/.test(rawTime)) start = Number(rawTime);
    else if (/^(?:\d+h)?(?:\d+m)?(?:\d+s)?$/.test(rawTime)) {
      start = Number(rawTime.match(/(\d+)h/)?.[1] || 0) * 3600 + Number(rawTime.match(/(\d+)m/)?.[1] || 0) * 60 + Number(rawTime.match(/(\d+)s/)?.[1] || 0);
    }
    const originalTitle = link.textContent.trim().replace(/\s+/g, ' ');
    const title = originalTitle && !/^https?:\/\//.test(originalTitle) ? originalTitle : 'Supporting lesson video';
    const card = document.createElement('span');
    card.className = 'video-card';
    card.innerHTML = `<span class="video-stage"><button class="video-load" type="button" aria-label="${e('Load video: '+title)}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async"><span class="video-shade"></span><span class="video-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9 5 11 7-11 7z"/></svg></span><span class="video-prompt">Load video</span></button></span><span class="video-caption"><strong>${e(title)}</strong><a class="video-fallback" href="${e(link.href)}" target="_blank" rel="noopener noreferrer">Watch on YouTube<span class="sr-only">: ${e(title)} (opens in a new tab)</span></a></span><span class="video-note">Player loads when selected. Then press play to watch.</span>`;
    card.querySelector('img').addEventListener('error', event => { event.currentTarget.hidden = true; });
    card.querySelector('button').addEventListener('click', () => {
      const frame = document.createElement('iframe');
      const source = new URL('https://www.youtube-nocookie.com/embed/'+id);
      source.searchParams.set('autoplay', '0');
      source.searchParams.set('playsinline', '1');
      source.searchParams.set('rel', '0');
      if (start > 0 && Number.isSafeInteger(start)) source.searchParams.set('start', String(start));
      frame.src = source.href;
      frame.title = title+' — YouTube video';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.tabIndex = 0;
      card.querySelector('.video-stage').replaceChildren(frame);
      card.querySelector('.video-note').textContent = 'Use the player controls to watch. If playback is unavailable, use Watch on YouTube.';
      frame.focus({preventScroll:true});
    }, {once:true});
    link.replaceWith(card);
  });
  const review = document.querySelector('[data-complete]');
  if (page && review) {
    state.last = page; save();
    const update = () => {
      const done = state.reviewed.includes(page);
      review.textContent = done ? 'Reviewed · mark unread' : 'Mark as reviewed';
      review.setAttribute('aria-pressed', String(done));
      document.getElementById('review-status').textContent = storageOK ? (done ? 'Progress saved on this device' : 'Saved in this browser') : 'Storage unavailable — progress lasts for this page only';
    };
    update();
    review.addEventListener('click', () => { state.reviewed = state.reviewed.includes(page) ? state.reviewed.filter(x => x !== page) : [...state.reviewed, page]; save(); update(); });
    document.querySelector('[data-print]').addEventListener('click', () => window.print());
  }
  if (!window.SDDP) return;
  const {pages, groups, resources} = window.SDDP;
  state.reviewed = state.reviewed.filter(id => pages.some(p => p.id === id));
  document.querySelector('[data-done]').textContent = state.reviewed.length;
  document.getElementById('course-progress').value = state.reviewed.length;
  if (!storageOK) document.getElementById('storage-note').textContent = 'Browser storage is unavailable. Progress cannot be saved.';
  const last = pages.find(p => p.id === state.last);
  if (last) { const a = document.getElementById('continue-link'); a.href = last.href; a.textContent = 'Continue learning'; }
  const results = document.getElementById('results'), search = document.getElementById('search');
  let view = 'learn', selectedWeek = null;
  const symbols = {
    lesson:'<path d="M4 3h9l4 4v14H4zM13 3v5h4M7 12h7M7 16h7"/>',
    practice:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
    exam:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M8 11h8M8 16h8"/>'
  };
  function row(p) {
    const done = state.reviewed.includes(p.id);
    return `<a class="lesson-row" href="${e(p.href)}"><span class="row-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${done?'<path d="m5 12 4 4L19 6"/>':symbols[p.kind] || symbols.lesson}</svg></span><span class="row-copy"><strong>${e(p.title)}</strong><small>${p.week ? 'Week '+p.week : 'Start here'} · ${p.kind === 'practice'?'Activity':p.kind==='exam'?'Exam resource':'Lesson'}</small></span><span class="kind-badge ${done?'done':''}">${done?'Reviewed':'Open'}</span></a>`;
  }
  function fileRow(r) {
    const size = r.type === 'WEB' ? 'External website' : r.bytes > 1e6 ? (r.bytes / 1e6).toFixed(1)+' MB' : Math.max(1, Math.round(r.bytes/1000))+' KB';
    return `<a class="lesson-row" href="${e(r.href)}" target="_blank" rel="noopener noreferrer"><span class="file-type">${e(r.type)}</span><span class="row-copy"><strong>${e(r.title)}</strong><small>${size} · Opens in a new tab</small></span><span class="kind-badge">${r.type==='WEB'?'Open site':'View file'}</span></a>`;
  }
  function render() {
    const q = search.value.trim().toLocaleLowerCase(), terms=q.split(/\s+/).filter(Boolean);
    const matches = p => terms.every(t => (p.title+' '+(p.text||'')).toLocaleLowerCase().includes(t));
    const titles = {learn:['Your learning path','One topic at a time.'],practice:['Coding practice','Learn by building.'],exam:['Exam preparation','Practise. Review. Improve.'],resources:['Resource library','Everything to hand.']};
    document.getElementById('view-kicker').textContent=titles[view][0];document.getElementById('view-title').textContent=titles[view][1];
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===view)));
    document.querySelectorAll('.side-link').forEach(a => {if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.getElementById('expand-all').hidden=view!=='learn'||!!q;
    let output='',count=0;
    if(view==='learn') {
      for(const g of groups) {
        const list=pages.filter(p=>p.week===g.week&&matches(p));
        if(!list.length)continue;count+=list.length;
        const done=list.filter(p=>state.reviewed.includes(p.id)).length;
        output+=`<details class="week" id="week-${g.week}" ${q||selectedWeek===g.week||(!selectedWeek&&g.week===0)?'open':''}><summary><span class="week-tag">${g.week?'WEEK':'UNIT'}<strong>${g.week||'4'}</strong></span><span class="week-title"><strong>${e(g.title)}</strong><small>${list.length} ${list.length===1?'page':'pages'}${done?' · '+done+' reviewed':''}</small></span><span class="chevron" aria-hidden="true"></span></summary>${g.description?'<p class="week-intro">'+e(g.description)+'</p>':''}<div>${list.map(row).join('')}</div></details>`;
      }
    } else if(view==='practice') {
      output='<p class="section-intro">Open a challenge, plan your approach, then build and test your solution in your Python editor.</p>';
      for(const g of groups) {
        const list=pages.filter(p=>p.week===g.week&&p.kind==='practice'&&matches(p));
        if(!list.length)continue;count+=list.length;
        output+=`<h3 class="resource-heading">Week ${g.week} · ${e(g.title)}</h3><div class="resource-list">${list.map(row).join('')}</div>`;
      }
    } else {
      if(view==='exam') {
        const list=pages.filter(p=>(p.kind==='exam'||p.week===14||p.week===15)&&matches(p));count+=list.length;
        output='<p class="section-intro">Use a question paper to practise, then check your approach against the mark scheme and examiner feedback. Confirm your exam arrangements with your tutor.</p>';
        if(list.length)output+='<div class="resource-list">'+list.map(row).join('')+'</div>';
      }
      for(const [kind,label] of [['exam','Question papers'],['reference','Mark schemes, reports & worked reference'],['resource','Guidance & supporting files']]) {
        const list=resources.filter(r=>r.kind===kind&&matches(r));count+=list.length;
        if(list.length)output+=`<h3 class="resource-heading">${label}</h3><div class="resource-list">${list.map(fileRow).join('')}</div>`;
      }
    }
    if(!count) output='<div class="empty"><h3>No matches found.</h3><p>Try a topic such as “pseudocode”, “testing” or “lists”, or switch to another view.</p><button class="quiet-button" id="clear-search">Clear search</button></div>';
    results.innerHTML=output;
    document.getElementById('result-count').textContent=count+' '+(view==='learn' || view==='practice'?'pages':'items');
    document.getElementById('clear-search')?.addEventListener('click',()=>{search.value='';render();search.focus();});
    document.getElementById('expand-all').textContent='Expand all weeks';
  }
  function route(scroll=false) {
    const hash=location.hash.slice(1);selectedWeek=null;
    if(/^week-\d+$/.test(hash)){view='learn';selectedWeek=Number(hash.slice(5));}
    else view=['learn','practice','exam','resources'].includes(hash)?hash:'learn';
    search.value='';render();
    if(scroll) {
      const target=selectedWeek!==null?document.getElementById('week-'+selectedWeek):document.getElementById('main');
      target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    }
  }
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.view;}));
  search.addEventListener('input',render);
  document.getElementById('expand-all').addEventListener('click',ev=>{const all=[...results.querySelectorAll('details')];const expand=all.some(d=>!d.open);all.forEach(d=>d.open=expand);ev.currentTarget.textContent=expand?'Collapse all weeks':'Expand all weeks';});
  window.addEventListener('hashchange',()=>route(true));route(Boolean(location.hash));
})();
