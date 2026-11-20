const ONES_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
const ONES_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
const TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function triad(n, female) {
  const out = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) out.push(HUNDREDS[h]);
  if (rest >= 10 && rest < 20) out.push(TEENS[rest - 10]);
  else {
    const t = Math.floor(rest / 10);
    const o = rest % 10;
    if (t) out.push(TENS[t]);
    if (o) out.push((female ? ONES_F : ONES_M)[o]);
  }
  return out;
}

const SCALES = [
  null,
  { forms: ['тысяча', 'тысячи', 'тысяч'], female: true },
  { forms: ['миллион', 'миллиона', 'миллионов'], female: false },
  { forms: ['миллиард', 'миллиарда', 'миллиардов'], female: false }
];

export function numberToWords(value, female = false) {
  let n = Math.floor(Math.abs(Number(value) || 0));
  if (n === 0) return 'ноль';
  const parts = [];
  let i = 0;
  while (n > 0 && i < SCALES.length) {
    const chunk = n % 1000;
    if (chunk) {
      const scale = SCALES[i];
      const words = triad(chunk, scale ? scale.female : female);
      if (scale) words.push(plural(chunk, ...scale.forms));
      parts.unshift(words.join(' '));
    }
    n = Math.floor(n / 1000);
    i++;
  }
  return parts.join(' ');
}

export function qtyInWords(n) {
  return `${numberToWords(n, true)} ${plural(n, 'единица', 'единицы', 'единиц')}`;
}

export function tengeInWords(sum) {
  const whole = Math.floor(Number(sum) || 0);
  const tiyn = Math.round(((Number(sum) || 0) - whole) * 100);
  return `${numberToWords(whole)} тенге ${String(tiyn).padStart(2, '0')} тиын`;
}