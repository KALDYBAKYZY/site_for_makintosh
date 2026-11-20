function log_(user, action, target, details) {
  try {
    appendRows_(table_('history'), [{
      date: new Date(),
      user: user ? user.name + ' (' + user.email + ')' : 'Магазин',
      action: action,
      target: String(target || ''),
      details: String(details || '')
    }]);
  } catch (e) {
    console.warn(e);
  }
}
