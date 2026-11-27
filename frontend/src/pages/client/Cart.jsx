import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useCart } from '../../store/cart.jsx';
import { useAuth } from '../../store/auth.jsx';
import { api, staffApi } from '../../api.js';
import { loadCatalog, invalidateCatalog } from '../../hooks/useCatalog.js';
import { useCategories } from '../../store/categories.js';
import { copyText, money, newId, num } from '../../utils/format.js';
import { orderLink } from '../../utils/messageText.js';
import { downloadInvoice } from '../../utils/invoice.js';
import { Photo, QtyStepper, useToast } from '../../components/ui.jsx';
import { TopBar } from '../../components/Header.jsx';
import Icon from '../../components/Icon.jsx';

const FORM_KEY = 'kb_cart_form';

function loadForm() {
  try {
    return JSON.parse(localStorage.getItem(FORM_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

export default function Cart() {
  const { t, unit } = useLang();
  const { items, setQty, clear, summary, syncWithCatalog } = useCart();
  const { isStaff, user } = useAuth();
  const { color } = useCategories();
  const [form, setForm] = useState(() => ({ address: '', phone: '', shop: '', comment: '', repName: '', repPhone: '', ...loadForm() }));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ busy: false, error: '' });
  const [done, setDone] = useState(null);
  const [toast, showToast] = useToast();
  const requestId = useRef(null);

  useEffect(() => {
    if (isStaff && user) setForm((f) => ({ ...f, repName: f.repName || user.name, repPhone: f.repPhone || user.phone }));
  }, [isStaff, user]);

  useEffect(() => {
    const { address, phone, shop } = form;
    try {
      localStorage.setItem(FORM_KEY, JSON.stringify(isStaff ? { repName: form.repName, repPhone: form.repPhone } : { address, phone, shop }));
    } catch (e) {}
  }, [form, isStaff]);

  useEffect(() => {
    loadCatalog(false).then(syncWithCatalog).catch(() => {});
  }, [syncWithCatalog]);

  useEffect(() => {
    requestId.current = null;
  }, [items]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  const submit = async () => {
    const er = {};
    if (!form.address.trim()) er.address = t('errAddress');
    if (form.phone.replace(/\D/g, '').length < 10) er.phone = t('errPhone');
    setErrors(er);
    if (Object.keys(er).length) return;
    if (!requestId.current) requestId.current = newId();
    setStatus({ busy: true, error: '' });
    const payload = {
      requestId: requestId.current,
      items: items.map((x) => ({ art: x.art, qty: x.qty, price: x.price })),
      address: form.address,
      phone: form.phone,
      shop: form.shop,
      comment: form.comment
    };
    try {
      let res;
      if (isStaff) res = await staffApi('createStaffOrder', { ...payload, repName: form.repName, repPhone: form.repPhone });
      else res = await api('createOrder', payload);
      const snapshot = {
        ...res,
        shop: form.shop,
        phone: form.phone,
        address: form.address,
        repName: isStaff ? form.repName : '',
        repPhone: isStaff ? form.repPhone : '',
        items: items.map((x) => ({ ...x, sum: x.qty * x.price }))
      };
      setDone(snapshot);
      clear();
      setForm((f) => ({ ...f, comment: '', ...(isStaff ? { address: '', phone: '', shop: '' } : {}) }));
      requestId.current = null;
      setStatus({ busy: false, error: '' });
    } catch (e) {
      if (e.code === 'CART_CHANGED') {
        invalidateCatalog();
        const fresh = await loadCatalog(true).catch(() => null);
        if (fresh) syncWithCatalog(fresh);
        requestId.current = null;
        setStatus({ busy: false, error: t('errCartChanged') });
      } else if (e.code === 'TOO_MANY_REQUESTS') {
        setStatus({ busy: false, error: t('errTooMany') });
      } else if (e.code === 'NETWORK') {
        setStatus({ busy: false, error: t('errNetwork') });
      } else if (e.code === 'PHONE_REQUIRED') {
        setErrors({ phone: t('errPhone') });
        setStatus({ busy: false, error: '' });
      } else if (e.code === 'ADDRESS_REQUIRED') {
        setErrors({ address: t('errAddress') });
        setStatus({ busy: false, error: '' });
      } else {
        setStatus({ busy: false, error: t('errGeneric') + (e.code ? ` (${e.code})` : '') });
      }
    }
  };

  if (done) {
    const link = orderLink(done.token);
    return (
      <main className="page narrow">
        {toast}
        <div className="card col center" style={{ padding: 24, borderRadius: 28 }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: '#e3f5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <Icon name="check" size={34} color="#1e7a45" stroke={2.6} />
          </div>
          <h1>{t('orderSent')}</h1>
          <div className="display" style={{ fontSize: 20, fontWeight: 700 }}>
            {t('orderNumber', { n: done.number })} · {money(done.total)}
          </div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <span className="status new">{t('status_new')}</span>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            {t('orderSentText')}
          </p>
          <button
            className="btn primary block"
            onClick={async () => {
              if (await copyText(link)) showToast(t('copied'));
            }}
          >
            <Icon name="link" /> {t('copyOrderLink')}
          </button>
          <Link to={`/order/${done.token}`} className="btn lav block">
            {t('openOrder')}
          </Link>
          <button className="btn block" onClick={() => downloadInvoice(done)}>
            <Icon name="excel" color="#1e7a45" /> {t('downloadInvoice')}
          </button>
          {isStaff && (
            <Link to={`/staff/orders/${encodeURIComponent(done.number)}`} className="btn block">
              <Icon name="list" /> Карточка заказа
            </Link>
          )}
          <Link to="/" className="btn ghost block">
            {t('continueShopping')}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page narrow">
      {toast}
      <TopBar title={t('order')} />
      {!items.length ? (
        <div className="card col center">
          <span className="muted">{t('cartEmpty')}</span>
          <Link to="/" className="btn primary">
            {t('toCatalog')}
          </Link>
        </div>
      ) : (
        <div className="col">
          <div className="col" style={{ gap: 10 }}>
            {items.map((x) => (
              <div key={x.art} className="card tight line">
                <Link to={`/product/${x.art}`} className="thumb" style={{ background: color(x.cat) }}>
                  <Photo photo={x.photo} cat={x.cat} alt={x.name} width={200} />
                </Link>
                <div className="grow col" style={{ gap: 4 }}>
                  <div className="row between" style={{ alignItems: 'baseline' }}>
                    <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                      {x.art}
                    </span>
                    <span className="display bold">{money(x.qty * x.price)}</span>
                  </div>
                  <span className="small bold">{x.name}</span>
                  <span className="tiny muted">
                    {t('supArt')}: {x.sup || '—'} · {money(x.price)} / {unit(x.unit)}
                  </span>
                  <div className="row between">
                    <div style={{ width: 140 }}>
                      <QtyStepper value={x.qty} onChange={(n) => setQty(x, n)} />
                    </div>
                    <button className="btn small ghost" style={{ color: 'var(--red)' }} onClick={() => setQty(x, 0)}>
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="total-box">
            <span className="small bold" style={{ color: '#3E3560' }}>
              {t('totalLine', { p: summary.positions, q: num(summary.qty) })}
            </span>
            <span className="sum">{money(summary.total)}</span>
          </div>

          <div className="card col">
            <span className="section-label">{t('delivery')}</span>
            <label className="field">
              <span>
                {t('address')} <span className="hint">· {t('required')}</span>
              </span>
              <input className={'input' + (errors.address ? ' error' : '')} value={form.address} onChange={set('address')} placeholder={t('addressPh')} autoComplete="street-address" />
              {errors.address && <span className="err-text">{errors.address}</span>}
            </label>
            <label className="field">
              <span>
                {t('phone')} <span className="hint">· {t('required')}</span>
              </span>
              <input className={'input' + (errors.phone ? ' error' : '')} type="tel" value={form.phone} onChange={set('phone')} placeholder={t('phonePh')} autoComplete="tel" />
              {errors.phone && <span className="err-text">{errors.phone}</span>}
            </label>
            <label className="field">
              {t('shop')}
              <input className="input" value={form.shop} onChange={set('shop')} placeholder={t('shopPh')} autoComplete="organization" />
            </label>
            <label className="field">
              {t('comment')}
              <textarea className="textarea" value={form.comment} onChange={set('comment')} placeholder={t('commentPh')} />
            </label>
          </div>

          {isStaff && (
            <div className="card col">
              <span className="section-label">{t('repBlock')}</span>
              <label className="field">
                {t('repName')}
                <input className="input" value={form.repName} onChange={set('repName')} />
              </label>
              <label className="field">
                {t('repPhone')}
                <input className="input" type="tel" value={form.repPhone} onChange={set('repPhone')} />
              </label>
            </div>
          )}

          {status.error && <div className="notice err">{status.error}</div>}

          <button className="btn primary big block" onClick={submit} disabled={status.busy}>
            {status.busy ? t('sending') : isStaff ? t('sendStaffOrder') : t('sendOrder')}
          </button>
          <button
            className="btn danger block"
            onClick={() => {
              if (window.confirm(t('clearConfirm'))) clear();
            }}
          >
            {t('clearCart')}
          </button>
        </div>
      )}
    </main>
  );
}
