import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { staffApi } from '../../api.js';
import { useStaffCatalog } from '../../hooks/useCatalog.js';
import { useCategories } from '../../store/categories.js';
import { dateTime } from '../../utils/format.js';
import { ErrorBox, Photo, Spinner, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

export default function Stock() {
  const { unit } = useLang();
  const { items, lowStock, loading, error, reload, replace } = useStaffCatalog();
  const { color } = useCategories();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('low');
  const [open, setOpen] = useState(null);
  const [toast, showToast] = useToast();

  const counts = useMemo(() => {
    const c = { all: 0, low: 0, zero: 0, none: 0 };
    items.forEach((p) => {
      if (p.hidden) return;
      c.all++;
      if (p.stock === null) c.none++;
      else if (p.stock <= 0) c.zero++;
      else if (p.stock < lowStock) c.low++;
    });
    return c;
  }, [items, lowStock]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items
      .filter((p) => !p.hidden)
      .filter((p) => {
        if (filter === 'low' && !(p.stock !== null && p.stock > 0 && p.stock < lowStock)) return false;
        if (filter === 'zero' && !(p.stock !== null && p.stock <= 0)) return false;
        if (filter === 'none' && p.stock !== null) return false;
        if (s && !(p.art + ' ' + p.name + ' ' + p.sup).toLowerCase().includes(s)) return false;
        return true;
      })
      .sort((a, b) => (a.stock ?? 1e9) - (b.stock ?? 1e9));
  }, [items, q, filter, lowStock]);

  const chips = [
    ['low', `Мало (< ${lowStock})`, counts.low],
    ['zero', 'Закончились', counts.zero],
    ['none', 'Без учёта', counts.none],
    ['all', 'Все', counts.all]
  ];

  return (
    <main className="page narrow">
      {toast}
      <div className="col">
        <div className="row between">
          <h1>Склад</h1>
          <button className="icon-btn" onClick={reload} aria-label="Обновить">
            <Icon name="refresh" />
          </button>
        </div>
        <span className="small muted">Списание идёт само, когда заказ становится «Собран». При отмене товар возвращается. Пустой остаток = не считаем, товар всегда «в наличии».</span>
        <label className="search">
          <Icon name="search" color="#5B5470" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Артикул или название" />
        </label>
        <div className="chips">
          {chips.map(([k, label, n]) => (
            <button key={k} className={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>
              {label} <span className="n">{n}</span>
            </button>
          ))}
        </div>
        <ErrorBox error={error} onRetry={reload} />
        {loading ? (
          <Spinner />
        ) : (
          <div className="card">
            {list.length === 0 && <div className="small muted center">Здесь пусто</div>}
            {list.slice(0, 200).map((p) => (
              <div key={p.art}>
                <div className="list-row">
                  <span className="thumb sm" style={{ background: color(p.cat) }}>
                    <Photo photo={p.photo} cat={p.cat} alt={p.name} width={120} />
                  </span>
                  <Link to={`/staff/products/${p.art}`} className="grow col" style={{ gap: 2, textDecoration: 'none' }}>
                    <span className="small bold">{p.name}</span>
                    <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                      {p.art} · пост. {p.sup || '—'}
                    </span>
                  </Link>
                  <span className={p.stock === null ? 'tiny muted' : p.stock <= 0 ? 'stock-out' : p.stock < lowStock ? 'stock-low' : 'stock-in'} style={{ whiteSpace: 'nowrap' }}>
                    {p.stock === null ? 'без учёта' : `${p.stock} ${unit(p.unit)}`}
                  </span>
                  <button className="icon-btn" style={{ background: 'var(--bg)' }} onClick={() => setOpen(open === p.art ? null : p.art)} aria-label="Приход или корректировка" aria-expanded={open === p.art}>
                    <Icon name="plus" size={18} />
                  </button>
                </div>
                {open === p.art && (
                  <StockEditor
                    p={p}
                    onDone={(np, msg) => {
                      replace(np);
                      showToast(msg);
                      setOpen(null);
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function StockEditor({ p, onDone }) {
  const [qty, setQty] = useState('');
  const [value, setValue] = useState(p.stock === null ? '' : String(p.stock));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [log, setLog] = useState(null);

  const act = async (fn, msg) => {
    setBusy(true);
    setErr('');
    try {
      onDone(await fn(), msg);
    } catch (e) {
      setErr(e.code === 'BAD_QTY' ? 'Проверьте число' : 'Ошибка: ' + (e.code || e.message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="col" style={{ background: 'var(--soft)', borderRadius: 16, padding: 12, margin: '0 0 10px' }}>
      <div className="row">
        <input className="input" type="number" inputMode="numeric" placeholder="Сколько пришло" value={qty} onChange={(e) => setQty(e.target.value)} />
        <button className="btn primary small" disabled={busy || !(Number(qty) > 0)} onClick={() => act(() => staffApi('stockIn', { art: p.art, qty: Number(qty), note }), `Приход +${qty}`)}>
          + Приход
        </button>
      </div>
      <div className="row">
        <input className="input" type="number" inputMode="numeric" placeholder="Точный остаток" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn small" disabled={busy} onClick={() => act(() => staffApi('stockSet', { art: p.art, value: value === '' ? '' : Number(value), note }), 'Остаток исправлен')}>
          Исправить
        </button>
      </div>
      <input className="input" placeholder="Заметка (необязательно)" value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <span className="err-text">{err}</span>}
      <button className="btn small ghost" onClick={() => staffApi('stockLog', { art: p.art }).then(setLog).catch(() => setLog([]))}>
        История движения
      </button>
      {log && (
        <div className="col" style={{ gap: 4 }}>
          {log.length === 0 && <span className="tiny muted">Записей нет</span>}
          {log.slice(0, 15).map((l, i) => (
            <span key={i} className="tiny">
              {dateTime(l.date)} · <b style={{ color: l.change >= 0 ? 'var(--green)' : 'var(--red)' }}>{l.change > 0 ? '+' + l.change : l.change}</b> · {l.type}
              {l.number ? ` № ${l.number}` : ''} · {l.user}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
