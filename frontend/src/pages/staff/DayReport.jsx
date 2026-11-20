import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { staffApi } from '../../api.js';
import { COMPANY } from '../../config.js';
import { dateTime, money, num, todayKey } from '../../utils/format.js';
import { downloadDayReport } from '../../utils/invoice.js';
import { ErrorBox, Photo, Spinner } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

export default function DayReport() {
  const { t, unit } = useLang();
  const [params, setParams] = useSearchParams();
  const [report, setReport] = useState(null);
  const [reps, setReps] = useState([]);
  const [error, setError] = useState(null);

  const date = params.get('date') || todayKey();
  const mode = params.get('mode') === 'assembly' ? 'assembly' : 'summary';
  const rep = params.get('rep') || '';

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const load = useCallback(() => {
    setError(null);
    setReport(null);
    staffApi('dayReport', { date, mode, rep }).then(setReport).catch(setError);
  }, [date, mode, rep]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    staffApi('listOrders', { date: '' })
      .then((d) => setReps(d.reps || []))
      .catch(() => {});
  }, []);

  const repLabel = rep === '__none' ? 'без торгового' : rep || 'все';

  return (
    <main className="page narrow">
      <div className="col">
        <div className="print-only">
          <h2>
            {COMPANY} — итог дня {date.split('-').reverse().join('.')}
          </h2>
          <div className="small">
            {mode === 'assembly' ? 'На сборку (новые заказы)' : 'Сводка заказов'} · Торговый: {repLabel}
            {report ? ` · Сформировано: ${dateTime(report.generatedAt)}` : ''}
          </div>
        </div>
        <h1 className="no-print">{t('navDay')}</h1>
        <div className="row wrap no-print">
          <input className="input" style={{ maxWidth: 180 }} type="date" value={date} onChange={(e) => setParam('date', e.target.value)} aria-label="Дата" />
          <select className="select" style={{ maxWidth: 200 }} value={rep} onChange={(e) => setParam('rep', e.target.value)} aria-label="Торговый">
            <option value="">Все торговые</option>
            <option value="__none">Без торгового</option>
            {reps.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="chips no-print">
          <button className={'chip' + (mode === 'summary' ? ' on' : '')} onClick={() => setParam('mode', '')}>
            Сводка заказов
          </button>
          <button className={'chip' + (mode === 'assembly' ? ' on' : '')} onClick={() => setParam('mode', 'assembly')}>
            На сборку (новые)
          </button>
        </div>
        <span className="tiny muted no-print">
          {mode === 'summary' ? 'Все заказы за день, кроме отменённых.' : 'Только заказы со статусом «Новый»: их ещё нужно собрать.'}
        </span>

        <ErrorBox error={error} onRetry={load} />
        {!report && !error && <Spinner />}
        {report && (
          <>
            <div className="stats">
              <div className="stat">
                <b>{report.orders}</b>
                <span>заказов</span>
              </div>
              <div className="stat">
                <b>{report.products}</b>
                <span>товаров</span>
              </div>
              <div className="stat">
                <b>{num(report.qty)}</b>
                <span>единиц</span>
              </div>
              <div className="stat">
                <b style={{ fontSize: 16 }}>{money(report.total)}</b>
                <span>сумма</span>
              </div>
            </div>

            <div className="card">
              <div className="row between" style={{ paddingBottom: 8 }}>
                <span className="section-label">Чек-лист товаров</span>
                <span className="tiny bold" style={{ color: 'var(--violet)' }}>
                  одинаковые сложены
                </span>
              </div>
              {report.lines.length === 0 && <div className="muted small center">Нет заказов за этот день</div>}
              {report.lines.map((l, i) => (
                <div key={l.art + l.price} className="list-row">
                  <span className="tiny bold muted" style={{ width: 20 }}>
                    {i + 1}
                  </span>
                  <span className="thumb sm" style={{ background: 'var(--lav)' }}>
                    <Photo photo={l.photo} alt={l.name} width={120} />
                  </span>
                  <span className="grow col" style={{ gap: 2 }}>
                    <span className="small bold">{l.name}</span>
                    <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                      {l.art} · пост. {l.sup || '—'}
                    </span>
                    <span className="tiny muted">
                      <b style={{ color: 'var(--ink)', fontSize: 14 }}>
                        {l.qty} {unit(l.unit)}
                      </b>{' '}
                      × {money(l.price)}
                    </span>
                  </span>
                  <b className="display">{money(l.sum)}</b>
                  <span className="print-only" style={{ width: 18, height: 18, border: '1.5px solid #333', borderRadius: 4 }} />
                </div>
              ))}
            </div>

            <div className="total-box">
              <span className="small bold" style={{ color: '#3E3560' }}>
                Общая сумма
                <br />
                всех заказов за день
              </span>
              <span className="sum">{money(report.total)}</span>
            </div>
            {report.numbers.length > 0 && <span className="tiny muted">Заказы: {report.numbers.join(', ')}</span>}

            <div className="row no-print">
              <button className="btn primary grow" onClick={() => window.print()}>
                <Icon name="print" /> Напечатать
              </button>
              <button className="btn grow" onClick={() => downloadDayReport(report, repLabel)}>
                <Icon name="download" /> Скачать Excel
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
