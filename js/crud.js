/* Generic list + add/edit/delete page used by simpler screens */
'use strict';
const ST = {}; // per-view UI state (search text, filters, page)
function st(key, def) { return ST[key] || (ST[key] = { s: '', pg: 1, f: {}, ...def }); }
/*
 cfg = { key, tb, mod, title, one, cols:[{l,k,r,num}], form:(row)=>fieldDefs, text:(row)=>search text,
         filters:[{k, l, opts:[[v,l]], fn:(row,v)=>bool}], save:(data,row)=>data|false, del:(row)=>errString|'',
         rows:()=>array, sort:(a,b), head:'html', acts:(row)=>html, per:20, noAdd, noHead, wide }
*/
function crudView(el, cfg) {
  const S0 = st(cfg.key);
  let rows = (cfg.rows ? cfg.rows() : all(cfg.tb)).slice();
  if (S0.s) { const q = S0.s.toLowerCase(); rows = rows.filter(r => (cfg.text ? cfg.text(r) : Object.values(r).join(' ')).toLowerCase().includes(q)); }
  for (const f of cfg.filters || []) { const v = S0.f[f.k]; if (v !== undefined && v !== '') rows = rows.filter(r => f.fn ? f.fn(r, v) : String(r[f.k]) === String(v)); }
  rows.sort(cfg.sort || ((a, b) => b.id - a.id));
  const colVal = (c, r) => c.sv ? c.sv(r) : c.csv ? c.csv(r) : c.k ? r[c.k] : c.r ? String(c.r(r)).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').trim() : '';
  const numVal = v => typeof v === 'number' ? v : +(String(v).replace(/[^0-9.\-]/g, '')) || 0;
  if (S0.so != null && cfg.cols[S0.so]) { const c = cfg.cols[S0.so], d = S0.sd || 1; rows.sort((a, b) => { const x = colVal(c, a), y = colVal(c, b); return (c.num ? numVal(x) - numVal(y) : String(x).localeCompare(String(y))) * d; }); }
  const ph = isPhone(), per = ph ? 10 : (cfg.per || 20), total = rows.length, pages = Math.max(1, Math.ceil(total / per));
  if (S0.pg > pages) S0.pg = pages;
  const pageRows = ph ? rows.slice(0, per * (S0.more || 1)) : rows.slice((S0.pg - 1) * per, S0.pg * per);
  const pagerHtml = ph ? (total > pageRows.length ? '<div class="load-more"><button class="btn" data-a="' + cfg.key + ':more">' + icon('chevron-down', 18) + '<span>' + h(tb('Load more', 'আরও দেখুন')) + ' (' + (total - pageRows.length) + ')</span></button></div>' : '') : pager(total, S0.pg, per, cfg.key + ':pg');
  const ed = canEdit(cfg.mod);
  const cols = cfg.cols.concat(cfg.noActs ? [] : [{ l: 'Actions', r: r => actCluster(cfg.acts ? cfg.acts(r) : '', ed && cfg.form ? ibtn(cfg.key + ':edit', 'pencil', r.id, t('Edit')) : '', ed && cfg.form && !cfg.noDel ? ibtn(cfg.key + ':del', 'trash', r.id, t('Delete'), 'danger') : ''), cls: 'acts' }]);
  const headHtml = (cfg.head || '') + (cfg.noPrint ? '' : btn(tb('Print list', 'তালিকা প্রিন্ট'), cfg.key + ':print', 'printer', 'ghost')) + csvBtn(cfg.key + ':csv') + (ed && cfg.form && !cfg.noAdd ? btn(t('Add new'), cfg.key + ':add', 'plus', 'pri') : '');
  el.insertAdjacentHTML('beforeend', (cfg.noHead ? '<div class="row between mb"><b>' + h(t(cfg.title)) + ' <span class="muted">(' + total + ')</span></b><div class="ph-a">' + headHtml + '</div></div>' : head(t(cfg.title), total + ' ' + tb('records', 'টি রেকর্ড'), headHtml)) +
    (cfg.intro || '') +
    '<div class="card"><div class="toolbar"><div class="search-in">' + icon('search', 18) + '<input data-s="' + cfg.key + '" value="' + h(S0.s) + '" placeholder="' + t('Search') + '…"></div>' +
    (cfg.filters || []).map(f => '<select data-f="' + cfg.key + '" data-k="' + f.k + '">' + opts(f.opts, S0.f[f.k], h(t(f.l)) + ': ' + t('All')) + '</select>').join('') +
    (cfg.tools || '') + '</div>' + table(cols, pageRows, { sort: { act: cfg.key + ':sort', i: S0.so, d: S0.sd || 1, n: cfg.cols.length }, foot: totalsRow(cols, rows), rowAttr: cfg.rowAttr, empty: (S0.s || Object.values(S0.f).some(v => v !== '' && v != null)) ? tb('Nothing matches your search or filter.', 'আপনার খোঁজ বা ফিল্টারে কিছু মেলেনি।') : cfg.empty, emptyAct: (S0.s || Object.values(S0.f).some(v => v !== '' && v != null)) ? btn(tb('Clear search & filters', 'খোঁজ ও ফিল্টার মুছুন'), cfg.key + ':clr', 'x', 'sm') : (ed && cfg.form && !cfg.noAdd ? btn(t('Add new'), cfg.key + ':add', 'plus', 'pri sm') : '') }) + pagerHtml + (cfg.foot ? cfg.foot(rows) : '') + '</div>');
  const sIn = el.querySelector('[data-s="' + cfg.key + '"]');
  if (sIn) sIn.addEventListener('input', () => { S0.s = sIn.value; S0.pg = 1; S0.more = 1; clearTimeout(sIn.t); sIn.t = setTimeout(() => { rerender(); const n = $('[data-s="' + cfg.key + '"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); });
  el.querySelectorAll('[data-f="' + cfg.key + '"]').forEach(s => s.addEventListener('change', () => { S0.f[s.dataset.k] = s.value; S0.pg = 1; S0.more = 1; rerender(); }));
  ACT[cfg.key + ':pg'] = id => { S0.pg = +id; rerender(); };
  ACT[cfg.key + ':clr'] = () => { S0.s = ''; S0.f = {}; S0.pg = 1; S0.more = 1; rerender(); };
  ACT[cfg.key + ':sort'] = i => { i = +i; if (S0.so === i) S0.sd = -(S0.sd || 1); else { S0.so = i; S0.sd = cfg.cols[i].num ? -1 : 1; } S0.pg = 1; rerender(); };
  ACT[cfg.key + ':print'] = () => { PRINT_LIST = { title: t(cfg.title), sub: [S0.s ? tb('Search: ', 'খোঁজ: ') + S0.s : '', ...(cfg.filters || []).filter(f => S0.f[f.k]).map(f => t(f.l) + ': ' + ((f.opts.find(o => String(Array.isArray(o) ? o[0] : o) === String(S0.f[f.k])) || [S0.f[f.k]]).slice(-1)[0]))].filter(Boolean).join(' · '), cols: cfg.cols.filter(c => !c.noPrint), rows: rows.slice(), back: location.hash.slice(1) || 'dashboard' }; location.hash = 'doc-list-0'; };
  ACT[cfg.key + ':more'] = () => { S0.more = (S0.more || 1) + 1; rerender(); };
  ACT[cfg.key + ':add'] = () => crudForm(cfg, null);
  ACT[cfg.key + ':edit'] = id => crudForm(cfg, get(cfg.tb, id));
  ACT[cfg.key + ':del'] = async id => {
    const r = get(cfg.tb, id); const err = cfg.del ? cfg.del(r) : '';
    if (err) { toast(err, 'red'); return; }
    if (await ask(tb('Delete this record? This cannot be undone.', 'এই রেকর্ড মুছে ফেলবেন? আর ফেরত আনা যাবে না।'))) { del(cfg.tb, id); logAct('Deleted ' + cfg.tb, '#' + id + ' ' + (r.name || r.title || r.number || r.code || '')); toast(t('Deleted')); refresh(); }
  };
  ACT[cfg.key + ':csv'] = () => csv(cfg.key + '-' + today() + '.csv', cfg.cols.map(c => t(c.l)), rows.map(r => cfg.cols.map(c => c.csv ? c.csv(r) : c.r ? String(c.r(r)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/&amp;/g, '&') : r[c.k])));
}
function crudForm(cfg, row) {
  modal((row ? t('Edit') : t('Add new')) + ' · ' + t(cfg.one || cfg.title), fields(cfg.form(row || {}), row || {}), {
    wide: cfg.wide,
    onOk: d => {
      if (cfg.save) { d = cfg.save(d, row); if (d === false) return false; }
      if (row) { put(cfg.tb, row.id, d); logAct('Updated ' + cfg.tb, '#' + row.id + ' ' + (d.name || d.title || d.number || '')); }
      else { const r = add(cfg.tb, d); logAct('Added ' + cfg.tb, '#' + r.id + ' ' + (d.name || d.title || d.number || '')); if (cfg.after) cfg.after(r); }
      toast(t('Saved')); refresh();
    }, onOpen: cfg.onOpen
  });
}

/* action cluster: first two page actions + Edit stay visible, the rest go into a labelled "More" menu */
let PRINT_LIST = null;
function actCluster(acts, edit, delb) {
  const list = (acts.match(/<button[\s\S]*?<\/button>/g) || []);
  const vis = list.slice(0, 2).join('') + edit, rest = list.slice(2).concat(delb ? [delb] : []);
  if (!rest.length) return '<div class="acl">' + vis + '</div>';
  const lab = b => b.replace(/class="icon-btn sm([^"]*)"/, 'class="mm-i$1"').replace(/title="([^"]*)"([^>]*)>([\s\S]*?)<\/button>/, (m, ti, rest2, inner) => 'title="' + ti + '"' + rest2 + '>' + inner + '<span>' + ti + '</span></button>');
  return '<div class="acl">' + vis + '<details class="more-m"><summary class="icon-btn sm" title="' + h(tb('More', 'আরও')) + '" aria-label="' + h(tb('More', 'আরও')) + '">' + icon('dots', 17) + '</summary><div class="mm">' + rest.map(lab).join('') + '</div></details></div>';
}
function totalsRow(cols, rows) {
  const tc = cols.map(c => c.tot ? c.tot(rows) : null);
  if (!rows.length || !tc.some(v => v != null)) return '';
  return '<tr class="tfoot">' + cols.map((c, i) => '<td class="' + (c.num ? 'r num' : '') + '">' + (i === 0 ? '<b>' + h(tb('Total', 'মোট')) + ' (' + rows.length + ')</b>' : tc[i] != null ? '<b>' + tc[i] + '</b>' : '') + '</td>').join('') + '</tr>';
}
document.addEventListener('click', e => { document.querySelectorAll('details.more-m[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.mm button')) d.open = false; }); });
