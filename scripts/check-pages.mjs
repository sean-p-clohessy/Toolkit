import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(process.argv[2] || '.');
const read = async (file) => readFile(resolve(root, file), 'utf8');
const requireFile = async (file) => assert((await stat(resolve(root, file))).isFile(), file);
const has = async (file, expression) => assert.match(await read(file), expression, file);
const front = await read('index.html');
assert(!/hits\.sh|data-visits|visits\.js/.test(front), 'Homepage must not load the retired counter');
assert.match(front, /href="\/privacy\/"/);
assert.match(front, /href="\/feedback\/"/);
assert.match(front, /edutools-coffee-notice-v1/);
assert.match(front, /\/assets\/js\/analytics\.js/);
await has('privacy/index.html', /data-analytics-off/);
const catalogue = await read('assets/js/app.js');
assert.match(catalogue, /aria-label="View change for /);
await has('privacy/index.html', /GitHub Pages data collection/);
await has('feedback/index.html', /github\.com\/sean-p-clohessy\/Toolkit\/issues\/new/);
await has('404.html', /name="robots" content="noindex"/);
await has('robots.txt', /Sitemap: https:\/\/edutools\.uk\/sitemap\.xml/);
await has('sitemap.xml', /<loc>https:\/\/edutools\.uk\/itsupport\/<\/loc>/);
await has('os/index.html', /Riverside OS Lab/);
await has('sddp/index.html', /lessons\/week-1-lesson-content-2\.html/);
await requireFile('sddp/lessons/week-1-lesson-content-2.html');
for (const file of ['os/index.html', 'sddp/index.html', 'itsupport/index.html']) {
  const html = await read(file);
  assert(!/data-coffee-note|hits\.sh|analytics\.js|cloudflareinsights/.test(html), file + ' must stay free of donation prompts and counters');
  const src = html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi);
  for (const [, url] of src) {
    if (/^(https?:)?\/\//.test(url)) continue;
    const path = new URL(url, 'https://edutools.uk/'+file).pathname;
    await requireFile(path.slice(1));
  }
}
const config = await read('assets/js/config.js');
for (const slug of ['smarttargets','progresstracking','ehcp','cpd','assessment','exambooker','evidence-please']) {
  assert(config.includes('url: "/'+slug+'/"'), 'Catalogue must point to /'+slug+'/');
  const entry = await read(slug+'/index.html');
  assert(!/hits\.sh|data-visits|visits\.js/.test(entry), slug+' must not load a visit counter');
  assert(entry.includes('https://edutools.uk/'+slug+'/'), slug+' canonical is missing');
  assert.match(entry, /\/assets\/js\/analytics\.js/, slug+' analytics settings loader missing');
}
await requireFile('cpd/data/opportunities.json');
console.log('Pages artifact: privacy, feedback, 404, sitemap, catalogue and learner entrypoints passed');
