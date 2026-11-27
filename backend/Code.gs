const TZ = 'Asia/Almaty';
const LOW_STOCK = 15;
const UNITS = ['шт.', 'набор', 'упак.'];

const STATUS = { new: 'Новый', assembled: 'Собран', delivered: 'Доставлен и оплачен', cancelled: 'Отменён' };
const SOURCE = { client: 'Магазин сам', staff: 'Сотрудник' };

const SCHEMA = {
  products: {
    name: 'Товары',
    cols: [
      ['art', 'Наш артикул', 't'],
      ['name', 'Наименование', 't'],
      ['sup', 'Артикул поставщика', 't'],
      ['cat', 'Категория', 't'],
      ['price', 'Цена', 'n'],
      ['unit', 'Ед.', 't'],
      ['photo', 'Фото', 't'],
      ['hidden', 'Скрыт', 't'],
      ['stock', 'Остаток', 'n'],
      ['updatedAt', 'Изменён', 'd']
    ]
  },
  orders: {
    name: 'Заказы',
    cols: [
      ['number', 'Номер', 't'],
      ['createdAt', 'Дата', 'd'],
      ['source', 'Источник', 't'],
      ['status', 'Статус', 't'],
      ['shop', 'Магазин', 't'],
      ['phone', 'Телефон', 't'],
      ['address', 'Адрес', 't'],
      ['comment', 'Комментарий', 't'],
      ['repName', 'Торговый', 't'],
      ['repPhone', 'Телефон торгового', 't'],
      ['positions', 'Позиций', 'n'],
      ['qty', 'Штук', 'n'],
      ['total', 'Сумма', 'n'],
      ['stockDone', 'Списано со склада', 't'],
      ['mailSent', 'Письмо', 't'],
      ['token', 'Код ссылки', 't'],
      ['requestId', 'ID запроса', 't'],
      ['updatedAt', 'Изменён', 'd'],
      ['updatedBy', 'Кто изменил', 't']
    ]
  },
  items: {
    name: 'Позиции',
    cols: [
      ['number', 'Номер заказа', 't'],
      ['art', 'Наш артикул', 't'],
      ['name', 'Наименование', 't'],
      ['sup', 'Артикул поставщика', 't'],
      ['unit', 'Ед.', 't'],
      ['qty', 'Кол-во', 'n'],
      ['price', 'Цена', 'n'],
      ['sum', 'Сумма', 'n'],
      ['photo', 'Фото', 't']
    ]
  },
  stock: {
    name: 'Склад',
    cols: [
      ['date', 'Дата', 'd'],
      ['art', 'Наш артикул', 't'],
      ['change', 'Изменение', 'n'],
      ['type', 'Тип', 't'],
      ['number', 'Заказ', 't'],
      ['user', 'Кто', 't'],
      ['note', 'Заметка', 't']
    ]
  },
  staff: {
    name: 'Сотрудники',
    cols: [
      ['email', 'Почта', 't'],
      ['name', 'Имя', 't'],
      ['phone', 'Телефон', 't'],
      ['role', 'Роль', 't'],
      ['active', 'Активен', 't']
    ]
  },
  categories: {
    name: 'Категории',
    cols: [
      ['code', 'Код', 't'],
      ['name', 'Название', 't'],
      ['nameKz', 'Название KZ', 't'],
      ['color', 'Цвет', 't'],
      ['order', 'Порядок', 'n'],
      ['hidden', 'Скрыта', 't'],
      ['createdAt', 'Создана', 'd']
    ]
  },
  history: {
    name: 'История',
    cols: [
      ['date', 'Дата', 'd'],
      ['user', 'Кто', 't'],
      ['action', 'Действие', 't'],
      ['target', 'Объект', 't'],
      ['details', 'Детали', 't']
    ]
  }
};

function routes_() {
  return {
    public: {
      getCatalog: getCatalog,
      getCategories: getCategories,
      createOrder: createOrder,
      getOrderByToken: getOrderByToken
    },
    staff: {
      me: me,
      staffCatalog: staffCatalog,
      staffCategories: staffCategories,
      saveCategory: saveCategory,
      setCategoryHidden: setCategoryHidden,
      moveCategory: moveCategory,
      createStaffOrder: createStaffOrder,
      listOrders: listOrders,
      getOrder: getOrder,
      setStatus: setStatus,
      assignOrder: assignOrder,
      updateOrder: updateOrder,
      resendMail: resendMail,
      dayReport: dayReport,
      saveProduct: saveProduct,
      setHidden: setHidden,
      cloudinarySign: cloudinarySign,
      stockIn: stockIn,
      stockSet: stockSet,
      stockLog: stockLog
    }
  };
}

function doGet() {
  return json_({ ok: true, service: 'kumisbek' });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '');
    const payload = body.payload || {};
    const r = routes_();
    if (r.public[action]) return json_({ ok: true, data: r.public[action](payload) });
    if (!r.staff[action]) throw err_('UNKNOWN_ACTION');
    const user = auth_(body.idToken);
    return json_({ ok: true, data: r.staff[action](payload, user) });
  } catch (x) {
    if (!x.code) console.error(x && x.stack ? x.stack : x);
    return json_({ ok: false, code: x.code || 'SERVER_ERROR', message: String((x && x.message) || x), details: x.details || null });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function err_(code, details) {
  const e = new Error(code);
  e.code = code;
  e.details = details || null;
  return e;
}

function prop_(key, def) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  return v === null || v === '' ? def : v;
}

function isYes_(v) {
  if (v === true) return true;
  return ['да', 'yes', 'true', '1', '+'].indexOf(String(v).trim().toLowerCase()) >= 0;
}

function clean_(v, max) {
  return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200);
}

function iso_(d) {
  return d instanceof Date ? d.toISOString() : (d ? String(d) : '');
}

function day_(d) {
  return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : '';
}

function num_(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

function statusKey_(label) {
  for (const k in STATUS) if (STATUS[k] === label) return k;
  return 'new';
}

function sourceKey_(label) {
  return label === SOURCE.staff ? 'staff' : 'client';
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function sheet_(key) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SCHEMA[key].name);
  if (!sh) throw err_('NO_SHEET', SCHEMA[key].name);
  return sh;
}

function table_(key) {
  const sh = sheet_(key);
  const values = sh.getDataRange().getValues();
  const header = values.length ? values.shift() : [];
  const idx = {};
  SCHEMA[key].cols.forEach(function (c) { idx[c[0]] = header.indexOf(c[1]); });
  const rows = [];
  values.forEach(function (r, i) {
    const o = { _row: i + 2 };
    for (const k in idx) {
      let v = idx[k] >= 0 ? r[idx[k]] : '';
      if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
      o[k] = v;
    }
    rows.push(o);
  });
  return { sh: sh, idx: idx, rows: rows, width: header.length, key: key };
}

function safeCell_(v) {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function textKeys_(key) {
  const out = {};
  SCHEMA[key].cols.forEach(function (c) { if (c[2] === 't') out[c[0]] = true; });
  return out;
}

function rateLimit_(key, max, seconds) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('rl_' + key) || 0);
  if (n >= max) throw err_('TOO_MANY_REQUESTS');
  cache.put('rl_' + key, String(n + 1), seconds);
}

function formats_(t) {
  const f = [];
  for (let i = 0; i < t.width; i++) f.push('General');
  SCHEMA[t.key].cols.forEach(function (c) {
    const i = t.idx[c[0]];
    if (i < 0) return;
    f[i] = c[2] === 't' ? '@' : c[2] === 'd' ? 'dd.mm.yyyy hh:mm' : '0';
  });
  return f;
}

function appendRows_(t, objs) {
  if (!objs.length) return;
  const fmt = formats_(t);
  const text = textKeys_(t.key);
  const data = objs.map(function (o) {
    const row = [];
    for (let i = 0; i < t.width; i++) row.push('');
    for (const k in t.idx) {
      if (t.idx[k] >= 0 && o[k] !== undefined && o[k] !== null) row[t.idx[k]] = text[k] ? safeCell_(String(o[k])) : o[k];
    }
    return row;
  });
  const start = t.sh.getLastRow() + 1;
  const range = t.sh.getRange(start, 1, data.length, t.width);
  range.setNumberFormats(data.map(function () { return fmt; }));
  range.setValues(data);
}

function patch_(t, row, values) {
  for (const k in values) {
    const i = t.idx[k];
    if (i < 0 || i === undefined) continue;
    const cell = t.sh.getRange(row._row, i + 1);
    const col = SCHEMA[t.key].cols.filter(function (c) { return c[0] === k; })[0];
    if (col && col[2] === 't') {
      cell.setNumberFormat('@');
      cell.setValue(safeCell_(String(values[k] === null || values[k] === undefined ? '' : values[k])));
    } else {
      cell.setValue(values[k]);
    }
    row[k] = values[k];
  }
}
