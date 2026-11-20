import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { staffApi } from '../../api.js';
import { loadCatalog } from '../../hooks/useCatalog.js';
import { STATUSES } from '../../config.js';
import { copyText, dateTime, money, phoneDigits } from '../../utils/format.js';
import { orderLink, orderMessage, whatsappUrl } from '../../utils/messageText.js';
import { downloadInvoice } from '../../utils/invoice.js';
import { ErrorBox, Photo, QtyStepper, Spinner, StatusBadge, useToast } from '../../components/ui.jsx';
import { TopBar } from '../../components/Header.jsx';
import Icon from '../../components/Icon.jsx';

export default function OrderCard() {
  const { number } = useParams();
  const { t, unit } = useLang();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState('');
  const [rep, setRep] = useState({ repName: '', repPhone: '' });
  const [edit, setEdit] = useState(null);
  const [contacts, setContacts] = useState(null);
  const [toast, showToast] = useToast();

  const apply = (o) => {
    setOrder(o);
    setRep({ repName: o.repName || user?.name || '', repPhone: o.repPhone || user?.phone || '' });
  };

  const load = useCallback(() => {
    setError(null);
    staffApi('getOrder', { number }).then(apply).catch(setError);
  }, [number]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (key, fn) => {
    setBusy(key);
    setError(null);
    try {
      const o = await fn();
      if (o && o.number) apply(o);
      return o;
    } catch (e) {
      setError(e);
    } finally {
      setBusy('');
    }
    return null;
  };

  if (!order && error) return <main className="page narrow"><ErrorBox error={error} onRetry={load} /></main>;
  if (!order) return <Spinner />;

  const changeStatus = (s) => {
    let reason = '';
    if (s === 'cancelled') {
      reason = window.prompt('Причина отмены (необязательно)') ?? null;
      if (reason === null) return;
    }
    run('status', () => staffApi('setStatus', { number: order.number, status: s, reason }));
  };

  const shopPhone = phoneDigits(order.phone);

  return (
    <main className="page narrow">
      {toast}
      <TopBar title={`№ ${order.number}`} back="/staff/orders" />
      <div className="col">
        <ErrorBox error={error} />
        <div className="card col">
          <div className="row between">
            <StatusBadge status={order.status} />
            <span className="tiny muted bold">{dateTime(order.createdAt)}</span>
          </div>
          <span className="small muted">
            {order.source === 'client' ? 'Магазин оформил сам' : 'Оформил сотрудник'}
            {order.updatedBy ? ` · изменил: ${order.updatedBy}` : ''}
          </span>
          <div className="row wrap" style={{ gap: 6 }}>
            {STATUSES.filter((s) => s !== order.status).map((s) => (
              <button key={s} className={'btn small' + (s === 'cancelled' ? ' ghost' : ' lav')} disabled={!!busy} onClick={() => changeStatus(s)}>
                → {t('status_' + s)}
              </button>
            ))}
          </div>
          {order.stockDone && <span className="tiny muted">Списано со склада. При отмене товар вернётся на склад.</span>}
        </div>

        <div className="card col">
          <div className="row between">
            <span className="section-label">Магазин</span>
            {!contacts && (
              <button className="btn small ghost" onClick={() => setContacts({ address: order.address, phone: order.phone, shop: order.shop, comment: order.comment })}>
                <Icon name="edit" size={16} /> Изменить
              </button>
            )}
          </div>
          {contacts ? (
            <>
              {['shop', 'address', 'phone', 'comment'].map((k) => (
                <label key={k} className="field">
                  {t(k === 'address' ? 'address' : k)}
                  <input className="input" value={contacts[k]} onChange={(e) => setContacts({ ...contacts, [k]: e.target.value })} />
                </label>
              ))}
              <div className="row">
                <button
                  className="btn primary small grow"
                  disabled={!!busy}
                  onClick={async () => {
                    const o = await run('contacts', () => staffApi('updateOrder', { number: order.number, contacts }));
                    if (o) setContacts(null);
                  }}
                >
                  Сохранить
                </button>
                <button className="btn small grow" onClick={() => setContacts(null)}>
                  Отмена
                </button>
              </div>
            </>
          ) : (
            <>
              <b>{order.shop || '—'}</b>
              <span className="small">{order.address}</span>
              <a className="small bold" href={`tel:+${shopPhone}`}>
                {order.phone}
              </a>
              {order.comment && <span className="small muted">Комментарий: {order.comment}</span>}
            </>
          )}
        </div>

        <div className="card col">
          <span className="section-label">Торговый представитель</span>
          <label className="field">
            Имя
            <input className="input" value={rep.repName} onChange={(e) => setRep({ ...rep, repName: e.target.value })} />
          </label>
          <label className="field">
            Телефон
            <input className="input" type="tel" value={rep.repPhone} onChange={(e) => setRep({ ...rep, repPhone: e.target.value })} />
          </label>
          <button
            className="btn primary small"
            disabled={!!busy || !rep.repName.trim()}
            onClick={() =>
              run('assign', () => staffApi('assignOrder', { number: order.number, ...rep, onlyIfEmpty: !order.repName })).catch(() => {})
            }
          >
            {order.repName ? 'Сохранить торгового' : 'Взять в работу'}
          </button>
          {error?.code === 'ALREADY_ASSIGNED' && <span className="err-text">Заказ уже взял: {error.details?.repName}. Обновите страницу.</span>}
        </div>

        {edit ? (
          <ItemsEditor
            order={order}
            onCancel={() => setEdit(null)}
            onSave={async (items) => {
              const o = await run('items', () => staffApi('updateOrder', { number: order.number, items }));
              if (o) setEdit(null);
            }}
            busy={busy === 'items'}
          />
        ) : (
          <div className="card col">
            <div className="row between">
              <span className="section-label">Состав · {order.positions} поз.</span>
              {!order.stockDone && (
                <button className="btn small ghost" onClick={() => setEdit(true)}>
                  <Icon name="edit" size={16} /> Изменить
                </button>
              )}
            </div>
            {order.items.map((x) => (
              <div key={x.art + x.price} className="list-row">
                <span className="thumb sm" style={{ background: 'var(--lav)' }}>
                  <Photo photo={x.photo} alt={x.name} width={120} />
                </span>
                <span className="grow col" style={{ gap: 2 }}>
                  <span className="small bold">{x.name}</span>
                  <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                    {x.art} · пост. {x.sup || '—'}
                  </span>
                  <span className="tiny muted">
                    {x.qty} {unit(x.unit)} × {money(x.price)}
                  </span>
                </span>
                <b className="display">{money(x.sum)}</b>
              </div>
            ))}
          </div>
        )}

        <div className="total-box">
          <span className="small bold" style={{ color: '#3E3560' }}>
            {order.positions} поз. · {order.qty} шт.
          </span>
          <span className="sum">{money(order.total)}</span>
        </div>

        <div className="card col">
          <span className="section-label">Отправить магазину</span>
          <span className="tiny muted">1. Скачайте накладную. 2. Скопируйте текст или откройте чат. 3. В WhatsApp прикрепите файл и отправьте.</span>
          <button className="btn block" onClick={() => downloadInvoice(order).catch((e) => setError(e))}>
            <Icon name="excel" color="#1e7a45" /> Скачать накладную Excel
          </button>
          <button
            className="btn lav block"
            onClick={async () => {
              if (await copyText(orderMessage(order))) showToast('Текст скопирован');
            }}
          >
            <Icon name="copy" /> Скопировать текст
          </button>
          {shopPhone.length >= 11 && (
            <a className="btn wa block" href={whatsappUrl(shopPhone, orderMessage(order))} target="_blank" rel="noreferrer">
              <Icon name="wa" /> Открыть чат с магазином
            </a>
          )}
          <button
            className="btn block"
            onClick={async () => {
              if (await copyText(orderLink(order.token))) showToast('Ссылка скопирована');
            }}
          >
            <Icon name="link" /> Ссылка на статус для магазина
          </button>
          {!order.mailSent && (
            <button className="btn small ghost" disabled={!!busy} onClick={() => run('mail', () => staffApi('resendMail', { number: order.number })).then((r) => r && showToast(r.sent ? 'Письмо отправлено' : 'Не удалось отправить'))}>
              Отправить письмо о заказе ещё раз
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function ItemsEditor({ order, onCancel, onSave, busy }) {
  const [lines, setLines] = useState(order.items.map((x) => ({ ...x })));
  const [catalog, setCatalog] = useState([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    loadCatalog(false).then(setCatalog).catch(() => {});
  }, []);

  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return catalog.filter((p) => (p.art + ' ' + p.name + ' ' + p.sup).toLowerCase().includes(s) && !lines.some((l) => l.art === p.art)).slice(0, 6);
  }, [q, catalog, lines]);

  const setQty = (art, n) => setLines((ls) => (n <= 0 ? ls.filter((l) => l.art !== art) : ls.map((l) => (l.art === art ? { ...l, qty: n, sum: n * l.price } : l))));

  return (
    <div className="card col">
      <span className="section-label">Изменить состав</span>
      {lines.map((l) => (
        <div key={l.art} className="list-row">
          <span className="grow col" style={{ gap: 2 }}>
            <span className="small bold">{l.name}</span>
            <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
              {l.art} · {money(l.price)}
            </span>
          </span>
          <div style={{ width: 130 }}>
            <QtyStepper value={l.qty} onChange={(n) => setQty(l.art, n)} />
          </div>
        </div>
      ))}
      <label className="search" style={{ background: 'var(--soft)' }}>
        <Icon name="plus" color="#5B5470" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Добавить товар: артикул или название" />
      </label>
      {found.map((p) => (
        <button
          key={p.art}
          className="btn small"
          style={{ justifyContent: 'space-between', background: 'var(--bg)' }}
          onClick={() => {
            setLines((ls) => [...ls, { art: p.art, name: p.name, sup: p.sup, unit: p.unit, price: p.price, qty: 1, sum: p.price, photo: p.photo }]);
            setQ('');
          }}
        >
          <span>
            {p.art} · {p.name}
          </span>
          <span>{money(p.price)}</span>
        </button>
      ))}
      <span className="tiny muted">Цены уже добавленных товаров остаются как в заказе.</span>
      <div className="row">
        <button className="btn primary small grow" disabled={busy || !lines.length} onClick={() => onSave(lines.map((l) => ({ art: l.art, qty: l.qty })))}>
          {busy ? 'Сохраняем…' : 'Сохранить состав'}
        </button>
        <button className="btn small grow" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </div>
  );
}
