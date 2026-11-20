import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { CONTACTS } from '../config.js';
import Icon from './Icon.jsx';

export function ContactsButton() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="icon-btn" aria-label={t('writeWhatsApp')} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="wa" color="#1e7a45" />
      </button>
      {open && (
        <div className="menu-pop" role="menu">
          <div className="small muted bold" style={{ padding: '4px 10px 8px' }}>
            {t('whoToWrite')}
          </div>
          {CONTACTS.map((c) => (
            <a key={c.wa} href={`https://wa.me/${c.wa}`} target="_blank" rel="noreferrer" role="menuitem">
              <Icon name="wa" color="#1e7a45" />
              <span className="col" style={{ gap: 0 }}>
                <b>{c.name}</b>
                <span className="small muted">{c.phone}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label="Язык / Тіл">
      <button className={lang === 'ru' ? 'on' : ''} aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>
        RU
      </button>
      <button className={lang === 'kz' ? 'on' : ''} aria-pressed={lang === 'kz'} onClick={() => setLang('kz')}>
        KZ
      </button>
    </div>
  );
}

export default function Header() {
  const { t } = useLang();
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand">
          <span className="name">
            ИП <b>Кумисбек</b>
          </span>
          <span className="sub">{t('brandSub')}</span>
        </Link>
        <div className="row" style={{ gap: 8 }}>
          <ContactsButton />
          <LangSwitch />
        </div>
      </div>
    </header>
  );
}

export function TopBar({ title, back = '/', right }) {
  const { t } = useLang();
  return (
    <div className="row" style={{ marginBottom: 12 }}>
      <Link to={back} className="icon-btn" aria-label={t('back')}>
        <Icon name="back" />
      </Link>
      <h1 className="grow" style={{ fontSize: 22 }}>
        {title}
      </h1>
      {right}
    </div>
  );
}
