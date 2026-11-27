const STAFF_SEED = [
  ['murzakhankenes@gmail.com', 'Кеңес Мырзахан', '+7 705 884 43 60', 'сотрудник', 'да'],
  ['zhaiylgangulnaz@gmail.com', 'Гульназ', '', 'сотрудник', 'да'],
  ['kumisbekovbakdaulet9@gmail.com', 'Бақдаулет', '+7 705 557 88 08', 'сотрудник', 'да']
];

const PROPS_DEFAULT = {
  CLIENT_ID: '956998297923-28u42sflemq62so9pqfupqsee9s904t8.apps.googleusercontent.com',
  CLOUDINARY_CLOUD: 'z1rcsajd',
  NOTIFY_EMAIL: 'murzakhankenes@gmail.com',
  SITE_URL: 'https://kumisbek.vercel.app'
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(SCHEMA).forEach(function (key) {
    const def = SCHEMA[key];
    let sh = ss.getSheetByName(def.name);
    if (!sh) sh = ss.insertSheet(def.name);
    const labels = def.cols.map(function (c) { return c[1]; });
    sh.getRange(1, 1, 1, labels.length).setValues([labels]).setFontWeight('bold').setBackground('#E4DDF5');
    sh.setFrozenRows(1);
    def.cols.forEach(function (c, i) {
      const range = sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1);
      range.setNumberFormat(c[2] === 't' ? '@' : c[2] === 'd' ? 'dd.mm.yyyy hh:mm' : '0');
    });
  });
  ['Лист1', 'Sheet1', 'Лист 1'].forEach(function (n) {
    const sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() <= 1 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });

  const staff = table_('staff');
  const known = {};
  staff.rows.forEach(function (r) { known[String(r.email).trim().toLowerCase()] = true; });
  appendRows_(staff, STAFF_SEED.filter(function (s) { return !known[s[0]]; }).map(function (s) {
    return { email: s[0], name: s[1], phone: s[2], role: s[3], active: s[4] };
  }));

  const products = table_('products');
  if (!products.rows.some(function (r) { return String(r.art).trim(); })) {
    const now = new Date();
    appendRows_(products, SEED_PRODUCTS.map(function (p) {
      return { art: p[0], name: p[1], sup: p[2], cat: p[0].slice(0, 2), price: p[3], unit: p[4], photo: p[0], hidden: '', stock: '', updatedAt: now };
    }));
  }

  seedCategories_();

  const props = PropertiesService.getScriptProperties();
  Object.keys(PROPS_DEFAULT).forEach(function (k) {
    if (!props.getProperty(k)) props.setProperty(k, PROPS_DEFAULT[k]);
  });
  ['CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].forEach(function (k) {
    if (props.getProperty(k) === null) props.setProperty(k, '');
  });

  ss.setActiveSheet(ss.getSheetByName(SCHEMA.products.name));
  clearCatalog_();
  return 'Готово: ' + table_('products').rows.length + ' товаров, ' + table_('categories').rows.length + ' категорий, ' + table_('staff').rows.length + ' сотрудников';
}

function testMail() {
  return sendOrderMail_({ number: 'TEST', source: 'Проверка', total: 0, shop: 'Тест', phone: '-', address: '-', comment: '' }, []);
}