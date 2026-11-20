import { COMPANY, LEGAL } from '../config.js';
import { qtyInWords, tengeInWords } from './numberWords.js';
import { dateOnly, dateTime } from './format.js';

const VIOLET = 'FF7462C4';
const YELLOW = 'FFFFF6D6';
const thin = { style: 'thin', color: { argb: 'FFB9AEDB' } };
const box = { top: thin, left: thin, bottom: thin, right: thin };

async function newBook() {
  const mod = await import('exceljs');
  const ExcelJS = mod.default || mod;
  const wb = new ExcelJS.Workbook();
  wb.creator = COMPANY;
  wb.created = new Date();
  return wb;
}

async function save(wb, filename) {
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const black = { style: 'thin', color: { argb: 'FF1E1B2E' } };
const cellBox = { top: black, left: black, bottom: black, right: black };
const GRAY = 'FFF2F0F7';

function put(ws, ref, value, style = {}) {
  const c = ws.getCell(ref);
  c.value = value;
  c.font = { name: 'Arial', size: style.size || 9, bold: !!style.bold, italic: !!style.italic };
  c.alignment = { horizontal: style.align || 'left', vertical: style.valign || 'middle', wrapText: style.wrap !== false };
  if (style.border) c.border = cellBox;
  if (style.fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
  if (style.numFmt) c.numFmt = style.numFmt;
  return c;
}

function area(ws, range, value, style = {}) {
  ws.mergeCells(range);
  const [a, b] = range.split(':');
  put(ws, a, value, style);
  if (style.border) {
    const s = ws.getCell(a);
    const e = ws.getCell(b);
    for (let r = s.row; r <= e.row; r++) for (let col = s.col; col <= e.col; col++) ws.getCell(r, col).border = cellBox;
  }
}

export async function downloadInvoice(order) {
  const wb = await newBook();
  const ws = wb.addWorksheet('Накладная З-2', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } }
  });
  ws.columns = [{ width: 6 }, { width: 42 }, { width: 14 }, { width: 10 }, { width: 11 }, { width: 11 }, { width: 14 }, { width: 15 }, { width: 14 }];

  area(ws, 'F1:I1', 'Приложение 26 к приказу Министра финансов Республики Казахстан', { align: 'right', size: 8 });
  area(ws, 'F2:I2', 'от 20 декабря 2012 года № 562', { align: 'right', size: 8 });
  area(ws, 'F3:I3', 'Форма З-2', { align: 'right', size: 8 });
  area(ws, 'A4:I4', `Организация (индивидуальный предприниматель): ${LEGAL.name}   ИИН/БИН: ${LEGAL.bin}`, { bold: true, size: 10 });
  area(ws, 'A5:I5', `Адрес: ${LEGAL.address}`, { size: 9 });
  area(ws, 'A7:I7', 'НАКЛАДНАЯ НА ОТПУСК ЗАПАСОВ НА СТОРОНУ', { bold: true, size: 13, align: 'center' });
  area(ws, 'A8:I8', `Номер документа: ${order.number} | Дата составления: ${dateOnly(order.createdAt)}`, { bold: true, size: 10, align: 'center' });
  ws.getRow(7).height = 20;

  const h = { border: true, align: 'center', size: 8 };
  area(ws, 'A10:B10', 'Организация (ИП) — отправитель', h);
  area(ws, 'C10:E10', 'Организация (ИП) — получатель', h);
  area(ws, 'F10:G10', 'Ответственный за поставку (Ф.И.О.)', h);
  put(ws, 'H10', 'Транспортная организация', h);
  put(ws, 'I10', 'Товарно-транспортная накладная (номер, дата)', h);
  ws.getRow(10).height = 44;
  const receiver = [order.shop, order.address, order.phone].filter(Boolean).join(', ');
  const v = { border: true, align: 'center', size: 9 };
  area(ws, 'A11:B11', LEGAL.name, v);
  area(ws, 'C11:E11', receiver, v);
  area(ws, 'F11:G11', [order.repName, order.repPhone].filter(Boolean).join(', '), v);
  put(ws, 'H11', '', v);
  put(ws, 'I11', '', v);
  ws.getRow(11).height = 36;

  const th = { border: true, align: 'center', size: 8, fill: GRAY };
  area(ws, 'A13:A14', 'Номер по порядку', th);
  area(ws, 'B13:B14', 'Наименование, характеристика', th);
  area(ws, 'C13:C14', 'Номенклатурный номер', th);
  area(ws, 'D13:D14', 'Единица измерения', th);
  area(ws, 'E13:F13', 'Количество', th);
  put(ws, 'E14', 'подлежит отпуску', th);
  put(ws, 'F14', 'отпущено', th);
  area(ws, 'G13:G14', 'Цена за единицу, в тенге', th);
  area(ws, 'H13:H14', 'Сумма с НДС, в тенге', th);
  area(ws, 'I13:I14', 'Сумма НДС, в тенге', th);
  ws.getRow(13).height = 18;
  ws.getRow(14).height = 26;
  for (let i = 1; i <= 9; i++) put(ws, ws.getCell(15, i).address, i, { border: true, align: 'center', size: 8 });

  let r = 16;
  const first = r;
  order.items.forEach((it, i) => {
    const sum = it.qty * it.price;
    put(ws, `A${r}`, i + 1, { border: true, align: 'center' });
    put(ws, `B${r}`, `${it.name} (${it.art})`, { border: true });
    put(ws, `C${r}`, it.sup || '', { border: true, align: 'center' });
    put(ws, `D${r}`, it.unit || 'шт.', { border: true, align: 'center' });
    put(ws, `E${r}`, it.qty, { border: true, align: 'center' });
    put(ws, `F${r}`, it.qty, { border: true, align: 'center' });
    put(ws, `G${r}`, it.price, { border: true, align: 'right', numFmt: '#,##0' });
    put(ws, `H${r}`, { formula: `F${r}*G${r}`, result: sum }, { border: true, align: 'right', numFmt: '#,##0' });
    put(ws, `I${r}`, '', { border: true });
    r++;
  });
  const last = r - 1;
  const qtyTotal = order.items.reduce((s, x) => s + x.qty, 0);
  const total = order.items.reduce((s, x) => s + x.qty * x.price, 0);
  put(ws, `A${r}`, '', { border: true });
  put(ws, `B${r}`, 'Итого', { border: true, bold: true });
  put(ws, `C${r}`, '', { border: true });
  put(ws, `D${r}`, '', { border: true });
  put(ws, `E${r}`, { formula: `SUM(E${first}:E${last})`, result: qtyTotal }, { border: true, bold: true, align: 'center' });
  put(ws, `F${r}`, { formula: `SUM(F${first}:F${last})`, result: qtyTotal }, { border: true, bold: true, align: 'center' });
  put(ws, `G${r}`, 'х', { border: true, bold: true, align: 'right' });
  put(ws, `H${r}`, { formula: `SUM(H${first}:H${last})`, result: total }, { border: true, bold: true, align: 'right', numFmt: '#,##0' });
  put(ws, `I${r}`, '', { border: true });
  ws.getRow(r).height = 18;
  r += 2;

  area(ws, `A${r}:I${r}`, `Всего отпущено количество запасов (прописью): ${qtyInWords(qtyTotal)}.`, { size: 9 });
  r++;
  area(ws, `A${r}:I${r}`, `На сумму (прописью), в тенге: ${tengeInWords(total)}.`, { size: 9, bold: true });
  r += 2;

  const sig = r;
  area(ws, `A${sig}:D${sig}`, 'Отпуск разрешил __________ / __________ / __________________', { size: 9 });
  area(ws, `A${sig + 1}:D${sig + 1}`, 'должность / подпись / расшифровка подписи', { size: 7, italic: true });
  area(ws, `A${sig + 2}:D${sig + 2}`, 'Главный бухгалтер __________ / __________________', { size: 9 });
  area(ws, `A${sig + 4}:D${sig + 4}`, 'Отпустил __________ / __________________        М.П.', { size: 9 });
  area(ws, `F${sig}:I${sig}`, 'По доверенности № __________ от __________________', { size: 9 });
  area(ws, `F${sig + 1}:I${sig + 1}`, 'выданной ________________________________________', { size: 9 });
  area(ws, `F${sig + 3}:I${sig + 3}`, 'Запасы получил __________ / __________________', { size: 9 });
  area(ws, `F${sig + 4}:I${sig + 4}`, 'подпись / расшифровка подписи', { size: 7, italic: true });

  await save(wb, `Накладная_З-2_${order.number}.xlsx`);
}

export async function downloadDayReport(report, repLabel) {
  const wb = await newBook();
  const ws = wb.addWorksheet('Итог дня', { pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = [{ width: 5 }, { width: 34 }, { width: 16 }, { width: 11 }, { width: 8 }, { width: 9 }, { width: 11 }, { width: 13 }, { width: 8 }];
  ws.mergeCells('A1:I1');
  ws.getCell('A1').value = `${COMPANY} — итог дня ${report.date.split('-').reverse().join('.')}`;
  ws.getCell('A1').font = { bold: true, size: 15, color: { argb: VIOLET } };
  ws.mergeCells('A2:I2');
  ws.getCell('A2').value = `Режим: ${report.mode === 'assembly' ? 'на сборку (новые заказы)' : 'сводка заказов'} · Торговый: ${repLabel} · Сформировано: ${dateTime(report.generatedAt)}`;
  ws.getCell('A2').font = { size: 9, color: { argb: 'FF5B5470' } };
  ws.mergeCells('A3:I3');
  ws.getCell('A3').value = `Заказов: ${report.orders} · Товаров: ${report.products} · Единиц: ${report.qty} · Сумма: ${report.total.toLocaleString('ru-RU')} ₸`;
  ws.getCell('A3').font = { bold: true, size: 11 };
  const head = ['№', 'Наименование', 'Арт. поставщика', 'Наш арт.', 'Ед.', 'Кол-во', 'Цена, ₸', 'Сумма, ₸', '✓'];
  const hr = ws.getRow(5);
  head.forEach((h, i) => {
    const c = hr.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = box;
  });
  let r = 6;
  report.lines.forEach((l, i) => {
    const row = ws.getRow(r);
    row.values = [i + 1, l.name, l.sup || '—', l.art, l.unit, l.qty, l.price, l.sum, ''];
    row.eachCell({ includeEmpty: true }, (c, col) => {
      c.border = box;
      c.font = { size: 10 };
      c.alignment = { horizontal: col === 2 ? 'left' : col >= 7 && col <= 8 ? 'right' : 'center', vertical: 'middle' };
    });
    row.getCell(7).numFmt = '#,##0';
    row.getCell(8).numFmt = '#,##0';
    r++;
  });
  const tr = ws.getRow(r);
  ws.mergeCells(`A${r}:E${r}`);
  tr.getCell(1).value = 'ИТОГО';
  tr.getCell(1).alignment = { horizontal: 'right' };
  tr.getCell(6).value = report.qty;
  tr.getCell(8).value = report.total;
  tr.getCell(8).numFmt = '#,##0';
  for (let i = 1; i <= 9; i++) {
    const c = tr.getCell(i);
    c.font = { bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: YELLOW } };
    c.border = box;
  }
  r += 2;
  ws.mergeCells(`A${r}:I${r}`);
  ws.getCell(`A${r}`).value = `Заказы: ${report.numbers.join(', ')}`;
  ws.getCell(`A${r}`).font = { size: 9, color: { argb: 'FF5B5470' } };
  ws.getCell(`A${r}`).alignment = { wrapText: true };
  await save(wb, `Итог_дня_${report.date}.xlsx`);
}
