import { createPortal } from 'react-dom';
import { Loader } from 'react-feather';
import { useTranslation } from 'react-i18next';

type Props = {
  message: string;
};

// Covers the page while a long request (export, import) runs, so nothing is clicked twice meanwhile.
// modal-overlay also pauses the page hotkeys
export function BusyOverlay({ message }: Props) {
  const { t } = useTranslation();
  return createPortal(
    <div className="modal-overlay busy-overlay">
      <div className="busy-card" role="status" aria-live="polite">
        <Loader className="spin" size={32} aria-hidden="true" />
        <div className="busy-message">{message}</div>
        <div className="busy-hint">{t('common.busyHint')}</div>
      </div>
    </div>,
    document.body,
  );
}
