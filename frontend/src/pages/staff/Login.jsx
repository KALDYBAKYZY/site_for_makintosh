import { useEffect, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { GOOGLE_CLIENT_ID } from '../../config.js';
import { Spinner } from '../../components/ui.jsx';

export default function Login() {
  const { t } = useLang();
  const { isStaff, signIn, user, signOut } = useAuth();
  const [params] = useSearchParams();
  const next = params.get('next') || '/staff/orders';
  const btn = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(!!window.google?.accounts?.id);

  useEffect(() => {
    if (ready) return undefined;
    const id = setInterval(() => {
      if (window.google?.accounts?.id) {
        setReady(true);
        clearInterval(id);
      }
    }, 200);
    return () => clearInterval(id);
  }, [ready]);

  useEffect(() => {
    if (!ready || isStaff || !btn.current) return;
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      auto_select: true,
      cancel_on_tap_outside: false,
      callback: async (resp) => {
        setBusy(true);
        setError('');
        try {
          await signIn(resp.credential);
        } catch (e) {
          setError(e.code === 'NOT_STAFF' ? t('notStaff') : `${t('errGeneric')} (${e.code || e.message})`);
        } finally {
          setBusy(false);
        }
      }
    });
    window.google.accounts.id.renderButton(btn.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ru', width: 280 });
  }, [ready, isStaff, signIn, t]);

  if (isStaff && user) return <Navigate to={next} replace />;

  return (
    <main className="page narrow">
      <div className="card col center" style={{ padding: 28, borderRadius: 28 }}>
        <h1>{t('staffLogin')}</h1>
        <p className="small muted" style={{ margin: 0 }}>
          {t('staffLoginText')}
        </p>
        {!GOOGLE_CLIENT_ID && <div className="notice err">Не указан VITE_GOOGLE_CLIENT_ID в файле .env</div>}
        <div style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }}>{ready ? <div ref={btn} /> : <Spinner />}</div>
        {busy && <span className="small muted">{t('loading')}</span>}
        {error && (
          <div className="notice err col">
            <span>{error}</span>
            <button className="btn small" onClick={signOut}>
              {t('logout')}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
