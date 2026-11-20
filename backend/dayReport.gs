function dayReport(p) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? String(p.date) : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const mode = p.mode === 'assembly' ? 'assembly' : 'summary';
  const rep = String(p.rep || '');
  const orders = table_('orders').rows.filter(function (r) {
    if (!String(r.number) || day_(r.createdAt) !== date) return false;
    const st = statusKey_(r.status);
    if (mode === 'summary' && st === 'cancelled') return false;
    if (mode === 'assembly' && st !== 'new') return false;
    if (rep === '__none' && String(r.repName).trim()) return false;
    if (rep && rep !== '__none' && String(r.repName) !== rep) return false;
    return true;
  });
  const numbers = {};
  orders.forEach(function (r) { numbers[String(r.number)] = true; });
  const agg = {};
  table_('items').rows.forEach(function (r) {
    if (!numbers[String(r.number)]) return;
    const price = num_(r.price);
    const key = String(r.art) + '|' + price;
    if (!agg[key]) agg[key] = { art: String(r.art), name: String(r.name), sup: String(r.sup || ''), unit: String(r.unit || 'шт.'), price: price, qty: 0, sum: 0, photo: String(r.photo || r.art), orders: 0 };
    agg[key].qty += num_(r.qty);
    agg[key].sum += num_(r.sum);
    agg[key].orders += 1;
  });
  const lines = Object.keys(agg).map(function (k) { return agg[k]; }).sort(function (a, b) {
    return a.art === b.art ? a.price - b.price : (a.art < b.art ? -1 : 1);
  });
  const arts = {};
  lines.forEach(function (l) { arts[l.art] = true; });
  return {
    date: date,
    mode: mode,
    rep: rep,
    orders: orders.length,
    products: Object.keys(arts).length,
    qty: lines.reduce(function (s, l) { return s + l.qty; }, 0),
    total: lines.reduce(function (s, l) { return s + l.sum; }, 0),
    numbers: orders.map(function (r) { return String(r.number); }),
    lines: lines,
    generatedAt: new Date().toISOString()
  };
}
