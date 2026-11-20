import { Link } from 'react-router-dom';
import { useLang } from '../../i18n/index.jsx';

export default function NotFound() {
  const { t } = useLang();
  return (
    <main className="page narrow">
      <div className="card col center">
        <h2>{t('notFound')}</h2>
        <Link to="/" className="btn primary">
          {t('toCatalog')}
        </Link>
      </div>
    </main>
  );
}
