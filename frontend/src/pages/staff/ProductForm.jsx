import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';
import { staffApi } from '../../api.js';
import { invalidateCatalog } from '../../hooks/useCatalog.js';
import { UNITS } from '../../config.js';
import { loadCategories, useCategories } from '../../store/categories.js';
import NewCategoryForm from '../../components/CategoryForm.jsx';
import { photoUrl, uploadPhoto } from '../../utils/photo.js';
import { Spinner, Switch } from '../../components/ui.jsx';
import { TopBar } from '../../components/Header.jsx';
import Icon from '../../components/Icon.jsx';

const ERR = {
  NAME_REQUIRED: 'Введите наименование',
  BAD_CATEGORY: 'Выберите категорию',
  CATEGORY_HIDDEN: 'Эта категория скрыта. Покажите её на странице «Категории» или выберите другую.',
  BAD_PRICE: 'Цена должна быть больше нуля',
  CLOUDINARY_NOT_SET: 'Не настроен Cloudinary на сервере (ключи в Script properties). Товар сохранён без нового фото.'
};

export default function ProductForm() {
  const { art } = useParams();
  const isNew = !art;
  const navigate = useNavigate();
  const { catName, unit } = useLang();
  const { all: categories } = useCategories();
  const [newCat, setNewCat] = useState(false);
  const [origCat, setOrigCat] = useState('');
  const [form, setForm] = useState({ name: '', sup: '', cat: '', price: '', unit: 'шт.', stock: '', hidden: false, photo: '' });
  const [loaded, setLoaded] = useState(isNew);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  useEffect(() => {
    loadCategories({ staff: true });
  }, []);

  useEffect(() => {
    if (isNew) return;
    staffApi('staffCatalog')
      .then((d) => {
        const p = d.items.find((x) => x.art === art);
        if (!p) throw Object.assign(new Error('Товар не найден'), { code: 'NOT_FOUND' });
        setOrigCat(p.cat);
        setForm({ name: p.name, sup: p.sup, cat: p.cat, price: String(p.price), unit: p.unit, stock: p.stock === null ? '' : String(p.stock), hidden: p.hidden, photo: p.photo });
        setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, [art, isNew]);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setError('');
    setSaved('');
    if (!form.name.trim()) return setError(ERR.NAME_REQUIRED);
    if (!form.cat) return setError(ERR.BAD_CATEGORY);
    if (!(Number(form.price) > 0)) return setError(ERR.BAD_PRICE);
    setBusy(true);
    try {
      let p = await staffApi('saveProduct', {
        art: isNew ? undefined : art,
        name: form.name,
        sup: form.sup,
        cat: form.cat,
        price: Number(form.price),
        unit: form.unit,
        hidden: form.hidden,
        stock: isNew ? form.stock : undefined
      });
      if (file) {
        try {
          const sign = await staffApi('cloudinarySign', { art: p.art });
          const photo = await uploadPhoto(file, sign);
          p = await staffApi('saveProduct', { art: p.art, name: p.name, sup: p.sup, cat: p.cat, price: p.price, unit: p.unit, photo });
        } catch (e) {
          setError(ERR[e.code] || 'Товар сохранён, но фото не загрузилось: ' + (e.code || e.message));
        }
      }
      invalidateCatalog();
      setSaved(`Сохранено: ${p.art}`);
      setFile(null);
      if (isNew) navigate(`/staff/products/${p.art}`, { replace: true });
      else setForm((f) => ({ ...f, photo: p.photo }));
    } catch (e) {
      setError(ERR[e.code] || 'Не получилось сохранить: ' + (e.code || e.message));
    } finally {
      setBusy(false);
    }
  };

  if (!loaded && !error) return <Spinner />;

  const shown = preview || (form.photo ? photoUrl(form.photo, 600) : '');

  return (
    <main className="page narrow">
      <TopBar title={isNew ? 'Добавить товар' : `Товар ${art}`} back="/staff/products" />
      <div className="col">
        <button
          type="button"
          className="card col center"
          style={{ border: '2px dashed var(--lav-2)', minHeight: 190, justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }}
          onClick={() => fileRef.current?.click()}
        >
          {shown ? (
            <img src={shown} alt="" style={{ maxHeight: 220, objectFit: 'contain', borderRadius: 12 }} />
          ) : (
            <>
              <span style={{ width: 56, height: 56, borderRadius: 18, background: 'var(--lav)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="camera" size={28} color="#7462C4" />
              </span>
              <b>Выбрать фото</b>
            </>
          )}
          <span className="tiny muted">{isNew ? 'Фото сохранится под нашим артикулом' : `Фото сохранится как ${art}`}</span>
        </button>
        <div className="row">
          <button type="button" className="btn grow" onClick={() => cameraRef.current?.click()}>
            <Icon name="camera" size={18} /> Сфотографировать
          </button>
          <button type="button" className="btn grow" onClick={() => fileRef.current?.click()}>
            <Icon name="download" size={18} /> Из галереи / файлов
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            e.target.value = '';
          }}
        />

        <div className="card col">
          <label className="field">
            Наименование
            <input className="input" value={form.name} onChange={set('name')} placeholder="Например: Машинка-перевёртыш светящаяся" maxLength={120} />
          </label>
          <label className="field">
            Артикул поставщика
            <input className="input" value={form.sup} onChange={set('sup')} placeholder="Например: 666-106" />
          </label>
          <div className="field">
            Категория
            <div className="row wrap" style={{ gap: 6 }}>
              {categories
                .filter((c) => !c.hidden || c.code === form.cat)
                .map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    className="chip"
                    aria-pressed={form.cat === c.code}
                    style={{ background: c.color, border: form.cat === c.code ? '2px solid var(--violet)' : '2px solid transparent' }}
                    onClick={() => setForm((f) => ({ ...f, cat: c.code }))}
                  >
                    <span className="mono tiny" style={{ color: 'var(--violet-text)' }}>
                      {c.code}
                    </span>
                    {catName(c.code)}
                  </button>
                ))}
              {!newCat && (
                <button type="button" className="chip" style={{ border: '2px dashed var(--lav-2)', background: '#fff' }} onClick={() => setNewCat(true)}>
                  <Icon name="plus" size={16} /> Новая категория
                </button>
              )}
            </div>
            {newCat && (
              <NewCategoryForm
                onCreated={(c) => {
                  setForm((f) => ({ ...f, cat: c.code }));
                  setNewCat(false);
                }}
                onCancel={() => setNewCat(false)}
              />
            )}
            {!isNew && form.cat !== origCat && origCat && (
              <span className="hint">Товар перейдёт в «{catName(form.cat)}», артикул останется {art}.</span>
            )}
          </div>
          <div className="row" style={{ background: 'var(--lav)', borderRadius: 14, padding: '12px 14px', justifyContent: 'space-between' }}>
            <span className="small bold">Наш артикул</span>
            <span className="mono">{isNew ? (form.cat ? `${form.cat}-…  создастся сам` : 'выберите категорию') : art}</span>
          </div>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <label className="field grow">
              Цена, ₸
              <input className="input" type="number" inputMode="numeric" value={form.price} onChange={set('price')} />
            </label>
            <label className="field grow">
              Ед.
              <select className="select" value={form.unit} onChange={set('unit')}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {unit(u)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {isNew ? (
            <label className="field">
              Остаток, шт. <span className="hint">необязательно</span>
              <input className="input" type="number" inputMode="numeric" value={form.stock} onChange={set('stock')} placeholder="Пусто — не считать остаток" />
            </label>
          ) : (
            <span className="tiny muted">Остаток: {form.stock === '' ? 'не считается' : form.stock}. Менять остаток — на странице «Склад».</span>
          )}
          <Switch on={!form.hidden} onChange={(v) => setForm((f) => ({ ...f, hidden: !v }))} label="Показывать в каталоге" />
        </div>

        {error && <div className="notice err">{error}</div>}
        {saved && <div className="notice ok">{saved}</div>}
        <button className="btn primary big block" onClick={save} disabled={busy}>
          {busy ? 'Сохраняем…' : 'Сохранить товар'}
        </button>
        <span className="tiny muted center">Товар сразу появится в каталоге и в Google Таблице.</span>
      </div>
    </main>
  );
}
