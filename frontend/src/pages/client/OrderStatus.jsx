import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { api } from '../../api.js';
import { CONTACTS } from '../../config.js';
import { dateTime, money, num } from '../../utils/format.js';
import { ErrorBox, Photo, Spinner } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

const FLOW = ['new', 'assembled', 'delivered'];

export default function OrderStatus() {
  const { token } = useParams();
  const { t, unit } = useLang();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    api('getOrderByToken', { token })
      .then(setOrder)
      .catch(setError);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  if (error && error.code === 'NOT_FOUND')
    return (
      <main className="page narrow">
        <div className="card col center">
          <b>{t('notFound')}</b>
          <Link to="/" className="btn primary">
            {t('toCatalog')}
          </Link>
        </div>
      </main>
    );
  if (error)
    return (
      <main className="page narrow">
        <ErrorBox error={error} onRetry={load} />
      </main>
    );
  if (!order) return <Spinner />;

  const step = FLOW.indexOf(order.status);

  return (
    <main className="page narrow">
      <div className="col">
        <div className="card col" style={{ borderRadius: 28, padding: 20 }}>
          <span className="section-label">{t('order')}</span>
          <h1>№ {order.number}</h1>
          <span className="small muted">
            {t('orderDate')}: {dateTime(order.createdAt)}
          </span>
          <div className="row">
            <span className={'status ' + order.status}>{t('status_' + order.status)}</span>
          </div>
          <span className="small bold">{t('statusHint_' + order.status)}</span>
          {order.status !== 'cancelled' && (
            <div className="row" style={{ gap: 6 }} aria-hidden="true">
              {FLOW.map((s, i) => (
                <span key={s} style={{ flex: 1, height: 6, borderRadius: 3, background: i <= step ? 'var(--violet)' : 'var(--lav)' }} />
              ))}
            </div>
          )}
        </div>

        <div className="card col">
          <span className="section-label">{t('items')}</span>
          {order.items.map((x) => (
            <div key={x.art + x.price} className="list-row">
              <span className="thumb sm" style={{ background: 'var(--lav)' }}>
                <Photo photo={x.photo} alt={x.name} width={120} />
              </span>
              <span className="grow col" style={{ gap: 2 }}>
                <span className="small bold">{x.name}</span>
                <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                  {x.art}
                </span>
                <span className="tiny muted">
                  {x.qty} {unit(x.unit)} × {money(x.price)}
                </span>
              </span>
              <b className="display">{money(x.sum)}</b>
            </div>
          ))}
        </div>

        <div className="total-box">
          <span className="small bold" style={{ color: '#3E3560' }}>
            {t('totalLine', { p: order.positions, q: num(order.qty) })}
          </span>
          <span className="sum">{money(order.total)}</span>
        </div>

        <div className="card col">
          <span className="small">
            {t('address')}: <b>{order.address}</b>
          </span>
          {order.shop && (
            <span className="small">
              {t('shop')}: <b>{order.shop}</b>
            </span>
          )}
          {order.repName && (
            <span className="small">
              {t('repBlock')}: <b>{order.repName}</b> {order.repPhone}
            </span>
          )}
        </div>

        <div className="card col">
          <span className="small muted">{t('questions')}</span>
          {CONTACTS.map((c) => (
            <a key={c.wa} className="btn wa block" href={`https://wa.me/${c.wa}?text=${encodeURIComponent('Заказ № ' + order.number)}`} target="_blank" rel="noreferrer">
              <Icon name="wa" /> {c.name} · {c.phone}
            </a>
          ))}
        </div>

        <Link to="/" className="btn ghost block">
          {t('toCatalog')}
        </Link>
      </div>
    </main>
  );
}
