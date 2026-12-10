const icons = {
  clipboard: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 9H9v34h30V9h-7M18 5h12v9H18zM17 24h14M17 32h10"/></svg>',
  calendar: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="10" width="34" height="32" rx="3"/><path d="M15 5v10M33 5v10M7 20h34m-26 11 6 6 12-12"/></svg>',
  target: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="7"/><path d="M24 3v7M24 38v7M3 24h7M38 24h7"/></svg>',
  chart: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 39V9M8 39h33M13 32l8-9 7 5 11-15"/><path d="M32 13h7v7"/></svg>',
  connections: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="12" cy="24" r="5"/><circle cx="36" cy="12" r="5"/><circle cx="36" cy="36" r="5"/><path d="m17 22 14-8M17 26l14 8"/></svg>',
  search: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="21" cy="21" r="12"/><path d="m30 30 10 10M17 21h8M21 17v8"/></svg>',
  document: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 5h18l7 7v31H12zM30 5v8h7M18 21h13M18 28h13"/><circle cx="32" cy="36" r="7"/></svg>'
};

function renderTools() {
  const grid = document.querySelector('[data-tool-grid]');
  if (!grid || !Array.isArray(window.TOOLKIT_TOOLS)) return;
  grid.innerHTML = window.TOOLKIT_TOOLS.map((tool, index) => `
    <a class="tool-card${tool.variant === 'game' ? ' tool-card--game' : ''}" style="--tool-accent:${tool.accent}" href="${tool.url}" target="_blank" rel="noopener noreferrer" aria-label="${tool.title} — ${tool.cta} (opens in a new tab)">
      <div class="card-top"><span class="card-index">0${index + 1}</span><span class="tool-icon">${icons[tool.icon] || icons.target}</span></div>
      <div class="card-copy"><p class="category">${tool.category}</p><h3>${tool.title}</h3><p>${tool.description}</p></div>
      <div class="card-footer"><div class="tags">${(tool.tags || []).map(tag => `<span>${tag}</span>`).join('')}</div><span class="card-cta">${tool.cta} <span aria-hidden="true">→</span></span></div>
    </a>`).join('');
}

function setupTaskPicker() {
  const picker = document.querySelector('[data-task-picker]');
  if (!picker || !Array.isArray(window.TOOLKIT_TOOLS) || !window.TOOLKIT_TOOLS.length) return;
  const select = picker.querySelector('[data-task-select]');
  const link = picker.querySelector('[data-task-open]');
  const tasks = {
    'smart-target-builder': 'Write SMART targets',
    'progress-tracking-builder': 'Track learner progress',
    'ehcp-outcome-cruncher': 'Work with EHCP outcomes',
    'cpd-finder': 'Find professional development',
    'assessment-record-builder': 'Create assessment records',
    'exam-booker': 'Prepare an exam request',
    'evidence-please': 'Practise checking evidence',
    'riverside-service-desk': 'Practise IT support',
    'opportunity-finder': 'Find work experience'
  };
  const tools = window.TOOLKIT_TOOLS;
  tools.forEach(tool => {
    const option = document.createElement('option');
    option.value = tool.id;
    option.textContent = tasks[tool.id] || tool.title;
    select.append(option);
  });
  const update = () => {
    const tool = tools.find(item => item.id === select.value);
    if (!tool) return;
    link.href = tool.url;
    link.setAttribute('aria-label', `${tool.cta}: ${tool.title} (opens in a new tab)`);
    link.firstChild.textContent = `${tool.cta} `;
  };
  select.addEventListener('change', update);
  update();
  picker.hidden = false;
}

function cleanSummary(message) {
  const firstLine = String(message || '').split('\n')[0].replace(/^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\([^)]*\))?!?:\s*/i, '');
  return firstLine ? firstLine.charAt(0).toUpperCase() + firstLine.slice(1) : 'Project update';
}

function renderUpdates(items) {
  const region = document.querySelector('[data-updates]');
  if (!region) return;
  if (!Array.isArray(items) || !items.length) {
    region.innerHTML = '<div class="updates-state"><strong>No updates yet.</strong><span>Recent changes to the tools will appear here automatically.</span></div>';
    return;
  }
  region.innerHTML = items.slice(0, 8).map(item => {
    const date = new Date(item.timestamp);
    const dateText = Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
    return `<article class="update-item"><div><span class="update-tool">${item.tool || item.repository || 'Toolkit'}</span><time datetime="${item.timestamp || ''}">${dateText}</time></div><h3>${cleanSummary(item.summary || item.message || item.title)}</h3>${item.url ? `<a href="${item.url}" target="_blank" rel="noopener noreferrer" aria-label="View update for ${item.tool || item.repository}">View change <span aria-hidden="true">↗</span></a>` : ''}</article>`;
  }).join('');
}

async function loadUpdates() {
  const region = document.querySelector('[data-updates]');
  if (!region || region.getAttribute('aria-busy') === 'true') return;
  const retrying = region.contains(document.activeElement);
  region.setAttribute('aria-busy', 'true');
  region.innerHTML = '<div class="updates-state">Checking for recent updates…</div>';
  try {
    const response = await fetch('data/updates.json', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('No updates file');
    const data = await response.json();
    const items = Array.isArray(data) ? data : data.updates;
    if (!Array.isArray(items)) throw new Error('Invalid updates data');
    renderUpdates(items);
    if (retrying) {
      const heading = document.querySelector('#updates-title');
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  } catch (_) {
    region.innerHTML = '<div class="updates-state"><strong>Updates couldn’t be loaded.</strong><span>The tools are still available. Check your connection and try again.</span><button class="button retry-button" type="button" data-retry-updates>Try again</button></div>';
    const retry = region.querySelector('[data-retry-updates]');
    retry.addEventListener('click', loadUpdates);
    if (retrying) retry.focus({ preventScroll: true });
  } finally {
    region.setAttribute('aria-busy', 'false');
  }
}

function setupNavigation() {
  const button = document.querySelector('[data-menu-button]');
  const nav = document.querySelector('[data-nav]');
  if (!button || !nav) return;
  button.addEventListener('click', () => { const open = button.getAttribute('aria-expanded') === 'true'; button.setAttribute('aria-expanded', String(!open)); nav.classList.toggle('is-open', !open); });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { button.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      button.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
      button.focus();
    }
  });
}

function setupTileLight() {
  const cards = [...document.querySelectorAll('.tool-card')];
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame = 0, pointer = null, lastRipple = 0;
  const ripples = new Map();
  const clear = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = null;
    cards.forEach(card => card.style.setProperty('--light-on', '0'));
    ripples.forEach(({animation}) => animation?.cancel());
  };
  function paint(now) {
    frame = 0;
    if (!pointer || !enabled.matches) return;
    // Read geometry together before writing styles; no idle animation loop.
    const positions = cards.map(card => ({card, rect: card.getBoundingClientRect()}));
    positions.forEach(({card, rect}) => {
      const x = pointer.x - rect.left, y = pointer.y - rect.top;
      const nearby = rect.bottom > 0 && rect.top < innerHeight && x > -180 && y > -180 && x < rect.width + 180 && y < rect.height + 180;
      card.style.setProperty('--light-on', nearby ? '1' : '0');
      if (!nearby) return;
      card.style.setProperty('--light-x', `${x}px`);
      card.style.setProperty('--light-y', `${y}px`);
      if (x < 0 || y < 0 || x > rect.width || y > rect.height || now - lastRipple < 800) return;
      let ripple = ripples.get(card);
      if (ripple && Math.hypot(x - ripple.x, y - ripple.y) < 90) return;
      if (!ripple) {
        const element = document.createElement('span');
        element.className = 'tile-ripple';
        element.setAttribute('aria-hidden', 'true');
        card.append(element);
        ripple = {element};
        ripples.set(card, ripple);
      }
      ripple.animation?.cancel();
      ripple.x = x; ripple.y = y;
      ripple.element.style.left = `${x - 120}px`;
      ripple.element.style.top = `${y - 120}px`;
      ripple.animation = ripple.element.animate([
        {transform: 'scale(.15)', opacity: 0},
        {transform: 'scale(.5)', opacity: .45, offset: .2},
        {transform: 'scale(2.4)', opacity: 0}
      ], {duration: 1000, easing: 'cubic-bezier(.2,.7,.3,1)'});
      lastRipple = now;
    });
  }
  document.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch') return;
    pointer = {x: event.clientX, y: event.clientY};
    if (!frame) frame = requestAnimationFrame(paint);
  }, {passive: true});
  document.documentElement.addEventListener('pointerleave', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('scroll', clear, {passive: true});
  enabled.addEventListener('change', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
}

renderTools();
setupTileLight();
setupTaskPicker();
loadUpdates();
setupNavigation();
document.querySelector('[data-year]').textContent = new Date().getFullYear();
