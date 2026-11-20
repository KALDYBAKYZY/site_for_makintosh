import { COMPANY, CONTACTS } from '../config.js';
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

function label(ws, row, text, value) {
  ws.mergeCells(`A${row}:B${row}`);
  ws.mergeCells(`C${row}:H${row}`);
  ws.getCell(`A${row}`).value = text;
  ws.getCell(`A${row}`).font = { bold: true, size: 10, color: { argb: 'FF5B5470' } };
  ws.getCell(`C${row}`).value = value;
  ws.getCell(`C${row}`).font = { size: 11 };
}

export async function downloadInvoice(order) {
  const wb = await newBook();
  const ws = wb.addWorksheet('Накладная', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } }
  });
  ws.columns = [
    { width: 5 },
    { width: 34 },
    { width: 16 },
    { width: 11 },
    { width: 8 },
    { width: 9 },
    { width: 11 },
    { width: 13 }
  ];

  ws.mergeCells('A1:H1');
  ws.getCell('A1').value = COMPANY;
  ws.getCell('A1').font = { bold: true, size: 18, color: { argb: VIOLET } };
  ws.getRow(1).height = 28;

  ws.mergeCells('A2:H2');
  ws.getCell('A2').value = `НАКЛАДНАЯ № ${order.number} от ${dateOnly(order.createdAt)}`;
  ws.getCell('A2').font = { bold: true, size: 13 };
  ws.getCell('A2').alignment = { horizontal: 'center' };
  ws.getRow(2).height = 22;

  let r = 4;
  label(ws, r++, 'Поставщик:', COMPANY);
  label(ws, r++, 'Контакты ИП:', CONTACTS.map((c) => `${c.name} ${c.phone}`).join(',  '));
  label(ws, r++, 'Покупатель:', order.shop || '—');
  label(ws, r++, 'Адрес доставки:', order.address || '—');
  label(ws, r++, 'Телефон:', order.phone || '—');
  label(ws, r++, 'Дата:', dateOnly(order.createdAt));
  r++;

  const head = ['№', 'Наименование', 'Арт. поставщика', 'Наш арт.', 'Ед.', 'Кол-во', 'Цена, ₸', 'Сумма, ₸'];
  const hr = ws.getRow(r);
  head.forEach((h, i) => {
    const c = hr.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = box;
  });
  hr.height = 30;
  r++;

  const first = r;
  order.items.forEach((it, i) => {
    const row = ws.getRow(r);
    row.values = [i + 1, it.name, it.sup || '—', it.art, it.unit || 'шт.', it.qty, it.price, null];
    row.getCell(8).value = { formula: `F${r}*G${r}`, result: it.qty * it.price };
    row.eachCell({ includeEmpty: true }, (c, col) => {
      c.border = box;
      c.font = { size: 10 };
      c.alignment = { vertical: 'middle', horizontal: col === 2 ? 'left' : 'center', wrapText: col === 2 };
      if (i % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F6FC' } };
    });
    row.getCell(7).numFmt = '#,##0';
    row.getCell(8).numFmt = '#,##0';
    row.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
    r++;
  });
  const last = r - 1;
  const qtyTotal = order.items.reduce((s, x) => s + x.qty, 0);

  const tr = ws.getRow(r);
  ws.mergeCells(`A${r}:E${r}`);
  tr.getCell(1).value = 'ИТОГО';
  tr.getCell(1).alignment = { horizontal: 'right' };
  tr.getCell(6).value = { formula: `SUM(F${first}:F${last})`, result: qtyTotal };
  tr.getCell(8).value = { formula: `SUM(H${first}:H${last})`, result: order.total };
  tr.getCell(8).numFmt = '#,##0';
  for (let i = 1; i <= 8; i++) {
    const c = tr.getCell(i);
    c.font = { bold: true, size: 11 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: YELLOW } };
    c.border = box;
    if (i === 6) c.alignment = { horizontal: 'center' };
    if (i === 8) c.alignment = { horizontal: 'right' };
  }
  r += 2;

  ws.mergeCells(`A${r}:H${r}`);
  ws.getCell(`A${r}`).value = `Всего наименований: ${order.items.length}, всего единиц: ${qtyTotal}, на сумму: ${order.total.toLocaleString('ru-RU')} ₸`;
  ws.getCell(`A${r}`).font = { size: 10 };
  r += 2;

  ws.mergeCells(`A${r}:C${r}`);
  ws.getCell(`A${r}`).value = 'Торговый представитель:';
  ws.getCell(`A${r}`).font = { bold: true, size: 10 };
  ws.mergeCells(`D${r}:H${r}`);
  ws.getCell(`D${r}`).value = order.repName ? `${order.repName}${order.repPhone ? ', ' + order.repPhone : ''}` : '';
  ws.getCell(`D${r}`).font = { size: 11 };
  r += 2;

  [['Отпустил:', 'подпись, Ф.И.О.'], ['Принял (покупатель):', 'подпись, Ф.И.О.']].forEach(([a, b]) => {
    ws.mergeCells(`A${r}:C${r}`);
    ws.getCell(`A${r}`).value = a;
    ws.getCell(`A${r}`).font = { bold: true, size: 10 };
    ws.mergeCells(`D${r}:H${r}`);
    ws.getCell(`D${r}`).border = { bottom: { style: 'thin', color: { argb: 'FF1E1B2E' } } };
    r++;
    ws.mergeCells(`D${r}:H${r}`);
    ws.getCell(`D${r}`).value = b;
    ws.getCell(`D${r}`).font = { size: 8, color: { argb: 'FF8A84A0' } };
    ws.getCell(`D${r}`).alignment = { horizontal: 'center' };
    r += 2;
  });

  ws.mergeCells(`A${r}:C${r}`);
  ws.getCell(`A${r}`).value = 'Дата получения: ____________';
  ws.getCell(`A${r}`).font = { size: 10 };
  ws.getCell(`H${r}`).value = 'М.П.';
  ws.getCell(`H${r}`).font = { bold: true, size: 10 };
  ws.getCell(`H${r}`).alignment = { horizontal: 'center' };

  await save(wb, `Накладная_${order.number}.xlsx`);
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

