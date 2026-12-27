import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { GUIDES, PLAIN, TOOLS } from './content.mjs';
/* When AdSense gives you a publisher ID, write it here, for example 'ca-pub-1234567890123456', and build again. This adds the ad script and ads.txt. */
export const ADSENSE = '';
const GA = 'G-NBRHS1STBK', BASE = 'https://json.best', DATE = '2026-12-27';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[^)\s]*|https:[^)\s]+)\)/g, (_, t, h) => `<a href="${h}"${h[0] === '/' ? '' : ' rel="noopener"'}>${t}</a>`);
const v = f => `/assets/${f}?v=${createHash('md5').update(fs.readFileSync(path.join(OUT, 'assets', f))).digest('hex').slice(0, 8)}`;
fs.writeFileSync(path.join(OUT, 'assets/app.js'), fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8').replace(/from '\.\/(core|levels)\.js[^']*'/g, (_, f) => `from '.${v(f + '.js').slice(7)}'`));
const body = b => b.map(([k, x]) => k === 'h' ? `<h2>${rich(x)}</h2>` : k === 'p' ? `<p>${rich(x)}</p>` : k === 'code' ? `<pre class="code" tabindex="0">${esc(x)}</pre>` : `<ul>${x.map(i => `<li>${rich(i)}</li>`).join('')}</ul>`).join('\n');
const LOGO = '<svg viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="7" fill="#ffd938"/><path d="M14 8c-3 0-4 1.200-4 4v2c0 2-.8 3-2.500 3 1.700 0 2.500 1 2.500 3v2c0 2.800 1 4 4 4M20 8c3 0 4 1.200 4 4v2c0 2 .8 3 2.500 3-1.700 0-2.500 1-2.500 3v2c0 2.800-1 4-4 4" fill="none" stroke="#14171c" stroke-width="2.800" stroke-linecap="round"/></svg>';

function page(p, main, type, extra = []) {
  const url = BASE + p.path, org = { '@type': 'Person', '@id': 'https://zainabbastahir.com/#zain', name: 'Zain Abbas Tahir', url: 'https://zainabbastahir.com/' };
  const crumbs = p.path === '/' ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'json.best', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: p.h1, item: url }] }];
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', '@id': BASE + '/#site', url: BASE + '/', name: 'json.best', publisher: org }, ...crumbs, ...extra] }).replace(/</g, '\\u003c');
  const links = l => l.map(([h, t]) => `<a href="${h}"${h === p.path ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const nav = links(TOOLS.map(t => [t.path, t.nav]));
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="${type === 'guide' ? 'article' : 'website'}"><meta property="og:site_name" content="json.best"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/assets/share.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#14171c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${v('style.css')}">
<script type="application/ld+json">${ld}</script>
<script async src="${v('site.js')}" data-ga="${GA}"></script>${ADSENSE ? `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar"><a class="logo" href="/">${LOGO}json.best</a><nav aria-label="Tools">${nav}</nav><details class="menu right phone"><summary>${TOOLS.find(t => t.path === p.path)?.nav || 'Tools'}</summary><div>${nav}</div></details></div></header>
<main id="main">
${main}
</main>
<footer><div class="wrap foot"><div><p class="logo">${LOGO}json.best</p><p>Free JSON tools that run in your browser. Your data is never uploaded.</p></div><nav aria-label="Guides"><strong>Guides</strong>${links(GUIDES.map(g => [g.path, { '/guides/common-json-errors/': 'Common JSON errors', '/guides/json-from-ai/': 'Reliable JSON from AI', '/guides/json-vs-csv/': 'JSON or CSV?', '/guides/what-is-json/': 'What is JSON?' }[g.path]]))}</nav><nav aria-label="About"><strong>About</strong>${links([['/about/', 'About'], ['/contact/', 'Contact'], ['/privacy/', 'Privacy'], ['/terms/', 'Terms']])}</nav></div></footer>${type === 'tool' ? `\n<script type="module" src="${v('app.js')}"></script>` : ''}
</body>
</html>
`;
  const f = path.join(OUT, p.path.endsWith('/') ? p.path + 'index.html' : p.path); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
}

const tab = (id, t, view) => `<button type="button" role="tab" data-view="${id}" aria-selected="${id === view}">${t}</button>`;
const btn = (id, t, need, cls = '') => `<button type="button" data-do="${id}"${need ? ' data-need disabled' : ''}${cls ? ` class="${cls}"` : ''}>${t}</button>`;
function tool(t) {
  const two = t.mode === 'diff', indent = '<label class="pick">Indent <select id="indent"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tabs</option></select></label>', sep = '<label class="pick">Between columns <select id="sep"><option value="comma">Comma</option><option value="semicolon">Semicolon</option><option value="tab">Tab</option></select></label>';
  const main = { view: btn('format', 'Format', 0, 'main'), format: btn('format', 'Format', 0, 'main') + btn('minify', 'Minify'), validate: btn('repair', 'Repair', 0, 'main'), repair: btn('copy', 'Copy the repaired JSON', 1, 'main'), csv: btn('csv', 'Save CSV', 1, 'main'), excel: btn('xlsx', 'Save Excel', 1, 'main'), diff: btn('swap', 'Swap sides', 0, 'main') }[t.mode];
  const sample = t.mode === 'view' ? `<details class="menu"><summary>Examples</summary><div>${[['deep', 'Company with many levels'], ['shop', 'Simple orders'], ['sales', 'Sales for a chart'], ['places', 'Places for a map'], ['broken', 'Broken JSON from an AI']].map(([s, n]) => `<button type="button" data-do="sample" data-sample="${s}">${n}</button>`).join('')}</div></details>` : `<button type="button" data-do="sample" data-sample="${t.start}">Example</button>`;
  const tabs = two ? '' : `<div class="tabs" role="tablist" aria-label="View">${(t.mode === 'csv' ? [['csv', 'CSV'], ['table', 'Table'], ['tree', 'Tree']] : t.mode === 'view' ? [['table', 'Table'], ['tree', 'Tree'], ['chart', 'Chart'], ['map', 'Map'], ['text', 'Text'], ['stats', 'Numbers']] : t.mode === 'excel' ? [['table', 'Table'], ['tree', 'Tree'], ['text', 'Text']] : [['text', 'Text'], ['tree', 'Tree'], ['table', 'Table']]).map(([a, b]) => tab(a, b, t.view)).join('')}</div>`;
  const down = two ? btn('copy', 'Copy result', 1) : `${t.mode === 'repair' ? '' : btn('copy', 'Copy', 1)}<details class="menu right"><summary>Save as</summary><div>${btn('json', 'JSON file', 1)}${btn('csv', 'CSV file', 1)}${btn('xlsx', 'Excel file', 1)}${btn('pdf', 'Print or PDF', 1)}</div></details>`;
  const faq = t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  page(t, `<section class="wrap top"><h1>${t.h1}</h1><p class="lead">${t.lead}</p></section>
<section class="tool wrap" id="tool" data-mode="${t.mode}" data-view="${t.view}" data-start="${t.start}" aria-label="${t.h1}">
<div class="switch"><button type="button" data-pane-to="in" aria-pressed="false">${two ? 'Both files' : 'Your JSON'}</button><button type="button" data-pane-to="out" aria-pressed="true">Result</button>${two ? '' : '<button type="button" class="main" data-do="paste">Paste</button>'}</div>
<div class="pane left"><div class="tools">${main}${sample}${btn('open', 'Open file')}${btn('clear', 'Clear')}${['format', 'repair'].includes(t.mode) ? indent : ''}${t.mode === 'csv' ? sep : ''}</div>
<label class="hidden" for="in">${two ? 'The old JSON' : 'Your JSON'}</label><textarea id="in" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${two ? 'Old JSON' : 'Paste JSON here, or drop a file'}"></textarea>${two ? '<label class="hidden" for="in2">The new JSON</label><textarea id="in2" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="New JSON"></textarea>' : ''}</div>
<div id="split" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Move the line between the two sides" aria-valuemin="20" aria-valuemax="75" aria-valuenow="38"></div>
<div class="pane right"><div class="tools">${tabs}<span class="end">${down}</span></div><p class="msg" id="msg" role="status">Loading</p><div class="out" id="out"></div></div>
<input type="file" id="file" accept=".json,.txt,.jsonl,.ndjson,.geojson,application/json,text/plain" hidden></section>
<article class="wrap text">${body(t.body)}<h2>Questions</h2>${faq}
<h2>More JSON tools</h2><ul class="more">${TOOLS.filter(x => x !== t).map(x => `<li><a href="${x.path}">${x.h1}</a> <span>${x.lead}</span></li>`).join('')}</ul></article>`, 'tool', [
    { '@type': 'WebApplication', name: t.h1 + ' | json.best', url: BASE + t.path, applicationCategory: 'DeveloperApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: t.desc },
    { '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]);
}
TOOLS.forEach(tool);
for (const g of GUIDES) page(g, `<article class="wrap text guide"><p class="crumb"><a href="/">json.best</a> / <a href="/guides/">Guides</a></p><h1>${g.h1}</h1><p class="lead">${g.lead}</p><p class="by">By <a href="/about/">Zain Abbas Tahir</a>, ${new Date(DATE).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>${body(g.body)}</article>`, 'guide', [{ '@type': 'Article', headline: g.h1, description: g.desc, datePublished: DATE, dateModified: DATE, image: BASE + '/assets/share.png', author: { '@type': 'Person', name: 'Zain Abbas Tahir', url: 'https://zainabbastahir.com/' }, mainEntityOfPage: BASE + g.path }]);
page({ path: '/guides/', title: 'JSON Guides in Plain English | json.best', h1: 'JSON guides', desc: 'Short guides about JSON: common errors, reliable JSON from AI, JSON or CSV, and the basics.' }, `<article class="wrap text guide"><h1>JSON guides in plain English</h1><p class="lead">Short, with examples, and without extra words.</p><ul class="more">${GUIDES.map(g => `<li><a href="${g.path}">${g.h1}</a> <span>${g.lead}</span></li>`).join('')}</ul></article>`, 'plain');
for (const p of PLAIN) page(p, `<article class="wrap text guide"><h1>${p.h1}</h1><p class="lead">${p.lead}</p>${body(p.body)}</article>`, 'plain');
page({ path: '/404.html', title: 'Page not found | json.best', h1: 'Page not found', desc: 'This page does not exist.', noindex: true }, '<article class="wrap text guide"><h1>This page does not exist</h1><p class="lead">The address may be old. <a href="/">Open the JSON viewer</a>.</p></article>', 'plain');
const urls = [...TOOLS, { path: '/guides/' }, ...GUIDES, ...PLAIN].map(p => p.path);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${BASE}${u}</loc><lastmod>${DATE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'favicon.svg'), LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ''));
fs.writeFileSync(path.join(OUT, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/assets/*\n  Cache-Control: public, max-age=604800\n');
const ads = path.join(OUT, 'ads.txt'); if (ADSENSE) fs.writeFileSync(ads, `google.com, ${ADSENSE.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`); else fs.rmSync(ads, { force: true });
console.log(urls.length, 'pages');
