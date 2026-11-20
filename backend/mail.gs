function money_(n) {
  return String(Math.round(num_(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
}

function esc_(s) {
  return String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function sendOrderMail_(order, lines) {
  const to = prop_('NOTIFY_EMAIL', '');
  if (!to) return false;
  try {
    const site = prop_('SITE_URL', '').replace(/\/$/, '');
    const link = site + '/staff/orders/' + encodeURIComponent(order.number);
    const rows = (lines || []).map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc_(l.art) + '</td><td>' + esc_(l.name) + '</td><td align="right">' + l.qty + ' ' + esc_(l.unit) + '</td><td align="right">' + money_(l.sum) + '</td></tr>';
    }).join('');
    const html =
      '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1E1B2E">' +
      '<h2 style="margin:0 0 8px">Новый заказ № ' + esc_(order.number) + '</h2>' +
      '<p style="margin:0 0 12px">' + esc_(order.source) + ' · <b>' + money_(order.total) + '</b></p>' +
      '<p style="margin:0 0 4px">Магазин: ' + esc_(order.shop || '—') + '</p>' +
      '<p style="margin:0 0 4px">Телефон: ' + esc_(order.phone) + '</p>' +
      '<p style="margin:0 0 4px">Адрес: ' + esc_(order.address) + '</p>' +
      (order.comment ? '<p style="margin:0 0 4px">Комментарий: ' + esc_(order.comment) + '</p>' : '') +
      '<table cellpadding="6" style="border-collapse:collapse;margin:12px 0;font-size:13px">' + rows + '</table>' +
      '<p><a href="' + esc_(link) + '" style="background:#7462C4;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none">Открыть заказ</a></p>' +
      '</div>';
    MailApp.sendEmail({
      to: to,
      subject: 'Новый заказ № ' + order.number + ' — ' + money_(order.total),
      htmlBody: html,
      name: 'ИП Кумисбек — сайт'
    });
    return true;
  } catch (e) {
    console.warn(e);
    return false;
  }
}
