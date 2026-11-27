import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { staffApi } from '../../api.js';
import { useStaffCatalog } from '../../hooks/useCatalog.js';
import { useCategories } from '../../store/categories.js';
import { money } from '../../utils/format.js';
import { ErrorBox, Photo, Spinner, Switch } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

export default function Products() {
  const { catName, unit } = useLang();
  const { all: categories, color } = useCategories();
  const { items, loading, error, reload, replace } = useStaffCatalog();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((p) => {
      if (cat && p.cat !== cat) return false;
      if (!showHidden && p.hidden) return false;
      if (s && !(p.art + ' ' + p.name + ' ' + p.sup).toLowerCase().includes(s)) return false;
      return true;
    });
  }, [items, q, cat, showHidden]);

  const toggle = async (p) => {
    setBusy(p.art);
    setErr(null);
    try {
      replace(await staffApi('setHidden', { art: p.art, hidden: !p.hidden }));
    } catch (e) {
      setErr(e);
    } finally {
      setBusy('');
    }
  };

  return (
    <main className="page narrow">
      <div className="col">
        <div className="row between">
          <h1>Товары</h1>
          <div className="row" style={{ gap: 8 }}>
            <Link to="/staff/categories" className="btn small">
              <Icon name="grid" size={18} /> Категории
            </Link>
            <Link to="/staff/products/new" className="btn primary small">
              <Icon name="plus" size={18} /> Добавить
            </Link>
          </div>
        </div>
        <label className="search">
          <Icon name="search" color="#5B5470" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Артикул, название или арт. поставщика" />
        </label>
        <div className="chips">
          <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>
            Все
          </button>
          {categories.map((c) => (
            <button key={c.code} className={'chip' + (cat === c.code ? ' on' : '')} style={cat === c.code ? undefined : { background: c.color, opacity: c.hidden ? 0.55 : 1 }} onClick={() => setCat(c.code)}>
              {c.code} · {catName(c.code)}
            </button>
          ))}
        </div>
        <div className="row between">
          <span className="small muted bold">Показано: {list.length}</span>
          <Switch on={showHidden} onChange={setShowHidden} label="Показывать скрытые" />
        </div>
        <ErrorBox error={error || err} onRetry={reload} />
        {loading ? (
          <Spinner />
        ) : (
          <div className="card">
            {list.slice(0, 300).map((p) => (
              <div key={p.art} className="list-row" style={p.hidden ? { opacity: 0.55 } : undefined}>
                <span className="thumb sm" style={{ background: color(p.cat) }}>
                  <Photo photo={p.photo} cat={p.cat} alt={p.name} width={120} />
                </span>
                <Link to={`/staff/products/${p.art}`} className="grow col" style={{ gap: 2, textDecoration: 'none' }}>
                  <span className="small bold">{p.name}</span>
                  <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                    {p.art} · пост. {p.sup || '—'}
                  </span>
                  <span className="tiny muted">
                    {money(p.price)} / {unit(p.unit)} · остаток: {p.stock === null ? '—' : p.stock}
                    {p.hidden ? ' · скрыт' : ''}
                  </span>
                </Link>
                <button className="icon-btn" style={{ background: 'var(--bg)' }} disabled={busy === p.art} onClick={() => toggle(p)} aria-label={p.hidden ? 'Показать' : 'Скрыть'} title={p.hidden ? 'Показать в каталоге' : 'Скрыть из каталога'}>
                  <Icon name={p.hidden ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
            ))}
            {list.length > 300 && <div className="tiny muted center">Показаны первые 300. Уточните поиск.</div>}
          </div>
        )}
      </div>
    </main>
  );
}
