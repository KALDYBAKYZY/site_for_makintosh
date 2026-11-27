import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useCart } from '../../store/cart.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useCatalog } from '../../hooks/useCatalog.js';
import { useCategories } from '../../store/categories.js';
import { money } from '../../utils/format.js';
import { ErrorBox, Photo, QtyStepper, Spinner } from '../../components/ui.jsx';
import { TopBar } from '../../components/Header.jsx';
import Icon from '../../components/Icon.jsx';

export default function Product() {
  const { art } = useParams();
  const { t, catName, unit } = useLang();
  const { isStaff } = useAuth();
  const { items, loading, error, reload } = useCatalog();
  const { qtyOf, setQty, summary } = useCart();
  const { color } = useCategories();
  const p = items.find((x) => x.art === art);

  const similar = useMemo(() => {
    if (!p) return [];
    return items.filter((x) => x.cat === p.cat && x.art !== p.art && x.inStock).slice(0, 4);
  }, [items, p]);

  const cartLink = (
    <Link to="/cart" className="icon-btn" aria-label={t('order')}>
      <Icon name="cart" />
      {summary.positions > 0 && <span className="badge-count">{summary.positions}</span>}
    </Link>
  );

  if (loading && !p) return <Spinner />;
  if (!p)
    return (
      <main className="page narrow">
        <TopBar title={t('product')} right={cartLink} />
        <ErrorBox error={error} onRetry={() => reload(true)} />
        {!error && (
          <div className="card center col">
            <b>{t('notFound')}</b>
            <Link to="/" className="btn primary">
              {t('toCatalog')}
            </Link>
          </div>
        )}
      </main>
    );

  const qty = qtyOf(p.art);
  const bg = color(p.cat);
  const canBuy = p.inStock || isStaff;

  return (
    <main className="page narrow">
      <TopBar title={t('product')} right={cartLink} />
      <div style={{ background: bg, borderRadius: 28, padding: 12, aspectRatio: '1 / 1', maxHeight: 460, margin: '0 auto', width: '100%' }}>
        <Photo photo={p.photo} cat={p.cat} alt={p.name} width={1000} className="ph-in" />
      </div>
      <div className="card col" style={{ marginTop: 14, borderRadius: 28, padding: 20 }}>
        <div className="row wrap" style={{ gap: 8 }}>
          <span className="art" style={{ fontSize: 12 }}>
            {p.art}
          </span>
          <span className="small bold" style={{ background: bg, padding: '4px 10px', borderRadius: 8 }}>
            {catName(p.cat)}
          </span>
          <span className={p.inStock ? 'stock-in' : 'stock-out'}>{p.inStock ? '● ' + t('inStock') : '○ ' + t('outOfStock')}</span>
        </div>
        <h2 style={{ fontSize: 22 }}>{p.name}</h2>
        <div className="row wrap small muted" style={{ gap: 16 }}>
          <span>
            {t('supArtLong')}: <b style={{ color: 'var(--ink)' }}>{p.sup || '—'}</b>
          </span>
          <span>
            {t('ourArt')}: <b style={{ color: 'var(--ink)' }}>{p.art}</b>
          </span>
        </div>
        <div className="display" style={{ fontSize: 30, fontWeight: 800 }}>
          {money(p.price)} <span className="unit-small">/ {unit(p.unit)}</span>
        </div>
        {canBuy ? (
          <>
            <div className="row between">
              <b className="small">{t('quantity')}</b>
              <div style={{ width: 170 }}>
                <QtyStepper big value={qty} onChange={(n) => setQty(p, n)} />
              </div>
            </div>
            {qty > 0 ? (
              <>
                <div className="row between small muted">
                  <span>
                    {qty} {unit(p.unit)} × {money(p.price)}
                  </span>
                  <b style={{ color: 'var(--ink)' }}>{money(qty * p.price)}</b>
                </div>
                <Link to="/cart" className="btn primary big block">
                  <Icon name="cart" /> {t('inOrderGoCart')}
                </Link>
              </>
            ) : (
              <button className="btn primary big block" onClick={() => setQty(p, 1)}>
                <Icon name="cart" /> {t('addToOrder')}
              </button>
            )}
          </>
        ) : (
          <button className="btn big block" disabled style={{ background: '#ECEAF1' }}>
            {t('soldOut')}
          </button>
        )}
      </div>

      {similar.length > 0 && (
        <section className="col" style={{ marginTop: 22 }}>
          <h3>{t('similar')}</h3>
          <div className="grid">
            {similar.map((s) => (
              <Link key={s.art} to={`/product/${s.art}`} className="pcard" style={{ textDecoration: 'none' }}>
                <span className="ph" style={{ background: color(s.cat) }}>
                  <Photo photo={s.photo} cat={s.cat} alt={s.name} width={300} />
                </span>
                <span className="body">
                  <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                    {s.art}
                  </span>
                  <span className="nm">{s.name}</span>
                  <span className="price">{money(s.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
