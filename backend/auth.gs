function auth_(idToken) {
  if (!idToken) throw err_('AUTH_REQUIRED');
  const cache = CacheService.getScriptCache();
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(idToken));
  const key = 'tok_' + Utilities.base64EncodeWebSafe(digest).slice(0, 43);
  let email = cache.get(key);
  if (!email) {
    const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw err_('AUTH_INVALID');
    const info = JSON.parse(res.getContentText());
    const now = Math.floor(Date.now() / 1000);
    if (info.aud !== prop_('CLIENT_ID', '')) throw err_('AUTH_INVALID');
    if (String(info.email_verified) !== 'true') throw err_('AUTH_INVALID');
    if (Number(info.exp) <= now) throw err_('AUTH_EXPIRED');
    email = String(info.email || '').trim().toLowerCase();
    const ttl = Math.max(30, Math.min(1800, Number(info.exp) - now));
    cache.put(key, email, ttl);
  }
  const emp = findStaff_(email);
  if (!emp) throw err_('NOT_STAFF');
  return emp;
}

function findStaff_(email) {
  const row = table_('staff').rows.filter(function (r) {
    return String(r.email).trim().toLowerCase() === email && isYes_(r.active);
  })[0];
  if (!row) return null;
  return { email: email, name: String(row.name || ''), phone: String(row.phone || ''), role: String(row.role || '') };
}

function me(p, user) {
  return user;
}
