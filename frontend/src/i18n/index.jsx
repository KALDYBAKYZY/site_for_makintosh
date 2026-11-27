import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ru from './ru.js';
import kz from './kz.js';
import { useCategories } from '../store/categories.js';

const DICTS = { ru, kz };
const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('kb_lang') === 'kz' ? 'kz' : 'ru';
    } catch (e) {
      return 'ru';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('kb_lang', lang);
    } catch (e) {}
    document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru';
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      let s = DICTS[lang][key] ?? ru[key] ?? key;
      if (vars) Object.keys(vars).forEach((k) => (s = s.replace('{' + k + '}', vars[k])));
      return s;
    },
    [lang]
  );

  const { byCode } = useCategories();
  const catName = useCallback(
    (code) => {
      const c = byCode[code];
      if (!c) return code;
      return lang === 'kz' && c.nameKz ? c.nameKz : c.name;
    },
    [lang, byCode]
  );

  const unit = useCallback((u) => t('unit_' + String(u || 'шт.').replace('.', '')), [t]);

  const value = useMemo(() => ({ lang, setLang, t, catName, unit }), [lang, t, catName, unit]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}
