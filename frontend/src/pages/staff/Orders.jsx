import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { staffApi } from '../../api.js';
import { STATUSES } from '../../config.js';
import { dateTime, money, todayKey } from '../../utils/format.js';
import { ErrorBox, Spinner, StatusBadge } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

export default function Orders() {
  const { t } = useLang();
  const { user, signOut } = useAuth();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(params.get('q') || '');

  const date = params.has('date') ? params.get('date') : todayKey();
  const status = params.get('status') || '';
  const rep = params.get('rep') || '';

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    if (!v && k !== 'date') next.delete(k);
    setParams(next, { replace: true });
  };

  const load = useCallback(() => {
    setError(null);
    staffApi('listOrders', { date, status, rep, q: params.get('q') || '' })
      .then(setData)
      .catch(setError);
  }, [date, status, rep, params]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setTimeout(() => {
      if ((params.get('q') || '') !== q.trim()) setParam('q', q.trim());
    }, 400);
    return () => clearTimeout(id);
  }, [q]);

  const orders = data?.orders || [];
  const sum = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);

  return (
    <main className="page">
      <div className="col">
        <div className="row between">
          <h1>{t('navOrders')}</h1>
          <div className="row" style={{ gap: 8 }}>
            <button className="icon-btn" onClick={load} aria-label="Обновить">
              <Icon name="refresh" />
            </button>
            <button className="icon-btn" onClick={signOut} aria-label={t('logout')} title={user?.email}>
              <Icon name="logout" />
            </button>
          </div>
        </div>

        <div className="row wrap">
          <input className="input" style={{ maxWidth: 180 }} type="date" value={date} onChange={(e) => setParam('date', e.target.value)} aria-label="Дата" />
          <button className="btn small" onClick={() => setParam('date', '')}>
            Все даты
          </button>
          <button className="btn small" onClick={() => setParam('date', todayKey())}>
            Сегодня
          </button>
          <select className="select" style={{ maxWidth: 200 }} value={rep} onChange={(e) => setParam('rep', e.target.value)} aria-label="Торговый">
            <option value="">Все торговые</option>
            <option value="__none">Без торгового</option>
            {(data?.reps || []).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <label className="search">
          <Icon name="search" color="#5B5470" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Номер, магазин, адрес или телефон" />
        </label>

        <div className="chips">
          <button className={'chip' + (!status ? ' on' : '')} onClick={() => setParam('status', '')}>
            Все
          </button>
          {STATUSES.map((s) => (
            <button key={s} className={'chip' + (status === s ? ' on' : '')} onClick={() => setParam('status', s)}>
              {t('status_' + s)}
            </button>
          ))}
        </div>

        <ErrorBox error={error} onRetry={load} />
        {!data && !error ? (
          <Spinner />
        ) : (
          <>
            {orders.length === 0 && <div className="card center muted">Заказов нет</div>}
            {orders.map((o) => (
              <Link key={o.number} to={`/staff/orders/${encodeURIComponent(o.number)}`} className="card col" style={{ textDecoration: 'none', gap: 8 }}>
                <div className="row between">
                  <span className="mono small" style={{ color: 'var(--violet-text)' }}>
                    № {o.number}
                  </span>
                  <span className="tiny muted bold">{dateTime(o.createdAt)}</span>
                </div>
                <div className="row between" style={{ alignItems: 'flex-start' }}>
                  <div className="col grow" style={{ gap: 2 }}>
                    <b>{o.shop || o.address}</b>
                    <span className="small muted">
                      {o.shop ? o.address + ' · ' : ''}
                      {o.phone}
                    </span>
                  </div>
                  <span className="display bold" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>
                    {money(o.total)}
                  </span>
                </div>
                <div className="row between">
                  <span className="row tiny muted bold" style={{ gap: 6 }}>
                    <Icon name="user" size={14} />
                    {o.repName || 'Без торгового'} · {o.positions} поз. · {o.source === 'client' ? 'Магазин сам' : 'Сотрудник'}
                  </span>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
            {orders.length > 0 && (
              <div className="total-box">
                <span className="small bold" style={{ color: '#3E3560' }}>
                  {data.total} заказ(ов), без отменённых
                </span>
                <span className="sum" style={{ fontSize: 20 }}>
                  {money(sum)}
                </span>
              </div>
            )}
            <Link to={`/staff/day?date=${date || todayKey()}`} className="btn primary block">
              <Icon name="day" /> Итог дня: чек-лист товаров
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
