/* A table with levels: any object or list inside a cell opens as its own table under the row, as deep as the data goes.
   Each level is built only when it is opened. All values enter the page as text. */
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const deep = v => v !== null && typeof v === 'object', isObj = v => deep(v) && !Array.isArray(v), clip = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '\u2026' : s;
export const childPath = (p, k) => typeof k === 'number' ? `${p}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${p}.${k}` : `${p}[${JSON.stringify(k)}]`;
const plainList = v => Array.isArray(v) && v.every(x => !deep(x));
/** Short lists of simple values are shown directly. Everything else that has content can be opened. */
export const opens = v => deep(v) && Object.keys(v).length > 0 && !(plainList(v) && v.join(', ').length <= 60);
/** A few words that say what is inside a closed cell. */
export function brief(v) {
  if (Array.isArray(v)) { if (!v.length) return 'empty list'; if (plainList(v)) return clip(v.map(x => x === null ? 'null' : String(x)).join(', '), 60); return `${v.length.toLocaleString('en')} ${v.length === 1 ? 'row' : 'rows'}`; }
  const k = Object.keys(v); if (!k.length) return 'empty';
  const simple = k.filter(x => !deep(v[x]) && v[x] !== null && v[x] !== ''), best = [...simple.filter(x => /^(name|title|label|code|id|type|city)$/i.test(x)), ...simple.filter(x => typeof v[x] === 'string'), ...simple];
  const pick = [...new Set(best)].slice(0, 2).map(x => clip(String(v[x]), 26)); return pick.length ? pick.join(', ') : `${k.length} ${k.length === 1 ? 'name' : 'names'}`;
}

export function levels(data, { onPath, find = '' }) {
  const PER = [50, 25]; let opened = 0, searched = false;
  const value = v => el('span', v === null ? 'b' : typeof v === 'number' ? 'n' : typeof v === 'boolean' ? 'b' : 'v', v === null ? 'null' : String(v));
  function cell(tag, v, name, path, row, depth) {
    const c = el(tag); if (name !== null) c.dataset.name = name; if (v === undefined) { c.className = 'none'; return c; }
    if (!deep(v)) { c.append(value(v)); if (typeof v === 'number') c.classList.add('num'); return c; }
    if (!opens(v)) { c.append(el('span', Object.keys(v).length ? 'v' : 'dim', brief(v))); return c; }
    const b = el('button', 'open'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.append(el('span', '', brief(v))); let sub = null;
    b.toggleLevel = on => {
      const now = sub && !sub.hidden; if (on === now) return; if (!sub) { opened++; sub = el('tr', 'sub'); const td = el('td'); td.colSpan = 999; const box = el('div', 'level'); if (tag === 'td' && name !== null) { const h = el('button', 'path', name); h.type = 'button'; h.title = 'Copy the path ' + path; h.onclick = () => onPath(path); box.append(h); } box.append(build(v, path, depth + 1)); td.append(box); sub.append(td); let at = row; while (at.nextSibling?.classList?.contains('sub')) at = at.nextSibling; at.after(sub); }
      sub.hidden = !on; b.setAttribute('aria-expanded', on); row.classList.toggle('has', !![...row.querySelectorAll(':scope>*>.open')].find(x => x.getAttribute('aria-expanded') === 'true'));
    };
    b.onclick = () => b.toggleLevel(b.getAttribute('aria-expanded') !== 'true'); c.append(b); return c;
  }
  function pairs(o, path, depth) {
    const t = el('table', 'grid pairs'), body = el('tbody'), keys = Object.keys(o); t.append(body); let n = 0;
    const main = depth < 3 ? keys.find(k => Array.isArray(o[k]) && o[k].some(isObj)) ?? keys.find(k => isObj(o[k]) && Object.values(o[k]).some(deep)) : undefined;
    const more = () => { const end = Math.min(keys.length, n + 200); for (; n < end; n++) { const k = keys[n], p = childPath(path, k), tr = el('tr'), th = el('th'), b = el('button', 'path', k); th.scope = 'row'; b.type = 'button'; b.title = 'Copy the path ' + p; b.onclick = () => onPath(p); th.append(b); body.append(tr); tr.append(th, cell('td', o[k], null, p, tr, depth)); if (k === main) tr.querySelector('.open')?.toggleLevel(true); } if (n < keys.length) { const tr = el('tr'), td = el('td'), b = el('button', 'text', `Show more (${(keys.length - n).toLocaleString('en')} left)`); td.colSpan = 2; b.type = 'button'; b.onclick = () => { tr.remove(); more(); }; td.append(b); tr.append(td); body.append(tr); } };
    more(); return t;
  }
  function list(a, path, depth) {
    const box = el('div', 'listbox'), per = PER[Math.min(depth, 1)], cols = [], seen = new Set(); for (const r of a) if (isObj(r)) for (const k in r) if (!seen.has(k)) { seen.add(k); cols.push(k); }
    const loose = a.some(r => !isObj(r)), shown = cols.slice(0, 60); let page = 0, sort = null; const all = a.map((r, i) => [r, i]);
    /* the search looks through the first list, with everything inside its rows */
    const word = searched ? '' : find.trim().toLowerCase(); searched = true; const base = word ? all.filter(([r]) => JSON.stringify(r).toLowerCase().includes(word)) : all;
    if (!base.length) { box.append(el('p', 'dim small', `No row contains "${find.trim()}".`)); return box; }
    const key = v => deep(v) ? brief(v) : v;
    const fill = () => {
      let rows = base; if (sort) { const { c, up } = sort; rows = [...base].sort(([x], [y]) => { const p = key(isObj(x) ? x[c] : undefined), q = key(isObj(y) ? y[c] : undefined); if (p == null || q == null) return (p == null) - (q == null); return (typeof p === 'number' && typeof q === 'number' ? p - q : String(p).localeCompare(String(q), undefined, { numeric: true })) * (up ? 1 : -1); }); }
      const pages = Math.max(1, Math.ceil(rows.length / per)); page = Math.min(page, pages - 1); const t = el('table', 'grid'), body = el('tbody');
      const flip = c => { sort = sort?.c === c ? (sort.up ? { c, up: false } : null) : { c, up: true }; page = 0; fill(); };
      if (cols.length) { const h = el('thead'), tr = el('tr'); tr.append(el('th', 'i', '#')); for (const c of shown) { const th = el('th'), b = el('button', '', c); b.type = 'button'; th.setAttribute('aria-sort', sort?.c === c ? (sort.up ? 'ascending' : 'descending') : 'none'); b.onclick = () => flip(c); th.append(b); tr.append(th); } if (loose) tr.append(el('th', '', 'value')); h.append(tr); t.append(h); }
      for (const [r, i] of rows.slice(page * per, page * per + per)) { const tr = el('tr'), p = childPath(path, i), n = el('td', 'i'), nb = el('button', 'path', String(i + 1)); nb.type = 'button'; nb.title = 'Copy the path ' + p; nb.onclick = () => onPath(p); n.append(nb); body.append(tr); tr.append(n); for (const c of shown) tr.append(cell('td', isObj(r) ? r[c] : undefined, c, childPath(p, c), tr, depth)); if (loose) tr.append(cell('td', isObj(r) ? undefined : r, cols.length ? 'value' : null, p, tr, depth)); }
      t.append(body); const parts = [];
      if (cols.length > 1 && base.length > 3) { const l = el('label', 'sortby', 'Sort by '), s = el('select'); s.append(new Option('original order', '')); for (const c of shown) { s.append(new Option(c, 'a' + c), new Option(c + ', high to low', 'd' + c)); } s.value = sort ? (sort.up ? 'a' : 'd') + sort.c : ''; s.onchange = () => { sort = s.value ? { c: s.value.slice(1), up: s.value[0] === 'a' } : null; page = 0; fill(); }; l.append(s); parts.push(l); }
      parts.push(t); if (cols.length > shown.length) parts.push(el('p', 'dim small', `The first 60 of ${cols.length} columns are shown here. The Excel and CSV files have all of them.`));
      if (pages > 1) { const f = el('div', 'tablefoot'), a1 = el('button', 'text', 'Previous'), b1 = el('button', 'text', 'Next'); a1.type = b1.type = 'button'; a1.disabled = !page; b1.disabled = page === pages - 1; const go = d => { page += d; fill(); box.scrollIntoView({ block: 'nearest' }); }; a1.onclick = () => go(-1); b1.onclick = () => go(1); f.append(a1, el('span', '', `Page ${page + 1} of ${pages.toLocaleString('en')}`), b1); parts.push(f); }
      box.replaceChildren(...parts);
    };
    fill(); return box;
  }
  const build = (v, path, depth) => Array.isArray(v) ? list(v, path, depth) : pairs(v, path, depth);
  const root = el('div', 'levels'); root.append(deep(data) && Object.keys(data).length ? build(data, '$', 0) : value(deep(data) ? brief(data) : data));
  /** Opens or closes everything that is on the page. Stops at 400 levels, so that large files stay fast. */
  root.setAll = on => { if (!on) { root.querySelectorAll('.open[aria-expanded=true]').forEach(b => b.toggleLevel(false)); return true; } const end = opened + 400; for (let b; (b = root.querySelector('.open[aria-expanded=false]'));) { if (opened >= end) return false; b.toggleLevel(true); } return true; };
  return root;
}
