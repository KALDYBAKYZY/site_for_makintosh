import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { useCart } from '../store/cart.jsx';
import { useAuth } from '../store/auth.jsx';
import { useCategories } from '../store/categories.js';
import { money, num } from '../utils/format.js';
import { photoUrl } from '../utils/photo.js';
import Icon from './Icon.jsx';

export function Photo({ photo, cat, alt, width = 600, className = 'ph-in' }) {
  const [failed, setFailed] = useState(false);
  const { color } = useCategories();
  const bg = color(cat);
  return (
    <span className={className} style={failed ? { background: bg } : undefined}>
      {!failed && photo ? (
        <img src={photoUrl(photo, width)} alt={alt || ''} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <Icon name="box" size={36} color="#7462C4" stroke={1.6} />
      )}
    </span>
  );
}

export function QtyStepper({ value, onChange, big }) {
  const { t } = useLang();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = Math.floor(Number(draft));
    if (Number.isFinite(n) && n >= 0) onChange(n);
    else setDraft(String(value));
  };
  return (
    <div className={'stepper' + (big ? ' big' : '')}>
      <button type="button" aria-label={t('less')} onClick={() => onChange(Math.max(0, value - 1))}>
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        aria-label={t('quantity')}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button type="button" className="plus" aria-label={t('more')} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

export function ProductCard({ p, staff }) {
  const { t, unit } = useLang();
  const { qtyOf, setQty } = useCart();
  const qty = qtyOf(p.art);
  const { color } = useCategories();
  const bg = color(p.cat);
  const out = !p.inStock && !staff;
  return (
    <article className={'pcard' + (p.inStock ? '' : ' out')}>
      <Link to={`/product/${p.art}`} className="ph" style={{ background: bg }} aria-label={p.name}>
        <Photo photo={p.photo} cat={p.cat} alt={p.name} width={400} />
        <span className="art">{p.art}</span>
      </Link>
      <div className="body">
        <Link to={`/product/${p.art}`} className="nm">
          {p.name}
        </Link>
        <span className="tiny muted">
          {t('supArt')}: {p.sup || '—'}
        </span>
        <span className={p.inStock ? 'stock-in' : 'stock-out'}>{p.inStock ? '● ' + t('inStock') : '○ ' + t('outOfStock')}</span>
        <span className="price">
          {money(p.price)} <small>/ {unit(p.unit)}</small>
        </span>
        {out ? (
          <button className="btn small" disabled style={{ background: '#ECEAF1' }}>
            {t('soldOut')}
          </button>
        ) : qty > 0 ? (
          <QtyStepper value={qty} onChange={(n) => setQty(p, n)} />
        ) : (
          <button className="btn primary small" onClick={() => setQty(p, 1)}>
            {t('addToOrder')}
          </button>
        )}
      </div>
    </article>
  );
}

export function CartBar() {
  const { t } = useLang();
  const { summary } = useCart();
  const { pathname } = useLocation();
  if (!summary.positions || pathname.startsWith('/cart')) return null;
  return (
    <div className="cartbar">
      <div className="col" style={{ gap: 0 }}>
        <span className="small bold">
          {t('positions', { n: summary.positions })} · {t('pcs', { n: num(summary.qty) })}
        </span>
        <span className="sum">{money(summary.total)}</span>
      </div>
      <Link to="/cart" className="btn primary">
        {t('checkout')} <Icon name="arrow" size={18} />
      </Link>
    </div>
  );
}

export function StaffNav() {
  const { t } = useLang();
  const { isStaff } = useAuth();
  if (!isStaff) return null;
  const items = [
    ['/', 'grid', t('navCatalog'), true],
    ['/staff/orders', 'list', t('navOrders')],
    ['/staff/day', 'day', t('navDay')],
    ['/staff/products', 'tag', t('navProducts')],
    ['/staff/stock', 'box', t('navStock')]
  ];
  return (
    <nav className="staffnav" aria-label="Меню сотрудника">
      {items.map(([to, icon, label, end]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon name={icon} size={22} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function RequireStaff({ children }) {
  const { isStaff } = useAuth();
  const loc = useLocation();
  if (!isStaff) return <Navigate to={`/staff/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

export function StatusBadge({ status, children, ...rest }) {
  const { t } = useLang();
  return (
    <span className={'status ' + status} {...rest}>
      {t('status_' + status)}
      {children}
    </span>
  );
}

export function Spinner() {
  return <div className="spinner" role="status" aria-label="Загрузка" />;
}

export function ErrorBox({ error, onRetry }) {
  const { t } = useLang();
  if (!error) return null;
  const text =
    error.code === 'NETWORK' ? t('errNetwork') : error.code === 'NO_API_URL' ? 'Не указан адрес сервера (VITE_API_URL в файле .env).' : (error.message || t('errGeneric'));
  return (
    <div className="notice err row between">
      <span>{text}</span>
      {onRetry && (
        <button className="btn small" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const timer = useRef(null);
  const show = useCallback((m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 2200);
  }, []);
  const node = msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null;
  return [node, show];
}

export function Switch({ on, onChange, label }) {
  return (
    <button type="button" className={'switch' + (on ? ' on' : '')} role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      {label}
      <span className="track" />
    </button>
  );
}
