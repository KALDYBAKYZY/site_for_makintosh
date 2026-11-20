function applyStock_(items, sign, type, number, user) {
  const t = table_('products');
  const byArt = {};
  t.rows.forEach(function (r) { byArt[String(r.art).trim()] = r; });
  const now = new Date();
  const log = [];
  items.forEach(function (l) {
    const row = byArt[l.art];
    if (!row || row.stock === '' || row.stock === null) return;
    const change = sign * l.qty;
    patch_(t, row, { stock: num_(row.stock) + change, updatedAt: now });
    log.push({ date: now, art: l.art, change: change, type: type, number: String(number), user: user ? user.name : '', note: '' });
  });
  appendRows_(table_('stock'), log);
}

function findProductRow_(t, art) {
  const row = t.rows.filter(function (r) { return String(r.art).trim() === String(art); })[0];
  if (!row) throw err_('NOT_FOUND');
  return row;
}

function stockIn(p, user) {
  const qty = Math.round(num_(p.qty));
  if (!(qty > 0) || qty > 99999) throw err_('BAD_QTY');
  const res = withLock_(function () {
    const t = table_('products');
    const row = findProductRow_(t, p.art);
    const before = row.stock === '' || row.stock === null ? 0 : num_(row.stock);
    patch_(t, row, { stock: before + qty, updatedAt: new Date() });
    appendRows_(table_('stock'), [{ date: new Date(), art: String(p.art), change: qty, type: 'Приход', number: '', user: user.name, note: clean_(p.note, 200) }]);
    log_(user, 'Приход товара', String(p.art), '+' + qty + ' (было ' + before + ')');
    return productFromRow_(row);
  });
  clearCatalog_();
  return res;
}

function stockSet(p, user) {
  const clear = p.value === '' || p.value === null || p.value === undefined;
  const value = clear ? '' : Math.round(num_(p.value));
  if (!clear && (value < 0 || value > 999999)) throw err_('BAD_QTY');
  const res = withLock_(function () {
    const t = table_('products');
    const row = findProductRow_(t, p.art);
    const before = row.stock === '' || row.stock === null ? null : num_(row.stock);
    patch_(t, row, { stock: value, updatedAt: new Date() });
    const change = clear ? 0 : value - (before || 0);
    appendRows_(table_('stock'), [{ date: new Date(), art: String(p.art), change: change, type: clear ? 'Учёт отключён' : 'Корректировка', number: '', user: user.name, note: clean_(p.note, 200) }]);
    log_(user, 'Корректировка остатка', String(p.art), (before === null ? '—' : before) + ' → ' + (clear ? '—' : value));
    return productFromRow_(row);
  });
  clearCatalog_();
  return res;
}

function stockLog(p) {
  const art = String(p.art || '');
  const rows = table_('stock').rows.filter(function (r) { return !art || String(r.art) === art; }).map(function (r) {
    return { date: iso_(r.date), art: String(r.art), change: num_(r.change), type: String(r.type), number: String(r.number || ''), user: String(r.user || ''), note: String(r.note || '') };
  });
  rows.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return rows.slice(0, 200);
}
