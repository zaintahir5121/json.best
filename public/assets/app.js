import { bigNumbers, check, csv, diff, duplicates, format, minify, places, repair, series, stats, table, where, xlsx } from './core.js?v=68a8ca00';
import { levels } from './levels.js?v=aa0818cb';
const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
/* Everything from the user's JSON enters the page as text, never as HTML. Nothing is sent to a server. */
const root = $('#tool'), mode = root.dataset.mode, input = $('#in'), second = $('#in2'), out = $('#out'), msg = $('#msg');
const SAMPLES = {
  deep: JSON.stringify({ company: 'Kedai Kopi', country: 'Malaysia', branches: [{ name: 'Bukit Bintang', open: true, manager: { name: 'Aisyah', phone: '+60 3-0000 0001', languages: ['Malay', 'English'] }, orders: [{ id: 1001, customer: { name: 'Daniel', address: { street: 'Jalan Ampang', city: 'Kuala Lumpur' } }, items: [{ name: 'Latte', price: 12.5, extras: ['oat milk', 'extra shot'] }, { name: 'Kaya toast', price: 6, extras: [] }], paid: true }, { id: 1002, customer: { name: 'Mei', address: { street: 'Jalan Imbi', city: 'Kuala Lumpur' } }, items: [{ name: 'White coffee', price: 8, extras: ['less sugar'] }], paid: false }] }, { name: 'George Town', open: true, manager: { name: 'Arjun', phone: '+60 4-0000 0002', languages: ['Tamil', 'Malay', 'English'] }, orders: [{ id: 2001, customer: { name: 'Siti', address: { street: 'Lebuh Chulia', city: 'Penang' } }, items: [{ name: 'Long black', price: 9, extras: [] }, { name: 'Egg tart', price: 4.5, extras: [] }], paid: true }] }, { name: 'Ipoh', open: false, manager: null, orders: [] }] }, null, 2),
  shop: JSON.stringify({ shop: 'Kedai Kopi', open: true, orders: [{ id: 1001, customer: { name: 'Aisyah', city: 'Kuala Lumpur' }, items: ['latte', 'kaya toast'], total: 18.5, paid: true }, { id: 1002, customer: { name: 'Daniel', city: 'Penang' }, items: ['long black'], total: 9, paid: true }, { id: 1003, customer: { name: 'Mei', city: 'Ipoh' }, items: ['white coffee', 'egg tart', 'egg tart'], total: 21.2, paid: false }, { id: 1004, customer: { name: 'Arjun', city: 'Johor Bahru' }, items: ['teh tarik'], total: 4.5, paid: true }] }, null, 2),
  broken: "Here is the data you asked for:\n```json\n{\n  // customer record\n  'name': 'Aisyah',\n  city: 'Kuala Lumpur',\n  \"site\": \"https://example.com/a?b=1\",\n  \"active\": True,\n  \"tags\": [\"new\", \"vip\",],\n  \"note\": \"she said \"call me\" today\"\n```",
  invalid: '{\n  "name": "Aisyah",\n  "age": 31,\n  "tags": ["new", "vip"],\n  "active": true,\n}',
  places: JSON.stringify({ offices: [{ name: 'Kuala Lumpur', lat: 3.139, lng: 101.6869, staff: 42 }, { name: 'Singapore', lat: 1.3521, lng: 103.8198, staff: 18 }, { name: 'Tokyo', lat: 35.6762, lng: 139.6503, staff: 25 }] }, null, 2),
  sales: JSON.stringify([{ month: 'Jan', sales: 45000, costs: 32000 }, { month: 'Feb', sales: 52000, costs: 28000 }, { month: 'Mar', sales: 49000, costs: 35000 }, { month: 'Apr', sales: 63000, costs: 31000 }], null, 2),
  before: '{\n  "name": "api",\n  "version": "1.4.0",\n  "limits": { "rate": 100, "burst": 20 },\n  "regions": ["kl", "sg"]\n}',
  after: '{\n  "name": "api",\n  "version": "1.5.0",\n  "limits": { "rate": 250, "burst": 20 },\n  "regions": ["kl", "sg", "tokyo"],\n  "beta": true\n}',
};
let nested = true, data, valid = false, view = root.dataset.view, chart, map, page = 0, sort = null, find = '';
const kb = n => n < 1024 ? `${n} bytes` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
const say = (kind, text, pos) => { msg.className = 'msg ' + kind; root.dataset.state = kind; msg.replaceChildren(el('span', '', text)); if (pos != null) { const b = el('button', 'text', 'Show me'); b.type = 'button'; b.onclick = () => jump(pos); msg.append(b); } };
const pane = p => { root.dataset.pane = p; root.querySelectorAll('[data-pane-to]').forEach(b => b.setAttribute('aria-pressed', b.dataset.paneTo === p)); };
function jump(pos) { pane('in'); const { line } = where(input.value, pos); input.focus(); input.setSelectionRange(pos, Math.min(input.value.length, pos + 1)); input.scrollTop = Math.max(0, (line - 4) * parseFloat(getComputedStyle(input).lineHeight)); }

/* ---------- reading ---------- */
function read() {
  const text = input.value; keep();
  if (mode === 'diff') return compare();
  if (!text.trim()) { valid = false; say('', 'Paste JSON, open a file, or drop one here. It stays on your device.'); out.replaceChildren(empty()); lock(); return; }
  if (mode === 'repair') {
    const c = check(text); if (!c.ok) { const r = repair(text); if (!r.ok) { valid = false; say('bad', `Line ${c.line}: ${c.message} This one could not be repaired.`, c.pos); out.replaceChildren(empty('Try to paste a larger part of the text.')); lock(); return; }
      data = JSON.parse(r.text); valid = true; fixedText = format(r.text, indent()); say('fixed', `Repaired. ${r.notes.join('. ')}.`); draw(); lock(); return; }
    fixedText = format(text, indent());
  }
  const c = check(text);
  if (!c.ok) { valid = false; say('bad', `Line ${c.line}, column ${c.column}: ${c.message}`, c.pos); const box = empty('Fix the marked place, or let the repair tool do it.'), b = el('button', 'main', 'Repair it for me'); b.type = 'button'; b.onclick = fix; box.append(b); out.replaceChildren(box); lock(); return; }
  data = c.value; valid = true; page = 0; sort = null; find = '';
  const big = bigNumbers(text), twice = duplicates(text), notes = [];
  if (big.length) notes.push(`${big[0]} is too long for many programs and may be rounded. Store it as text`);
  if (twice.length) notes.push(`"${twice[0]}" appears twice in the same object, and most programs keep only the last one`);
  if (notes.length) say('warn', `Valid JSON, but ${notes.join('. Also, ')}.`); else say('good', mode === 'repair' ? 'This JSON was already valid.' : `Valid JSON, ${kb(new TextEncoder().encode(text).length)}.`);
  draw(); lock();
}
let fixedText = '';
function fix() { const r = repair(input.value); if (!r.ok) { say('bad', 'This one could not be repaired. Try to paste a larger part of the text.'); return; } input.value = format(r.text, indent()); read(); say('fixed', `Repaired. ${r.notes.join('. ')}.`); }
const indent = () => { const v = $('#indent')?.value || '2'; return v === 'tab' ? 'tab' : +v; };
const empty = t => { const d = el('div', 'empty'); d.append(el('p', '', t || 'The result appears here.')); return d; };
const lock = () => document.querySelectorAll('[data-need]').forEach(b => { b.disabled = !valid; });
function keep() { try { if (input.value.length < 1e6) sessionStorage.setItem('json', input.value); else sessionStorage.removeItem('json'); } catch { /* private mode */ } }

/* ---------- views ---------- */
function draw() {
  if (chart) { chart.destroy(); chart = null; } if (map) { map.remove(); map = null; }
  document.querySelectorAll('[data-view]').forEach(b => b.role === 'tab' && b.setAttribute('aria-selected', b.dataset.view === view));
  if (!valid) return; out.scrollTop = 0; VIEWS[view]();
}
const code = text => { const p = el('pre', 'code'); p.tabIndex = 0; const max = 400000; if (text.length > max) p.textContent = text.slice(0, max) + '\n... The rest is in the copy and the download.'; else paint(p, text); out.replaceChildren(p); };
function paint(p, text) {
  if (text.length > 120000) { p.textContent = text; return; } const f = document.createDocumentFragment(); let last = 0;
  for (const m of text.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) { f.append(text.slice(last, m.index)); if (m[1]) { f.append(el('span', m[2] ? 'k' : 's', m[1])); if (m[2]) f.append(m[2]); } else f.append(el('span', /[tfn]/.test(m[0][0]) ? 'b' : 'n', m[0])); last = m.index + m[0].length; }
  f.append(text.slice(last)); p.append(f);
}
/* the two kinds of table */
const kind = () => { const d = el('div', 'kind'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Kind of table'); for (const [n, t] of [[true, 'With levels'], [false, 'Flat']]) { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', nested === n); b.onclick = () => { nested = n; draw(); }; d.append(b); } return d; };
const VIEWS = {
  text: () => code(mode === 'repair' ? fixedText : format(input.value, indent())),
  csv: () => code(csv(data, sep())),
  tree: () => { const d = el('div', 'tree'); d.append(node(data, null, '$', 0)); out.replaceChildren(d); },
  table: () => {
    if (!nested) return VIEWS.flat();
    const box = el('div', 'tablebox'), top = el('div', 'tabletop'), q = el('input'), wrap = el('div', 'scroll'); wrap.tabIndex = 0; q.type = 'search'; q.placeholder = 'Search the rows'; q.setAttribute('aria-label', 'Search the rows'); q.value = find;
    let tree; const fill = () => { tree = levels(data, { find, onPath: async p => { if (await copy(p)) say('good', `Copied the path ${p}`); } }); wrap.replaceChildren(tree); };
    const all = (t, on) => { const b = el('button', 'text', t); b.type = 'button'; b.onclick = () => { if (!tree.setAll(on)) say('warn', 'Opened the first 400 levels. Open more by hand, so that the page stays fast.'); }; return b; };
    let wait; q.oninput = () => { find = q.value; clearTimeout(wait); wait = setTimeout(fill, 180); }; fill();
    top.append(q, kind(), all('Open all', true), all('Close all', false)); box.append(top, wrap); out.replaceChildren(box);
  },
  flat: () => {
    const t = table(data), PER = 50, box = el('div', 'tablebox'), top = el('div', 'tabletop'), q = el('input'); q.type = 'search'; q.placeholder = 'Search the rows'; q.setAttribute('aria-label', 'Search the rows'); q.value = find;
    const info = el('span'), wrap = el('div', 'scroll'), foot = el('div', 'tablefoot'); wrap.tabIndex = 0; top.append(q, kind(), info); box.append(top, wrap, foot); out.replaceChildren(box);
    const fill = () => {
      let rows = t.rows; const f = find.trim().toLowerCase(); if (f) rows = rows.filter(r => t.cols.some(c => String(r[c] ?? '').toLowerCase().includes(f)));
      if (sort) { const { c, up } = sort; rows = [...rows].sort((a, b) => { const x = a[c], y = b[c]; if (x == null || y == null) return (x == null) - (y == null); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * (up ? 1 : -1); }); }
      const pages = Math.max(1, Math.ceil(rows.length / PER)); page = Math.min(page, pages - 1);
      info.textContent = `${rows.length.toLocaleString('en')} ${rows.length === 1 ? 'row' : 'rows'}${t.path ? ` from "${t.path}"` : ''}`;
      const tb = el('table'), hr = el('tr'); for (const c of t.cols.slice(0, 100)) { const th = el('th'), b = el('button', '', c); b.type = 'button'; th.setAttribute('aria-sort', sort?.c === c ? (sort.up ? 'ascending' : 'descending') : 'none'); b.onclick = () => { sort = sort?.c === c ? (sort.up ? { c, up: false } : null) : { c, up: true }; fill(); }; th.append(b); hr.append(th); } const h = el('thead'); h.append(hr); tb.append(h);
      const body = el('tbody'); for (const r of rows.slice(page * PER, page * PER + PER)) { const tr = el('tr'); for (const c of t.cols.slice(0, 100)) { const v = r[c], td = el('td', typeof v === 'number' ? 'num' : v === null ? 'nul' : '', v === undefined ? '' : String(v).slice(0, 500)); tr.append(td); } body.append(tr); } tb.append(body); wrap.replaceChildren(tb);
      foot.replaceChildren(); if (pages > 1) { const a = el('button', 'text', 'Previous'), b = el('button', 'text', 'Next'); a.type = b.type = 'button'; a.disabled = !page; b.disabled = page === pages - 1; a.onclick = () => { page--; fill(); }; b.onclick = () => { page++; fill(); }; foot.append(a, el('span', '', `Page ${page + 1} of ${pages}`), b); }
    };
    q.oninput = () => { find = q.value; page = 0; fill(); }; fill();
  },
  chart: async () => {
    const s = series(data); if (!s) { out.replaceChildren(empty('There are no numbers to draw here. A chart needs a list of objects with at least one number.')); return; }
    const box = el('div', 'chart'), pick = el('select'); pick.setAttribute('aria-label', 'Chart type'); for (const [v, t] of [['bar', 'Bars'], ['line', 'Lines'], ['pie', 'Pie']]) { const o = el('option', '', t); o.value = v; pick.append(o); } const hold = el('div', 'hold'), cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Chart of ${s.sets.map(x => x.name).join(', ')}`); hold.append(cv); box.append(pick, hold); out.replaceChildren(box);
    await lib('/assets/vendor/chart.js', 'Chart'); if (view !== 'chart' || !cv.isConnected) return;
    const INK = getComputedStyle(document.body).color, C = ['#2f6fdf', '#e2571e', '#1c8a55', '#b8860b', '#a8327d', '#4a5a6a'];
    const make = () => { chart?.destroy(); const pie = pick.value === 'pie', N = 60, labels = s.labels.slice(0, N); Chart.defaults.color = INK; chart = new Chart(cv, { type: pick.value, data: { labels, datasets: (pie ? s.sets.slice(0, 1) : s.sets).map((d, i) => ({ label: d.name, data: d.values.slice(0, N), backgroundColor: pie ? labels.map((_, k) => C[k % 6]) : C[i % 6], borderColor: pie ? 'transparent' : C[i % 6] })) }, options: { maintainAspectRatio: false, animation: false, plugins: { legend: { display: pie || s.sets.length > 1 }, title: { display: s.labels.length > N, text: `The first ${N} of ${s.labels.length} rows` } } } }); };
    pick.onchange = make; make();
  },
  map: async () => {
    const p = places(data); if (!p.length) { out.replaceChildren(empty('There are no places here. The map looks for "lat" and "lng", or GeoJSON points.')); return; }
    const m = el('div', 'map'); out.replaceChildren(m); css('/assets/vendor/leaflet.css'); await lib('/assets/vendor/leaflet.js', 'L'); if (view !== 'map' || !m.isConnected) return;
    L.Icon.Default.prototype.options.imagePath = '/assets/vendor/images/'; map = L.map(m); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    for (const x of p) L.marker([x.lat, x.lng], { title: x.name }).addTo(map).bindPopup(el('span', '', x.name)); map.fitBounds(p.map(x => [x.lat, x.lng]), { padding: [40, 40], maxZoom: 12 });
  },
  stats: () => { const s = stats(data, input.value), d = el('dl', 'stats'); for (const [k, v] of [['Size', kb(s.bytes)], ['Size after minify', kb(s.small)], ['Deepest level', s.depth], ['Objects', s.objects], ['Lists', s.lists], ['Different names', s.names], ['Texts', s.texts], ['Numbers', s.numbers], ['True or false', s.booleans], ['Null', s.nulls]]) { const r = el('div'); r.append(el('dt', '', k), el('dd', '', typeof v === 'number' ? v.toLocaleString('en') : v)); d.append(r); } out.replaceChildren(d); },
};
/* the tree builds each level only when it is opened, so large files stay fast */
function node(v, name, path, depth) {
  const isList = Array.isArray(v), isObj = v && typeof v === 'object';
  const label = parent => { if (name !== null) { const b = el('button', 'key', String(name)); b.type = 'button'; b.title = 'Copy the path ' + path; b.onclick = async e => { e.preventDefault(); if (await copy(path)) say('good', `Copied the path ${path}`); }; parent.append(b, ': '); } };
  if (!isObj) { const p = el('p', 'leaf'); label(p); p.append(el('span', v === null || typeof v === 'boolean' ? 'b' : typeof v === 'number' ? 'n' : 's', typeof v === 'string' ? JSON.stringify(v) : String(v))); return p; }
  const keys = Object.keys(v), d = el('details'), s = el('summary'); label(s); s.append(el('span', 'count', isList ? `list of ${keys.length}` : `${keys.length} ${keys.length === 1 ? 'name' : 'names'}`)); d.append(s); let shown = 0;
  const more = () => { const box = document.createDocumentFragment(), end = Math.min(keys.length, shown + 200); for (; shown < end; shown++) { const k = keys[shown]; box.append(node(v[k], isList ? +k : k, isList ? `${path}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`, depth + 1)); } if (shown < keys.length) { const b = el('button', 'text', `Show more (${(keys.length - shown).toLocaleString('en')} left)`); b.type = 'button'; b.onclick = () => { b.remove(); more(); }; box.append(b); } d.append(box); };
  d.addEventListener('toggle', () => { if (d.open && !shown) more(); }); if (depth < 2 || (depth < 4 && keys.length < 12)) { more(); d.open = true; } return d;
}
/* ---------- compare ---------- */
function compare() {
  const A = input.value, B = second.value; if (!A.trim() || !B.trim()) { valid = false; say('', 'Paste the old JSON and the new JSON. The order of names does not matter.'); out.replaceChildren(empty('The differences appear here.')); lock(); return; }
  for (const [t, n] of [[A, 'first'], [B, 'second']]) { const c = check(t); if (!c.ok) { valid = false; say('bad', `The ${n} JSON, line ${c.line}, column ${c.column}: ${c.message}`); out.replaceChildren(empty()); lock(); return; } }
  const d = diff(JSON.parse(A), JSON.parse(B)); valid = true; data = d; lock(); if (!d.length) { say('good', 'Both are the same. Only spaces or the order of names can differ.'); out.replaceChildren(empty('No differences.')); return; }
  const n = t => d.filter(x => x.type === t).length; say('good', `${d.length.toLocaleString('en')} ${d.length === 1 ? 'difference' : 'differences'}: ${n('changed')} changed, ${n('added')} added, ${n('removed')} removed.`);
  const short = v => { const s = JSON.stringify(v); return s.length > 300 ? s.slice(0, 300) + '...' : s; }, u = el('ul', 'diff'); for (const x of d.slice(0, 1000)) { const li = el('li', x.type); li.append(el('b', '', { added: 'Added', removed: 'Removed', changed: 'Changed' }[x.type]), el('code', 'path', x.path)); if ('before' in x) li.append(el('code', 'old', short(x.before))); if ('after' in x) li.append(el('code', 'new', short(x.after))); u.append(li); } if (d.length > 1000) u.append(el('li', '', `Only the first 1,000 are shown.`)); out.replaceChildren(u);
}
/* ---------- helpers and buttons ---------- */
const libs = {}; const lib = (src, name) => window[name] ? Promise.resolve() : libs[src] ||= new Promise((ok, no) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const css = href => { if (!$(`link[href="${href}"]`)) { const l = el('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l); } };
const sep = () => ({ comma: ',', semicolon: ';', tab: '\t' })[$('#sep')?.value] || ',';
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { say('warn', 'Your browser did not allow copying. Please select the text and copy it.'); return false; } }
const save = (body, name, type) => { const a = el('a'); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const result = () => mode === 'diff' ? JSON.stringify(data, null, 2) : view === 'csv' ? csv(data, sep()) : mode === 'repair' ? fixedText : format(input.value, indent());
const DO = {
  format: () => { if (!valid) return read(); input.value = format(mode === 'repair' ? fixedText : input.value, indent()); read(); }, minify: () => { if (!valid) return read(); input.value = minify(input.value); read(); say('good', `Minified to ${kb(new TextEncoder().encode(input.value).length)}.`); }, repair: fix,
  clear: () => { input.value = ''; if (second) second.value = ''; read(); input.focus(); }, copy: async b => { if (await copy(result())) { const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = t; }, 1600); } },
  json: () => save(mode === 'repair' ? fixedText : format(input.value, indent()), 'data.json', 'application/json'), csv: () => save('\ufeff' + csv(data, sep()), 'data.csv', 'text/csv;charset=utf-8'), xlsx: () => save(xlsx(data), 'data.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
  pdf: () => { const t = table(data), box = el('div'); box.id = 'print'; const tb = el('table'), h = el('tr'); t.cols.forEach(c => h.append(el('th', '', c))); const th = el('thead'); th.append(h); tb.append(th); const b = el('tbody'); t.rows.slice(0, 5000).forEach(r => { const tr = el('tr'); t.cols.forEach(c => tr.append(el('td', '', r[c] == null ? '' : String(r[c])))); b.append(tr); }); tb.append(b); box.append(tb); document.body.append(box); document.body.classList.add('printing'); addEventListener('afterprint', () => { box.remove(); document.body.classList.remove('printing'); }, { once: true }); print(); },
  open: () => $('#file').click(),
  paste: async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) throw 0; input.value = t; pane('out'); read(); } catch { pane('in'); input.focus(); input.select(); say('', 'Press and hold in the box, and choose Paste.'); } }, sample: b => { pane('out'); input.value = SAMPLES[b.dataset.sample]; if (second) second.value = SAMPLES.after; read(); }, swap: () => { [input.value, second.value] = [second.value, input.value]; read(); },
};
root.addEventListener('click', e => { const s = e.target.closest('[data-pane-to]'); if (s) { pane(s.dataset.paneTo); if (s.dataset.paneTo === 'out' && valid && (view === 'chart' || view === 'map')) draw(); return; } const b = e.target.closest('[data-do]'); if (b) { DO[b.dataset.do](b); b.closest('details.menu')?.removeAttribute('open'); return; } const t = e.target.closest('[role=tab]'); if (t) { view = t.dataset.view; draw(); } });
root.querySelector('[role=tablist]')?.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const all = [...e.currentTarget.children], n = all[(all.findIndex(x => x.dataset.view === view) + d + all.length) % all.length]; view = n.dataset.view; n.focus(); draw(); });
let timer; const later = () => { clearTimeout(timer); timer = setTimeout(read, input.value.length > 5e5 ? 700 : 160); }; input.addEventListener('input', later); second?.addEventListener('input', later); for (const id of ['#indent', '#sep']) $(id)?.addEventListener('change', read);
async function load(f, into = input) { if (!f) return; if (f.size > 60e6) { say('warn', 'This file is larger than 60 MB. That is too much for a browser page.'); return; } into.value = await f.text(); if (mode !== 'diff') pane('out'); read(); }
$('#file').onchange = e => { load(e.target.files[0]); e.target.value = ''; };
for (const box of [input, second].filter(Boolean)) { box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('drop'); }); box.addEventListener('dragleave', () => box.classList.remove('drop')); box.addEventListener('drop', e => { box.classList.remove('drop'); if (e.dataTransfer.files[0]) { e.preventDefault(); load(e.dataTransfer.files[0], box); } }); }
document.addEventListener('click', e => { document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
if (mode !== 'diff') { try { input.value = input.value || sessionStorage.getItem('json') || ''; } catch { /* private mode */ } } if (!input.value && root.dataset.start) input.value = SAMPLES[root.dataset.start]; if (second && !second.value) second.value = SAMPLES.after;
read();
pane('out');
/* drag the line between the two sides, or use the arrow keys on it */
const line = $('#split');
if (line) {
  const set = v => { v = Math.min(75, Math.max(20, v)); root.style.setProperty('--left', v + '%'); line.setAttribute('aria-valuenow', Math.round(v)); };
  line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); const r = root.getBoundingClientRect(), go = m => set((m.clientX - r.left) / r.width * 100); line.addEventListener('pointermove', go); line.addEventListener('lostpointercapture', () => { line.removeEventListener('pointermove', go); map?.invalidateSize(); }, { once: true }); });
  line.addEventListener('keydown', e => { const d = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (d) { e.preventDefault(); set(+line.getAttribute('aria-valuenow') + d); } });
}
