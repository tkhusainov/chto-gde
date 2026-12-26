import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle, Info, X } from 'react-feather';
import { useTranslation } from 'react-i18next';

type ToastKind = 'success' | 'error' | 'info';

type ToastItem = { id: number; kind: ToastKind; message: string };

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const noop = () => {};
const ToastContext = createContext<ToastApi>({ success: noop, error: noop, info: noop });

const DURATION_MS = { success: 3000, info: 3000, error: 6000 };
const ICONS = { success: CheckCircle, error: AlertCircle, info: Info };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const { t } = useTranslation();

  const dismiss = useCallback((id: number) => {
    setToasts(list => list.filter(t => t.id !== id));
  }, []);

  const show = useCallback((kind: ToastKind, message: string) => {
    const id = nextId.current++;
    setToasts(list => [...list, { id, kind, message }]);
    setTimeout(() => dismiss(id), DURATION_MS[kind]);
  }, [dismiss]);

  const api = useMemo<ToastApi>(() => ({
    success: m => show('success', m),
    error: m => show('error', m),
    info: m => show('info', m),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map(item => {
            const KindIcon = ICONS[item.kind];
            return (
              <div key={item.id} className={`toast toast-${item.kind}`}>
                <KindIcon size={18} aria-hidden="true" />
                <span className="toast-message">{item.message}</span>
                <button className="toast-close" onClick={() => dismiss(item.id)} aria-label={t('common.close')}>
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
