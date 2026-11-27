const CATALOG_KEY = 'catalog_v1';

function productFromRow_(r) {
  const stock = r.stock === '' || r.stock === null || r.stock === undefined ? null : num_(r.stock);
  return {
    art: String(r.art).trim(),
    name: String(r.name || ''),
    sup: String(r.sup || ''),
    cat: String(r.cat || '').trim(),
    price: num_(r.price),
    unit: String(r.unit || 'шт.'),
    photo: String(r.photo || r.art).trim(),
    hidden: isYes_(r.hidden),
    stock: stock
  };
}

function catalogAll_() {
  const cached = cacheGet_(CATALOG_KEY);
  if (cached) return cached;
  const list = table_('products').rows.filter(function (r) { return String(r.art).trim(); }).map(productFromRow_);
  cachePut_(CATALOG_KEY, list);
  return list;
}

function clearCatalog_() {
  CacheService.getScriptCache().remove(CATALOG_KEY);
}

function cachePut_(key, obj) {
  try {
    const blob = Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json'));
    const s = Utilities.base64Encode(blob.getBytes());
    if (s.length < 95000) CacheService.getScriptCache().put(key, s, 600);
  } catch (e) {
    console.warn(e);
  }
}

function cacheGet_(key) {
  try {
    const s = CacheService.getScriptCache().get(key);
    if (!s) return null;
    const blob = Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip');
    return JSON.parse(Utilities.ungzip(blob).getDataAsString());
  } catch (e) {
    return null;
  }
}

function getCatalog() {
  return catalogAll_().filter(function (p) { return !p.hidden; }).map(function (p) {
    return {
      art: p.art,
      name: p.name,
      sup: p.sup,
      cat: p.cat,
      price: p.price,
      unit: p.unit,
      photo: p.photo,
      inStock: p.stock === null || p.stock > 0
    };
  });
}

function staffCatalog() {
  return { items: catalogAll_(), lowStock: LOW_STOCK };
}

function nextArt_(rows, cat) {
  let max = 0;
  rows.forEach(function (r) {
    const m = String(r.art).trim().match(/^([A-Z]{2})-(\d+)$/);
    if (m && m[1] === cat) max = Math.max(max, Number(m[2]));
  });
  return cat + '-' + String(max + 1).padStart(3, '0');
}

function saveProduct(p, user) {
  const name = clean_(p.name, 120);
  const sup = clean_(p.sup, 60);
  const cat = clean_(p.cat, 2).toUpperCase();
  const price = Math.round(num_(p.price));
  const unit = UNITS.indexOf(p.unit) >= 0 ? p.unit : 'шт.';
  if (!name) throw err_('NAME_REQUIRED');
  const category = categoriesAll_().filter(function (c) { return c.code === cat; })[0];
  if (!category) throw err_('BAD_CATEGORY');
  if (category.hidden && !p.art) throw err_('CATEGORY_HIDDEN');
  if (!(price > 0)) throw err_('BAD_PRICE');
  return withLock_(function () {
    const t = table_('products');
    const now = new Date();
    let product;
    if (p.art) {
      const row = t.rows.filter(function (r) { return String(r.art).trim() === p.art; })[0];
      if (!row) throw err_('NOT_FOUND');
      const values = { name: name, sup: sup, cat: cat, price: price, unit: unit, updatedAt: now };
      if (p.photo) values.photo = clean_(p.photo, 200);
      if (p.hidden !== undefined) values.hidden = p.hidden ? 'да' : '';
      const before = productFromRow_(row);
      patch_(t, row, values);
      product = productFromRow_(row);
      const changes = [];
      if (before.price !== product.price) changes.push('цена ' + before.price + ' → ' + product.price);
      if (before.name !== product.name) changes.push('название');
      if (before.photo !== product.photo) changes.push('фото');
      if (before.cat !== product.cat) changes.push('категория ' + before.cat + ' → ' + product.cat);
      log_(user, 'Изменён товар', product.art, changes.join(', '));
    } else {
      const art = nextArt_(t.rows, cat);
      const startStock = p.stock === '' || p.stock === null || p.stock === undefined ? '' : Math.max(0, Math.round(num_(p.stock)));
      appendRows_(t, [{ art: art, name: name, sup: sup, cat: cat, price: price, unit: unit, photo: clean_(p.photo, 200) || art, hidden: p.hidden ? 'да' : '', stock: startStock, updatedAt: now }]);
      product = { art: art, name: name, sup: sup, cat: cat, price: price, unit: unit, photo: clean_(p.photo, 200) || art, hidden: !!p.hidden, stock: startStock === '' ? null : startStock };
      if (startStock !== '' && startStock > 0) {
        appendRows_(table_('stock'), [{ date: now, art: art, change: startStock, type: 'Начальный остаток', number: '', user: user.name, note: '' }]);
      }
      log_(user, 'Добавлен товар', art, name + ', ' + price + ' ₸');
    }
    clearCatalog_();
    return product;
  });
}

function setHidden(p, user) {
  return withLock_(function () {
    const t = table_('products');
    const row = t.rows.filter(function (r) { return String(r.art).trim() === p.art; })[0];
    if (!row) throw err_('NOT_FOUND');
    patch_(t, row, { hidden: p.hidden ? 'да' : '', updatedAt: new Date() });
    log_(user, p.hidden ? 'Товар скрыт' : 'Товар показан', p.art, '');
    clearCatalog_();
    return productFromRow_(row);
  });
}

function cloudinarySign(p) {
  const publicId = String(p.art || '');
  if (!/^[A-Z]{2}-\d{3,}$/.test(publicId)) throw err_('BAD_ART');
  const secret = prop_('CLOUDINARY_API_SECRET', '');
  const apiKey = prop_('CLOUDINARY_API_KEY', '');
  if (!secret || !apiKey) throw err_('CLOUDINARY_NOT_SET');
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = 'overwrite=true&public_id=' + publicId + '&timestamp=' + timestamp + secret;
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, toSign, Utilities.Charset.UTF_8);
  const signature = bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  return { cloudName: prop_('CLOUDINARY_CLOUD', 'z1rcsajd'), apiKey: apiKey, timestamp: timestamp, signature: signature, publicId: publicId };
}
