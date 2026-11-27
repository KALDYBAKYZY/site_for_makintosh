import { useMemo, useState } from 'react';
import { staffApi } from '../api.js';
import { upsertCategory, useCategories } from '../store/categories.js';

const ERRORS = {
  BAD_CODE: 'Нужно ровно 2 латинские буквы, например PZ',
  CODE_TAKEN: 'Эти буквы уже заняты другой категорией',
  NAME_REQUIRED: 'Введите название',
  COLOR_TAKEN: 'Этот цвет уже у другой категории',
  BAD_COLOR: 'Неверный цвет'
};

export function errorText(e) {
  return ERRORS[e?.code] || 'Не получилось: ' + (e?.code || e?.message || 'ошибка');
}

export function ColorPicker({ value, onChange, exceptCode }) {
  const { all, palette } = useCategories();
  const used = useMemo(() => new Set(all.filter((c) => c.code !== exceptCode).map((c) => c.color.toUpperCase())), [all, exceptCode]);
  return (
    <div className="row wrap" style={{ gap: 6 }} role="radiogroup" aria-label="Цвет категории">
      {palette.map((c) => {
        const taken = used.has(c.toUpperCase());
        const on = value && value.toUpperCase() === c.toUpperCase();
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={taken ? `${c}, занят` : c}
            disabled={taken}
            onClick={() => onChange(c)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: c,
              border: on ? '3px solid var(--violet)' : '1px solid var(--line)',
              opacity: taken ? 0.25 : 1,
              cursor: taken ? 'not-allowed' : 'pointer'
            }}
          />
        );
      })}
    </div>
  );
}

export function useFreeColor() {
  const { all, palette } = useCategories();
  return useMemo(() => {
    const used = new Set(all.map((c) => c.color.toUpperCase()));
    return palette.find((c) => !used.has(c.toUpperCase())) || palette[all.length % palette.length];
  }, [all, palette]);
}

export default function NewCategoryForm({ onCreated, onCancel }) {
  const free = useFreeColor();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nameKz, setNameKz] = useState('');
  const [color, setColor] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { byCode } = useCategories();
  const taken = code.length === 2 && !!byCode[code];
  const shownColor = color || free;

  const submit = async () => {
    setError('');
    if (!/^[A-Z]{2}$/.test(code)) return setError(ERRORS.BAD_CODE);
    if (taken) return setError(ERRORS.CODE_TAKEN);
    if (!name.trim()) return setError(ERRORS.NAME_REQUIRED);
    setBusy(true);
    try {
      const cat = await staffApi('saveCategory', { isNew: true, code, name, nameKz, color: shownColor });
      upsertCategory(cat);
      onCreated?.(cat);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="col" style={{ background: 'var(--soft)', borderRadius: 16, padding: 14, gap: 10 }}>
      <b className="small">Новая категория</b>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="field" style={{ width: 110 }}>
          2 буквы
          <input
            className={'input mono' + (taken ? ' error' : '')}
            value={code}
            maxLength={2}
            placeholder="PZ"
            autoCapitalize="characters"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))}
          />
        </label>
        <label className="field grow">
          Название (RU)
          <input className="input" value={name} maxLength={60} placeholder="Например: Пазлы" onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
      {taken && <span className="err-text">Буквы {code} уже заняты: «{byCode[code].name}»</span>}
      <label className="field">
        <span>
          Название (KZ) <span className="hint">· необязательно</span>
        </span>
        <input className="input" value={nameKz} maxLength={60} placeholder="Мысалы: Пазлдар" onChange={(e) => setNameKz(e.target.value)} />
      </label>
      <div className="field">
        <span>
          Цвет <span className="hint">· выбран свободный, можно поменять</span>
        </span>
        <ColorPicker value={shownColor} onChange={setColor} />
      </div>
      {code.length === 2 && name && (
        <div className="row small" style={{ gap: 8 }}>
          <span className="muted">Так будет в каталоге:</span>
          <span className="chip" style={{ background: shownColor, minHeight: 34 }}>
            {name}
          </span>
          <span className="mono tiny muted">артикулы {code}-001…</span>
        </div>
      )}
      {error && <span className="err-text">{error}</span>}
      <div className="row">
        <button type="button" className="btn primary small grow" disabled={busy} onClick={submit}>
          {busy ? 'Создаём…' : 'Создать категорию'}
        </button>
        {onCancel && (
          <button type="button" className="btn small grow" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
    </div>
  );
}
