function createOrder(p) {
  return createOrder_(p, null);
}

function createStaffOrder(p, user) {
  return createOrder_(p, user);
}

function readContacts_(p) {
  const c = {
    address: clean_(p.address, 300),
    phone: clean_(p.phone, 40),
    shop: clean_(p.shop, 120),
    comment: clean_(p.comment, 500)
  };
  if (!c.address) throw err_('ADDRESS_REQUIRED');
  if (c.phone.replace(/\D/g, '').length < 10) throw err_('PHONE_REQUIRED');
  return c;
}

function buildLines_(items, catalog, strict) {
  if (!Array.isArray(items) || !items.length) throw err_('EMPTY_CART');
  if (items.length > 300) throw err_('TOO_MANY_ITEMS');
  const map = {};
  catalog.forEach(function (p) { map[p.art] = p; });
  const merged = {};
  const order = [];
  items.forEach(function (it) {
    const art = String(it.art || '');
    const qty = Math.floor(num_(it.qty));
    if (!(qty > 0) || qty > 99999) throw err_('BAD_QTY', { art: art });
    if (!merged[art]) { merged[art] = { art: art, qty: 0, price: it.price }; order.push(art); }
    merged[art].qty += qty;
  });
  const changed = [];
  const lines = [];
  order.forEach(function (art) {
    const it = merged[art];
    const prod = map[art];
    if (!prod || prod.hidden) { changed.push({ art: art, reason: 'unavailable' }); return; }
    if (strict && it.price !== undefined && num_(it.price) !== prod.price) changed.push({ art: art, reason: 'price', price: prod.price });
    if (strict && prod.stock !== null && prod.stock <= 0) changed.push({ art: art, reason: 'out' });
    lines.push({ art: art, name: prod.name, sup: prod.sup, unit: prod.unit, qty: it.qty, price: prod.price, sum: it.qty * prod.price, photo: prod.photo });
  });
  return { lines: lines, changed: changed };
}

function totals_(lines) {
  return lines.reduce(function (a, l) {
    a.positions += 1;
    a.qty += l.qty;
    a.total += l.sum;
    return a;
  }, { positions: 0, qty: 0, total: 0 });
}

function nextNumber_(rows, now) {
  const base = Utilities.formatDate(now, TZ, 'ddMMyy-HHmm');
  const used = {};
  rows.forEach(function (r) { used[String(r.number)] = true; });
  if (!used[base]) return base;
  let i = 2;
  while (used[base + '-' + i]) i++;
  return base + '-' + i;
}

function createOrder_(p, user) {
  const contacts = readContacts_(p);
  const rawId = String(p.requestId || '');
  const requestId = /^[A-Za-z0-9]{16,64}$/.test(rawId) ? rawId : '';
  if (!user) {
    rateLimit_('orders_all', 40, 600);
    rateLimit_('orders_' + contacts.phone.replace(/\D/g, ''), 6, 600);
  }
  const result = withLock_(function () {
    const ot = table_('orders');
    if (requestId) {
      const existing = ot.rows.filter(function (r) { return String(r.requestId) === requestId; })[0];
      if (existing) return { order: existing, lines: null, repeated: true };
    }
    const built = buildLines_(p.items, catalogAll_(), !user);
    if (built.changed.length) throw err_('CART_CHANGED', built.changed);
    const lines = built.lines;
    const sums = totals_(lines);
    const now = new Date();
    const number = nextNumber_(ot.rows, now);
    const order = {
      number: number,
      createdAt: now,
      source: user ? SOURCE.staff : SOURCE.client,
      status: STATUS.new,
      shop: contacts.shop,
      phone: contacts.phone,
      address: contacts.address,
      comment: contacts.comment,
      repName: user ? clean_(p.repName || user.name, 80) : '',
      repPhone: user ? clean_(p.repPhone || user.phone, 40) : '',
      positions: sums.positions,
      qty: sums.qty,
      total: sums.total,
      stockDone: '',
      mailSent: '',
      token: Utilities.getUuid().replace(/-/g, ''),
      requestId: requestId,
      updatedAt: now,
      updatedBy: user ? user.name : 'Магазин'
    };
    appendRows_(ot, [order]);
    appendRows_(table_('items'), lines.map(function (l) {
      return { number: number, art: l.art, name: l.name, sup: l.sup, unit: l.unit, qty: l.qty, price: l.price, sum: l.sum, photo: l.photo };
    }));
    log_(user, 'Новый заказ', number, order.source + ', ' + sums.total + ' ₸');
    return { order: order, lines: lines, repeated: false };
  });
  if (!result.repeated) {
    const sent = sendOrderMail_(result.order, result.lines);
    if (sent) markMail_(result.order.number);
  }
  const o = result.order;
  return { number: String(o.number), token: String(o.token), total: num_(o.total), status: statusKey_(o.status), createdAt: iso_(o.createdAt) };
}

function markMail_(number) {
  try {
    const t = table_('orders');
    const row = t.rows.filter(function (r) { return String(r.number) === number; })[0];
    if (row) patch_(t, row, { mailSent: 'да' });
  } catch (e) {
    console.warn(e);
  }
}

function itemsOf_(number, itemRows) {
  const rows = itemRows || table_('items').rows;
  return rows.filter(function (r) { return String(r.number) === String(number); }).map(function (r) {
    return { art: String(r.art), name: String(r.name), sup: String(r.sup || ''), unit: String(r.unit || 'шт.'), qty: num_(r.qty), price: num_(r.price), sum: num_(r.sum), photo: String(r.photo || r.art) };
  });
}

function orderView_(r, withPrivate) {
  const o = {
    number: String(r.number),
    createdAt: iso_(r.createdAt),
    updatedAt: iso_(r.updatedAt),
    source: sourceKey_(r.source),
    status: statusKey_(r.status),
    shop: String(r.shop || ''),
    phone: String(r.phone || ''),
    address: String(r.address || ''),
    comment: String(r.comment || ''),
    repName: String(r.repName || ''),
    repPhone: String(r.repPhone || ''),
    positions: num_(r.positions),
    qty: num_(r.qty),
    total: num_(r.total)
  };
  if (withPrivate) {
    o.token = String(r.token || '');
    o.stockDone = isYes_(r.stockDone);
    o.mailSent = isYes_(r.mailSent);
    o.updatedBy = String(r.updatedBy || '');
  }
  return o;
}

function getOrderByToken(p) {
  const token = String(p.token || '');
  if (!/^[a-f0-9]{32}$/.test(token)) throw err_('NOT_FOUND');
  const row = table_('orders').rows.filter(function (r) { return String(r.token) === token; })[0];
  if (!row) throw err_('NOT_FOUND');
  const o = orderView_(row, false);
  o.phone = maskPhone_(o.phone);
  o.items = itemsOf_(row.number);
  return o;
}

function maskPhone_(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length < 6) return '';
  if (d.length === 11) return '+' + d.charAt(0) + ' ' + d.slice(1, 4) + ' ••• •• ' + d.slice(-2);
  return d.slice(0, 3) + ' ••• ' + d.slice(-2);
}

function findOrder_(t, number) {
  const row = t.rows.filter(function (r) { return String(r.number) === String(number); })[0];
  if (!row) throw err_('NOT_FOUND');
  return row;
}

function listOrders(p) {
  const date = String(p.date || '');
  const status = String(p.status || '');
  const rep = String(p.rep || '');
  const q = String(p.q || '').trim().toLowerCase();
  const list = table_('orders').rows.filter(function (r) {
    if (!String(r.number)) return false;
    if (date && day_(r.createdAt) !== date) return false;
    if (status && statusKey_(r.status) !== status) return false;
    if (rep === '__none' && String(r.repName).trim()) return false;
    if (rep && rep !== '__none' && String(r.repName) !== rep) return false;
    if (q) {
      const hay = [r.number, r.shop, r.address, r.phone].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }).map(function (r) { return orderView_(r, false); });
  list.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
  const reps = {};
  table_('orders').rows.forEach(function (r) { if (String(r.repName).trim()) reps[String(r.repName)] = true; });
  return { orders: list.slice(0, 300), total: list.length, reps: Object.keys(reps).sort() };
}

function getOrder(p) {
  const row = findOrder_(table_('orders'), p.number);
  const o = orderView_(row, true);
  o.items = itemsOf_(row.number);
  return o;
}

function setStatus(p, user) {
  const key = String(p.status || '');
  if (!STATUS[key]) throw err_('BAD_STATUS');
  const res = withLock_(function () {
    const t = table_('orders');
    const row = findOrder_(t, p.number);
    const before = statusKey_(row.status);
    if (before === key) return row;
    const items = itemsOf_(row.number);
    const done = isYes_(row.stockDone);
    const needOut = key === 'assembled' || key === 'delivered';
    let stockDone = done;
    if (needOut && !done) {
      applyStock_(items, -1, 'Списание по заказу', row.number, user);
      stockDone = true;
    }
    if (!needOut && done) {
      applyStock_(items, 1, key === 'cancelled' ? 'Возврат: отмена заказа' : 'Возврат: заказ снова новый', row.number, user);
      stockDone = false;
    }
    patch_(t, row, { status: STATUS[key], stockDone: stockDone ? 'да' : '', updatedAt: new Date(), updatedBy: user.name });
    log_(user, 'Статус заказа', row.number, STATUS[before] + ' → ' + STATUS[key] + (p.reason ? ' (' + clean_(p.reason, 200) + ')' : ''));
    return row;
  });
  clearCatalog_();
  return getOrder({ number: res.number });
}

function assignOrder(p, user) {
  withLock_(function () {
    const t = table_('orders');
    const row = findOrder_(t, p.number);
    const name = clean_(p.repName, 80);
    const phone = clean_(p.repPhone, 40);
    if (!name) throw err_('REP_REQUIRED');
    if (p.onlyIfEmpty && String(row.repName).trim() && String(row.repName) !== name) throw err_('ALREADY_ASSIGNED', { repName: String(row.repName) });
    const before = String(row.repName || '');
    patch_(t, row, { repName: name, repPhone: phone, updatedAt: new Date(), updatedBy: user.name });
    log_(user, 'Торговый по заказу', row.number, (before || '—') + ' → ' + name);
  });
  return getOrder({ number: p.number });
}

function updateOrder(p, user) {
  withLock_(function () {
    const ot = table_('orders');
    const row = findOrder_(ot, p.number);
    const values = { updatedAt: new Date(), updatedBy: user.name };
    if (p.contacts) {
      const c = readContacts_(p.contacts);
      values.address = c.address;
      values.phone = c.phone;
      values.shop = c.shop;
      values.comment = c.comment;
    }
    if (p.items) {
      if (isYes_(row.stockDone)) throw err_('ORDER_LOCKED');
      const it = table_('items');
      const old = itemsOf_(row.number, it.rows);
      const oldPrice = {};
      old.forEach(function (l) { oldPrice[l.art] = l.price; });
      const catalog = catalogAll_().map(function (prod) {
        return oldPrice[prod.art] !== undefined ? Object.assign({}, prod, { price: oldPrice[prod.art], hidden: false }) : prod;
      });
      old.forEach(function (l) {
        if (!catalog.some(function (c) { return c.art === l.art; })) catalog.push({ art: l.art, name: l.name, sup: l.sup, unit: l.unit, price: l.price, photo: l.photo, hidden: false, stock: null });
      });
      const built = buildLines_(p.items, catalog, false);
      if (built.changed.length) throw err_('CART_CHANGED', built.changed);
      const rowsToDelete = it.rows.filter(function (r) { return String(r.number) === String(row.number); }).map(function (r) { return r._row; }).sort(function (a, b) { return b - a; });
      rowsToDelete.forEach(function (n) { it.sh.deleteRow(n); });
      appendRows_(table_('items'), built.lines.map(function (l) {
        return { number: row.number, art: l.art, name: l.name, sup: l.sup, unit: l.unit, qty: l.qty, price: l.price, sum: l.sum, photo: l.photo };
      }));
      const sums = totals_(built.lines);
      values.positions = sums.positions;
      values.qty = sums.qty;
      values.total = sums.total;
    }
    patch_(ot, row, values);
    log_(user, 'Заказ изменён', row.number, p.items ? 'состав, сумма ' + values.total + ' ₸' : 'данные магазина');
  });
  return getOrder({ number: p.number });
}

function resendMail(p, user) {
  const t = table_('orders');
  const row = findOrder_(t, p.number);
  const order = orderView_(row, true);
  const ok = sendOrderMail_(Object.assign({}, order, { source: row.source }), itemsOf_(row.number));
  if (ok) patch_(t, row, { mailSent: 'да' });
  log_(user, 'Письмо повторно', row.number, ok ? 'отправлено' : 'ошибка');
  return { sent: ok };
}
