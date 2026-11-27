import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useCatalog } from '../../hooks/useCatalog.js';
import { useCategories } from '../../store/categories.js';
import { ErrorBox, ProductCard, Spinner, Switch } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

const PAGE = 40;

function norm(s) {
  return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[\s\-–—_.]/g, '');
}

export default function Catalog() {
  const { t, catName } = useLang();
  const { isStaff } = useAuth();
  const { items, loading, error, reload } = useCatalog();
  const { visible: categories } = useCategories();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [showPrice, setShowPrice] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const sentinel = useRef(null);

  const cat = params.get('cat') || '';
  const sort = params.get('sort') || '';
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const stockOnly = params.get('stock') === '1';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const id = setTimeout(() => setParam('q', q.trim()), 250);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => setLimit(PAGE), [cat, sort, min, max, stockOnly, params.get('q')]);

  const counts = useMemo(() => {
    const c = {};
    items.forEach((p) => (c[p.cat] = (c[p.cat] || 0) + 1));
    return c;
  }, [items]);

  const list = useMemo(() => {
    const needle = norm(params.get('q'));
    const lo = Number(min) || 0;
    const hi = Number(max) || Infinity;
    let r = items.filter((p) => {
      if (cat && p.cat !== cat) return false;
      if (stockOnly && !p.inStock) return false;
      if (p.price < lo || p.price > hi) return false;
      if (needle) {
        const hay = norm(p.name) + '|' + norm(p.art) + '|' + norm(p.sup);
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    if (sort === 'asc') r = [...r].sort((a, b) => a.price - b.price);
    if (sort === 'desc') r = [...r].sort((a, b) => b.price - a.price);
    return r;
  }, [items, cat, sort, min, max, stockOnly, params]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setLimit((l) => l + PAGE);
    }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [list.length]);

  const sortNext = { '': 'asc', asc: 'desc', desc: '' };
  const sortLabel = sort === 'asc' ? t('sortAsc') : sort === 'desc' ? t('sortDesc') : t('sortDefault');

  return (
    <main className="page">
      <div className="col">
        <label className="search">
          <Icon name="search" color="#5B5470" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />
        </label>

        <div className="row">
          <button className="btn small grow" onClick={() => setParam('sort', sortNext[sort])}>
            <Icon name="sort" size={16} /> {sortLabel}
          </button>
          <button className="btn small grow" onClick={() => setShowPrice((v) => !v)} aria-expanded={showPrice}>
            <Icon name="filter" size={16} /> {t('price')}
            {(min || max) && ` ${min || 0}–${max || '∞'}`}
          </button>
        </div>

        {showPrice && (
          <div className="card tight row">
            <input className="input" type="number" inputMode="numeric" placeholder={t('priceFrom')} value={min} onChange={(e) => setParam('min', e.target.value)} aria-label={t('priceFrom')} />
            <span className="muted">—</span>
            <input className="input" type="number" inputMode="numeric" placeholder={t('priceTo')} value={max} onChange={(e) => setParam('max', e.target.value)} aria-label={t('priceTo')} />
            <button
              className="btn small ghost"
              onClick={() => {
                const next = new URLSearchParams(params);
                next.delete('min');
                next.delete('max');
                setParams(next, { replace: true });
              }}
            >
              {t('reset')}
            </button>
          </div>
        )}

        <div className="chips" role="tablist">
          <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setParam('cat', '')} role="tab" aria-selected={!cat}>
            {t('all')} <span className="n">{items.length}</span>
          </button>
          {categories.filter((c) => counts[c.code] || cat === c.code).map((c) => (
            <button
              key={c.code}
              className={'chip' + (cat === c.code ? ' on' : '')}
              style={cat === c.code ? undefined : { background: c.color }}
              onClick={() => setParam('cat', cat === c.code ? '' : c.code)}
              role="tab"
              aria-selected={cat === c.code}
            >
              {catName(c.code)} <span className="n">{counts[c.code] || 0}</span>
            </button>
          ))}
        </div>

        <div className="row between">
          <span className="small bold muted">{t('found', { n: list.length })}</span>
          <Switch on={stockOnly} onChange={(v) => setParam('stock', v ? '1' : '')} label={t('onlyInStock')} />
        </div>

        <ErrorBox error={error} onRetry={() => reload(true)} />
        {loading && !items.length ? (
          <Spinner />
        ) : list.length ? (
          <div className="grid">
            {list.slice(0, limit).map((p) => (
              <ProductCard key={p.art} p={p} staff={isStaff} />
            ))}
          </div>
        ) : (
          !error && <div className="card center muted">{t('nothingFound')}</div>
        )}
        {limit < list.length && (
          <button ref={sentinel} className="btn block" onClick={() => setLimit((l) => l + PAGE)}>
            {t('showMore')}
          </button>
        )}

        <div className="center" style={{ marginTop: 24 }}>
          {!isStaff && (
            <Link to="/staff/login" className="small muted">
              {t('staffLogin')}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
