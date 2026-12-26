import { useNavigate, useLocation } from 'react-router-dom';
import { Grid, Lock, LogOut, Users } from 'react-feather';
import { AuthUser } from '../types';
import { UserRole, roleLabel } from '../enums';
import { useServerStatus } from '../hooks';
import { ServerStatus } from './ServerStatus';
import { useTranslation } from 'react-i18next';

interface Props {
  user: AuthUser;
  onLogout: () => void;
}

const STATUS_POLL_MS = 30_000;

export function NavBar({ user, onLogout }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const server = useServerStatus(STATUS_POLL_MS);
  const { t } = useTranslation();

  // The games section also covers its question pages
  const isGames = location.pathname.startsWith('/games');

  return (
    <nav className="sidebar">
      <div className="sidebar-user">
        <div className="sidebar-avatar">{user.name.charAt(0).toUpperCase()}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user.name}</div>
          <div className="sidebar-user-role">{roleLabel(user.role)}</div>
        </div>
      </div>

      <div className="sidebar-menu">
        <button
          className={`sidebar-item${isGames ? ' active' : ''}`}
          onClick={() => navigate('/games')}
        >
          <Grid size={16} className="btn-icon" />{t('nav.games')}
        </button>
        {user.role === UserRole.Admin && (
          <button
            className={`sidebar-item${location.pathname === '/users' ? ' active' : ''}`}
            onClick={() => navigate('/users')}
          >
            <Users size={16} className="btn-icon" />{t('nav.users')}
          </button>
        )}
      </div>

      <div className="sidebar-footer">
        <ServerStatus status={server.status} attempt={server.attempt} />
        <button
          className={`sidebar-item${location.pathname === '/password' ? ' active' : ''}`}
          onClick={() => navigate('/password')}
        >
          <Lock size={16} className="btn-icon" />{t('nav.changePassword')}
        </button>
        <button className="sidebar-item sidebar-logout" onClick={onLogout}>
          <LogOut size={16} className="btn-icon" />{t('nav.logout')}
        </button>
      </div>
    </nav>
  );
}
