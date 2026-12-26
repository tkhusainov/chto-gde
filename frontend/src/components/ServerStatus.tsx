import { ServerStatus as Status } from '../hooks';
import { useTranslation } from 'react-i18next';

type Props = {
  status: Status;
  attempt?: number;
  // On the landing page players don't need to see "server is up", only problems
  hideWhenOk?: boolean;
};

export function ServerStatus({ status, attempt = 0, hideWhenOk = false }: Props) {
  const { t } = useTranslation();
  if (hideWhenOk && status === 'ok') {
    return null;
  }
  const label = status === 'loading' && attempt > 1 ? t('serverStatus.starting', { attempt }) : t(`serverStatus.${status}`);
  return (
    <div className={`health-status health-status--${status}`} role="status" title={label}>
      <span className="health-dot" aria-hidden="true" />
      <span className="health-label">{label}</span>
    </div>
  );
}
