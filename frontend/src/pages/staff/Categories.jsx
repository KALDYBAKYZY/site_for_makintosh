import { useEffect, useMemo, useState } from 'react';
import { staffApi } from '../../api.js';
import { loadCategories, replaceCategories, upsertCategory, useCategories } from '../../store/categories.js';
import { useStaffCatalog } from '../../hooks/useCatalog.js';
import NewCategoryForm, { ColorPicker, errorText } from '../../components/CategoryForm.jsx';
import { TopBar } from '../../components/Header.jsx';
import { useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

export default function Categories() {
  const { all } = useCategories();
  const { items } = useStaffCatalog();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  useEffect(() => {
    loadCategories({ staff: true });
  }, []);

  const counts = useMemo(() => {
    const c = {};
    items.forEach((p) => {
      if (!p.hidden) c[p.cat] = (c[p.cat] || 0) + 1;
    });
    return c;
  }, [items]);

  const act = async (key, fn, msg) => {
    setBusy(key);
    setError('');
    try {
      await fn();
      if (msg) showToast(msg);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const move = (code, dir) =>
    act(code + dir, async () => {
      const d = await staffApi('moveCategory', { code, dir });
      replaceCategories(d.items, d.palette);
    });

  const toggle = (c) =>
    act(c.code + 'h', async () => upsertCategory(await staffApi('setCategoryHidden', { code: c.code, hidden: !c.hidden })), c.hidden ? 'Категория показана' : 'Категория скрыта');

  return (
    <main className="page narrow">
      {toast}
      <TopBar title="Категории" back="/staff/products" />
      <div className="col">
        <span className="small muted">
          Порядок здесь = порядок кнопок в каталоге. Пустые и скрытые категории клиенты не видят. Удалить категорию нельзя, только скрыть.
        </span>
        {adding ? (
          <NewCategoryForm
            onCreated={(c) => {
              setAdding(false);
              showToast(`Категория ${c.code} создана`);
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <button className="btn primary block" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> Новая категория
          </button>
        )}
        {error && <div className="notice err">{error}</div>}
        <div className="card">
          {all.map((c, i) => (
            <div key={c.code}>
              <div className="list-row" style={c.hidden ? { opacity: 0.55 } : undefined}>
                <span style={{ width: 36, height: 36, borderRadius: 10, background: c.color, flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="mono tiny">
                  {c.code}
                </span>
                <span className="grow col" style={{ gap: 2 }}>
                  <span className="small bold">{c.name}</span>
                  <span className="tiny muted">
                    {c.nameKz || 'нет названия на казахском'} · {counts[c.code] || 0} тов.
                    {c.hidden ? ' · скрыта' : !counts[c.code] ? ' · пустая, в каталоге не видна' : ''}
                  </span>
                </span>
                <button className="icon-btn" style={{ background: 'var(--bg)', width: 36, height: 36 }} disabled={i === 0 || !!busy} onClick={() => move(c.code, -1)} aria-label="Выше">
                  ↑
                </button>
                <button className="icon-btn" style={{ background: 'var(--bg)', width: 36, height: 36 }} disabled={i === all.length - 1 || !!busy} onClick={() => move(c.code, 1)} aria-label="Ниже">
                  ↓
                </button>
                <button className="icon-btn" style={{ background: 'var(--bg)', width: 36, height: 36 }} onClick={() => setEditing(editing === c.code ? null : c.code)} aria-label="Изменить" aria-expanded={editing === c.code}>
                  <Icon name="edit" size={16} />
                </button>
                <button className="icon-btn" style={{ background: 'var(--bg)', width: 36, height: 36 }} disabled={!!busy} onClick={() => toggle(c)} aria-label={c.hidden ? 'Показать' : 'Скрыть'}>
                  <Icon name={c.hidden ? 'eyeOff' : 'eye'} size={16} />
                </button>
              </div>
              {editing === c.code && (
                <EditCategory
                  c={c}
                  onDone={(msg) => {
                    setEditing(null);
                    showToast(msg);
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function EditCategory({ c, onDone }) {
  const [name, setName] = useState(c.name);
  const [nameKz, setNameKz] = useState(c.nameKz);
  const [color, setColor] = useState(c.color);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!name.trim()) return setError('Введите название');
    setBusy(true);
    setError('');
    try {
      upsertCategory(await staffApi('saveCategory', { code: c.code, name, nameKz, color }));
      onDone('Сохранено');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="col" style={{ background: 'var(--soft)', borderRadius: 16, padding: 12, margin: '0 0 10px', gap: 10 }}>
      <label className="field">
        Название (RU)
        <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        Название (KZ)
        <input className="input" value={nameKz} maxLength={60} onChange={(e) => setNameKz(e.target.value)} />
      </label>
      <div className="field">
        Цвет
        <ColorPicker value={color} onChange={setColor} exceptCode={c.code} />
      </div>
      <span className="tiny muted">Буквы {c.code} поменять нельзя: от них зависят артикулы товаров.</span>
      {error && <span className="err-text">{error}</span>}
      <button className="btn primary small" disabled={busy} onClick={save}>
        {busy ? 'Сохраняем…' : 'Сохранить'}
      </button>
    </div>
  );
}
