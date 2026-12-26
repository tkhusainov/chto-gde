import { ServerStatus as Status } from '../hooks';

type Props = {
  status: Status;
  attempt?: number;
  // On the landing page players don't need to see "server is up", only problems
  hideWhenOk?: boolean;
};

const LABELS: Record<Status, string> = {
  loading: 'Подключение к серверу...',
  ok: 'Сервер доступен',
  error: 'Сервер недоступен',
};

export function ServerStatus({ status, attempt = 0, hideWhenOk = false }: Props) {
  if (hideWhenOk && status === 'ok') {
    return null;
  }
  const label = status === 'loading' && attempt > 1 ? `Запуск сервера... (${attempt})` : LABELS[status];
  return (
    <div className={`health-status health-status--${status}`} role="status" title={label}>
      <span className="health-dot" aria-hidden="true" />
      <span className="health-label">{label}</span>
    </div>
  );
}
