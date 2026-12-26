import { useNavigate } from 'react-router-dom';
import { LogIn, Play } from 'react-feather';
import { useDocumentTitle, useServerStatus } from '../hooks';
import { ServerStatus } from './ServerStatus';
import { AppVersion } from './AppVersion';
import { useTranslation } from 'react-i18next';

export function HomePage() {
  const navigate = useNavigate();
  const server = useServerStatus();
  const { t } = useTranslation();
  useDocumentTitle(null);

  return (
    <div className="home-page pattern-bg">
      <h1 className="home-title">{t('app.title')}</h1>
      <div className="home-buttons">
        <button className="home-btn home-btn-play" onClick={() => navigate('/play')}>
          <Play size={22} className="btn-icon" />{t('home.play')}
        </button>
        <button className="home-btn home-btn-login" onClick={() => navigate('/login')}>
          <LogIn size={22} className="btn-icon" />{t('home.login')}
        </button>
      </div>
      <ServerStatus status={server.status} attempt={server.attempt} hideWhenOk />
      <AppVersion />
    </div>
  );
}
