import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const output = resolve(process.argv[2]);
const sources = resolve(process.argv[3]);
const local = process.argv.includes('--local');
const owner = 'sean-p-clohessy';
const tools = [
  { name: 'SMARTTargetBuilder', slug: 'smarttargets', ref: '2a4d5c8b535be334d40a16b5a12c157c58f78c7b', files: ['index.html','app.js','styles.css','data'], tracker: 'visits', test: ['node','tests/validate-data.mjs'] },
  { name: 'ProgressPointBuilder', slug: 'progresstracking', ref: '8b37448178f9d820516a5022ca825a5d255bcdbc', files: ['index.html','css','js'], tracker: 'visits' },
  { name: 'EHCP-Outcome-Cruncher', slug: 'ehcp', ref: 'e55491995308caf03e71b0840a98b560049adf3a', files: ['index.html','app.js','styles.css'], smartLink: true },
  { name: 'CPD-Finder', slug: 'cpd', ref: 'd44df2ec8455effd49781ca4f1885603f1a20c83', dir: 'public', files: ['index.html','app.js','date-utils.js','styles.css','data'], tracker: 'cpd' },
  { name: 'AssessmentRecordBuilder', slug: 'assessment', ref: '1dc5ff39cdd3e90a3f82e4ca9b95fe5ad0140fdd', files: ['index.html','script.js','styles.css','docx-export.js','data','vendor'], test: ['node','qa-export-test.cjs'] },
  { name: 'exam-booker', slug: 'exambooker', ref: '3b9201ac94180949a9ea845d24a32ae6f12950c0', dir: 'dist', pkg: 'pnpm' },
  { name: 'evidence-please', slug: 'evidence-please', ref: '702c2dc6cc2fa6f66bedbad6ac8c5b3c675397e1', dir: 'dist', pkg: 'npm' }
];

function run(cwd, executable, ...args) {
  execFileSync(executable, args, { cwd, stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
}
function verify(cwd, ref) {
  const sha = execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim();
  assert.equal(sha,ref,cwd+' is not the pinned source revision');
}
async function replaceIn(file, transform) {
  const before=await readFile(file,'utf8');
  const after=transform(before);
  if (after!==before) await writeFile(file,after);
}
function validFeed(text) {
  assert(text.length<2_000_000,'CPD feed too large');
  const j=JSON.parse(text);
  const timestamp=Date.parse(j.generatedAt);
  assert(j.schemaVersion===1 && Number.isFinite(timestamp) && timestamp <= Date.now()+86_400_000);
  assert(Array.isArray(j.opportunities) && j.opportunities.length <= 15_000);
  for (const e of j.opportunities) {
    assert(typeof e.id==='string' && typeof e.title==='string' && typeof e.provider==='string');
    assert(/^https?:\/\//i.test(e.url));
  }
  return {text,timestamp};
}
async function readFeed(url) {
  const response=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok) throw Error('HTTP '+response.status);
  return validFeed(await response.text());
}
async function refreshCPD(target) {
  const path=join(target,'data','opportunities.json');
  const good=validFeed(await readFile(path,'utf8'));
  if(local) return;
  const options=await Promise.allSettled([
    readFeed('https://raw.githubusercontent.com/sean-p-clohessy/CPD-Finder/main/public/data/opportunities.json'),
    readFeed('https://edutools.uk/cpd/data/opportunities.json')
  ]);
  const candidates=[good,...options.filter(x=>x.status==='fulfilled').map(x=>x.value)];
  const newest=candidates.sort((a,b)=>b.timestamp-a.timestamp)[0];
  await writeFile(path,newest.text);
  console.log('CPD dataset '+new Date(newest.timestamp).toISOString()+'; valid remote sources '+(candidates.length-1));
}
function removeTracker(html, type) {
  return html.replace(/^\s*<script\b[^>\n]*\bsrc=["'](?:\.\/)?visits\.js(?:\?[^"']*)?["'][^>\n]*><\/script>\s*$/gmi,'')
    .replace(/^\s*<link\b[^>\n]*\bhref=["'](?:\.\/)?visits\.css(?:\?[^"']*)?["'][^>\n]*>\s*$/gmi,'')
    .replace(type==='cpd'?/<div\b[^>]*\bid="visit-counter"[^>]*>[\s\S]*?<\/div>/i:/<(div|footer)\b[^>]*\bdata-visits(?:\s|=)[^>]*>[\s\S]*?<\/\1>/i,'');
}
await mkdir(output,{recursive:true});
await mkdir(sources,{recursive:true});
for (const tool of tools) {
  const checkout=join(sources,tool.name);
  if(!local) {
    await mkdir(checkout,{recursive:true});
    run(checkout,'git','init','--quiet');
    run(checkout,'git','fetch','--depth=1','https://github.com/'+owner+'/'+tool.name+'.git',tool.ref);
    run(checkout,'git','-c','advice.detachedHead=false','checkout','--quiet','--detach','FETCH_HEAD');
  }
  verify(checkout,tool.ref);
  if(tool.name === 'AssessmentRecordBuilder') await mkdir(join(checkout,'qa'),{recursive:true});
  if(tool.test) run(checkout,...tool.test);
  if(!local && tool.pkg==='pnpm') {
    run(checkout,'npx','--yes','pnpm@11.19.0','install','--frozen-lockfile');
    run(checkout,'npx','--yes','pnpm@11.19.0','test');
    run(checkout,'npx','--yes','pnpm@11.19.0','build');
  }
  if(!local && tool.pkg==='npm') {
    run(checkout,'npm','ci','--no-audit','--no-fund');
    run(checkout,'npm','test');
    run(checkout,'npm','run','build');
  }
  const from=tool.dir?join(checkout,tool.dir):checkout;
  const dest=join(output,tool.slug);
  await mkdir(dest,{recursive:true});
  if (tool.files) {
    for (const file of tool.files) await cp(join(from,file),join(dest,file),{recursive:true});
  } else {
    await cp(from,dest,{recursive:true});
  }
  const entry=join(dest,'index.html');
  if(tool.tracker) await replaceIn(entry,s=>removeTracker(s,tool.tracker));
  if(tool.smartLink) {
    for(const file of ['index.html','app.js']) {
      await replaceIn(join(dest,file),s=>s.replaceAll('https://sean-p-clohessy.github.io/SMARTTargetBuilder/','/smarttargets/'));
    }
  }
  if(tool.tracker==='cpd') await refreshCPD(dest);
  await replaceIn(entry,s=>s.replace(/<\/head>/i,'  <link rel="canonical" href="https://edutools.uk/'+tool.slug+'/">\n</head>'));
  // Only these allowlisted catalogue entries get the measurement loader.
  await replaceIn(entry,s=>s.replace(/<\/head>/i,'  <link rel="stylesheet" href="/assets/css/analytics.css?v=2">\n</head>')
    .replace(/<\/body>/i,'  <p class="toolkit-analytics-link"><a href="/privacy/#analytics">Privacy &amp; analytics settings</a></p>\n  <script defer src="/assets/js/analytics.js?v=3"></script>\n</body>'));
  const html=await readFile(entry,'utf8');
  assert(!/hits\.sh|data-visits|visits\.js/.test(html),tool.slug+' must not load a visit counter');
  for (const [,url] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gi)) {
    if (/^(?:https?:)?\/\//i.test(url) || /^(?:data:|#)/.test(url) || /^\/assets\/(?:js\/analytics\.js|css\/analytics\.css)\?v=(?:2|3)$/.test(url)) continue;
    const p=new URL(url,'https://edutools.uk/'+tool.slug+'/').pathname;
    assert(p.startsWith('/'+tool.slug+'/'),tool.slug+' has an out-of-scope asset: '+url);
    assert((await stat(join(output,p))).isFile(),'Asset missing: '+p);
  }
  console.log('Published artifact /'+tool.slug+'/ from '+tool.ref.slice(0,8));
}
