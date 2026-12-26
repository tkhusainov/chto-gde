import { useNavigate } from 'react-router-dom';
import { LogIn, Play } from 'react-feather';
import { useDocumentTitle, useServerStatus } from '../hooks';
import { ServerStatus } from './ServerStatus';

export function HomePage() {
  const navigate = useNavigate();
  const server = useServerStatus();
  useDocumentTitle(null);

  return (
    <div className="home-page">
      <h1 className="home-title">Что? Где? Когда?</h1>
      <div className="home-buttons">
        <button className="home-btn home-btn-play" onClick={() => navigate('/play')}>
          <Play size={22} className="btn-icon" />Играть
        </button>
        <button className="home-btn home-btn-login" onClick={() => navigate('/login')}>
          <LogIn size={22} className="btn-icon" />Войти
        </button>
      </div>
      <ServerStatus status={server.status} attempt={server.attempt} hideWhenOk />
    </div>
  );
}
