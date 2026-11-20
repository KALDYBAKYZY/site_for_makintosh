import { money } from './format.js';

export function orderLink(token) {
  return `${window.location.origin}/order/${token}`;
}

export function orderMessage(order) {
  const lines = [
    'Здравствуйте!',
    `По заказу № ${order.number} сумма товаров составляет ${money(order.total).replace(/ /g, ' ')}.`,
    'Накладная во вложении.'
  ];
  if (order.repName) lines.push(`Ваш торговый представитель: ${order.repName}${order.repPhone ? ', ' + order.repPhone : ''}.`);
  if (order.token) lines.push(`Статус заказа: ${orderLink(order.token)}`);
  return lines.join('\n');
}

export function whatsappUrl(phoneDigits, text) {
  const base = phoneDigits ? `https://wa.me/${phoneDigits}` : 'https://wa.me/';
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
