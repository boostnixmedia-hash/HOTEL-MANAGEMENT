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
  const ph = isPhone(), per = ph ? 10 : (cfg.per || 20), total = rows.length, pages = Math.max(1, Math.ceil(total / per));
  if (S0.pg > pages) S0.pg = pages;
  const pageRows = ph ? rows.slice(0, per * (S0.more || 1)) : rows.slice((S0.pg - 1) * per, S0.pg * per);
  const pagerHtml = ph ? (total > pageRows.length ? '<div class="load-more"><button class="btn" data-a="' + cfg.key + ':more">' + icon('chevron-down', 18) + '<span>' + h(tb('Load more', 'আরও দেখুন')) + ' (' + (total - pageRows.length) + ')</span></button></div>' : '') : pager(total, S0.pg, per, cfg.key + ':pg');
  const ed = canEdit(cfg.mod);
  const cols = cfg.cols.concat(cfg.noActs ? [] : [{ l: 'Actions', r: r => (cfg.acts ? cfg.acts(r) : '') + (ed && cfg.form ? ibtn(cfg.key + ':edit', 'pencil', r.id, t('Edit')) : '') + (ed && cfg.form && !cfg.noDel ? ibtn(cfg.key + ':del', 'trash', r.id, t('Delete'), 'danger') : ''), cls: 'acts' }]);
  const headHtml = (cfg.head || '') + csvBtn(cfg.key + ':csv') + (ed && cfg.form && !cfg.noAdd ? btn(t('Add new'), cfg.key + ':add', 'plus', 'pri') : '');
  el.insertAdjacentHTML('beforeend', (cfg.noHead ? '<div class="row between mb"><b>' + h(t(cfg.title)) + ' <span class="muted">(' + total + ')</span></b><div class="ph-a">' + headHtml + '</div></div>' : head(t(cfg.title), total + ' ' + tb('records', 'টি রেকর্ড'), headHtml)) +
    (cfg.intro || '') +
    '<div class="card"><div class="toolbar"><div class="search-in">' + icon('search', 18) + '<input data-s="' + cfg.key + '" value="' + h(S0.s) + '" placeholder="' + t('Search') + '…"></div>' +
    (cfg.filters || []).map(f => '<select data-f="' + cfg.key + '" data-k="' + f.k + '">' + opts(f.opts, S0.f[f.k], h(t(f.l)) + ': ' + t('All')) + '</select>').join('') +
    (cfg.tools || '') + '</div>' + table(cols, pageRows, { rowAttr: cfg.rowAttr, empty: (S0.s || Object.values(S0.f).some(v => v !== '' && v != null)) ? tb('Nothing matches your search or filter.', 'আপনার খোঁজ বা ফিল্টারে কিছু মেলেনি।') : cfg.empty, emptyAct: (S0.s || Object.values(S0.f).some(v => v !== '' && v != null)) ? btn(tb('Clear search & filters', 'খোঁজ ও ফিল্টার মুছুন'), cfg.key + ':clr', 'x', 'sm') : (ed && cfg.form && !cfg.noAdd ? btn(t('Add new'), cfg.key + ':add', 'plus', 'pri sm') : '') }) + pagerHtml + (cfg.foot ? cfg.foot(rows) : '') + '</div>');
  const sIn = el.querySelector('[data-s="' + cfg.key + '"]');
  if (sIn) sIn.addEventListener('input', () => { S0.s = sIn.value; S0.pg = 1; S0.more = 1; clearTimeout(sIn.t); sIn.t = setTimeout(() => { rerender(); const n = $('[data-s="' + cfg.key + '"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); });
  el.querySelectorAll('[data-f="' + cfg.key + '"]').forEach(s => s.addEventListener('change', () => { S0.f[s.dataset.k] = s.value; S0.pg = 1; S0.more = 1; rerender(); }));
  ACT[cfg.key + ':pg'] = id => { S0.pg = +id; rerender(); };
  ACT[cfg.key + ':clr'] = () => { S0.s = ''; S0.f = {}; S0.pg = 1; S0.more = 1; rerender(); };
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
