const CATEGORIES_KEY = 'categories_v1';

const PALETTE = [
  '#FBE3E8', '#DFF3F8', '#E4DDF5', '#E3F5E1', '#FDEBD3', '#FFF3C9',
  '#E1E8FA', '#DDF2EC', '#F9E1F0', '#F1ECE4', '#FFE4D6', '#E8F0D8',
  '#DCEAF7', '#F3E1FA', '#FDE2E2', '#E0F4F1', '#FFF0D9', '#E6E3F8',
  '#F5E6DC', '#E2F0FB', '#EFE9D4', '#FCE6F2', '#DDEFE3', '#ECE4F4'
];

const DEFAULT_CATEGORIES = [
  ['DL', 'Куклы и сюжетные наборы', 'Қуыршақтар және сюжетті жиынтықтар'],
  ['CR', 'Машинки и транспорт', 'Көліктер мен техника'],
  ['RB', 'Роботы, бластеры и наборы', 'Роботтар, бластерлер және жиынтықтар'],
  ['SQ', 'Сквиши, слаймы и песок', 'Сквиштер, слаймдар және құм'],
  ['RZ', 'Развивающие игрушки', 'Дамытушы ойыншықтар'],
  ['KN', 'Конструкторы', 'Конструкторлар'],
  ['NG', 'Настольные игры', 'Үстел ойындары'],
  ['BB', 'Игрушки для малышей', 'Сәбилерге арналған ойыншықтар'],
  ['PL', 'Мягкие игрушки и фигурки', 'Жұмсақ ойыншықтар мен фигуралар'],
  ['BL', 'Мячи, ледянки и брелоки', 'Доптар, шаналар және брелоктар']
];

function categoryFromRow_(r) {
  return {
    code: String(r.code).trim().toUpperCase(),
    name: String(r.name || ''),
    nameKz: String(r.nameKz || ''),
    color: String(r.color || '').trim(),
    order: num_(r.order),
    hidden: isYes_(r.hidden)
  };
}

function categoriesAll_() {
  const cached = cacheGet_(CATEGORIES_KEY);
  if (cached) return cached;
  const list = table_('categories').rows
    .filter(function (r) { return String(r.code).trim(); })
    .map(categoryFromRow_)
    .sort(function (a, b) { return a.order - b.order; });
  cachePut_(CATEGORIES_KEY, list);
  return list;
}

function clearCategories_() {
  CacheService.getScriptCache().remove(CATEGORIES_KEY);
}

function getCategories() {
  return categoriesAll_().filter(function (c) { return !c.hidden; }).map(function (c) {
    return { code: c.code, name: c.name, nameKz: c.nameKz, color: c.color, order: c.order };
  });
}

function staffCategories() {
  return { items: categoriesAll_(), palette: PALETTE };
}

function freeColor_(list) {
  const used = {};
  list.forEach(function (c) { used[c.color.toUpperCase()] = true; });
  const free = PALETTE.filter(function (c) { return !used[c.toUpperCase()]; });
  return free.length ? free[0] : PALETTE[list.length % PALETTE.length];
}

function colorTaken_(list, color, exceptCode) {
  return list.some(function (c) { return c.code !== exceptCode && c.color.toUpperCase() === color.toUpperCase(); });
}

function saveCategory(p, user) {
  const code = clean_(p.code, 2).toUpperCase();
  const name = clean_(p.name, 60);
  const nameKz = clean_(p.nameKz, 60);
  const color = clean_(p.color, 7);
  if (!name) throw err_('NAME_REQUIRED');
  if (color && !/^#[0-9A-Fa-f]{6}$/.test(color)) throw err_('BAD_COLOR');
  const result = withLock_(function () {
    const t = table_('categories');
    const list = t.rows.filter(function (r) { return String(r.code).trim(); }).map(categoryFromRow_);
    const row = t.rows.filter(function (r) { return String(r.code).trim().toUpperCase() === code; })[0];
    if (p.isNew) {
      if (!/^[A-Z]{2}$/.test(code)) throw err_('BAD_CODE');
      if (row) throw err_('CODE_TAKEN');
      const finalColor = color && !colorTaken_(list, color, '') ? color : freeColor_(list);
      const order = list.reduce(function (m, c) { return Math.max(m, c.order); }, 0) + 1;
      appendRows_(t, [{ code: code, name: name, nameKz: nameKz, color: finalColor, order: order, hidden: '', createdAt: new Date() }]);
      log_(user, 'Новая категория', code, name);
      return { code: code, name: name, nameKz: nameKz, color: finalColor, order: order, hidden: false };
    }
    if (!row) throw err_('NOT_FOUND');
    const values = { name: name, nameKz: nameKz };
    if (color) {
      if (colorTaken_(list, color, code)) throw err_('COLOR_TAKEN');
      values.color = color;
    }
    const before = categoryFromRow_(row);
    patch_(t, row, values);
    const after = categoryFromRow_(row);
    log_(user, 'Категория изменена', code, before.name !== after.name ? before.name + ' → ' + after.name : 'данные');
    return after;
  });
  clearCategories_();
  return result;
}

function setCategoryHidden(p, user) {
  const code = String(p.code || '').toUpperCase();
  const result = withLock_(function () {
    const t = table_('categories');
    const row = t.rows.filter(function (r) { return String(r.code).trim().toUpperCase() === code; })[0];
    if (!row) throw err_('NOT_FOUND');
    patch_(t, row, { hidden: p.hidden ? 'да' : '' });
    log_(user, p.hidden ? 'Категория скрыта' : 'Категория показана', code, '');
    return categoryFromRow_(row);
  });
  clearCategories_();
  return result;
}

function moveCategory(p, user) {
  const code = String(p.code || '').toUpperCase();
  const dir = Number(p.dir) < 0 ? -1 : 1;
  withLock_(function () {
    const t = table_('categories');
    const rows = t.rows.filter(function (r) { return String(r.code).trim(); }).sort(function (a, b) { return num_(a.order) - num_(b.order); });
    rows.forEach(function (r, i) { if (num_(r.order) !== i + 1) patch_(t, r, { order: i + 1 }); });
    const i = rows.findIndex(function (r) { return String(r.code).trim().toUpperCase() === code; });
    if (i < 0) throw err_('NOT_FOUND');
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    patch_(t, rows[i], { order: j + 1 });
    patch_(t, rows[j], { order: i + 1 });
    log_(user, 'Порядок категорий', code, dir < 0 ? 'выше' : 'ниже');
  });
  clearCategories_();
  return staffCategories();
}

function seedCategories_() {
  const t = table_('categories');
  if (t.rows.some(function (r) { return String(r.code).trim(); })) return 0;
  const now = new Date();
  appendRows_(t, DEFAULT_CATEGORIES.map(function (c, i) {
    return { code: c[0], name: c[1], nameKz: c[2], color: PALETTE[i], order: i + 1, hidden: '', createdAt: now };
  }));
  clearCategories_();
  return DEFAULT_CATEGORIES.length;
}
