import { ReactNode } from 'react';
import { Icon } from 'react-feather';

type Props = {
  icon: Icon;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
};

export function EmptyState({ icon: IconComponent, title, text, action }: Props) {
  return (
    <div className="empty-state">
      <IconComponent size={40} className="empty-state-icon" aria-hidden="true" />
      <div className="empty-state-title">{title}</div>
      {text && <div className="empty-state-text">{text}</div>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
