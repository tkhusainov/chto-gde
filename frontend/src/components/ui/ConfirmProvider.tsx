import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { useTranslation } from 'react-i18next';

export type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn>(() => Promise.resolve(false));

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolveRef = useRef<(value: boolean) => void>();
  const { t } = useTranslation();

  const confirm = useCallback<ConfirmFn>(opts => {
    // A second request replaces an unanswered one, which counts as cancelled
    resolveRef.current?.(false);
    setOptions(opts);
    return new Promise<boolean>(resolve => {
      resolveRef.current = resolve;
    });
  }, []);

  const answer = (value: boolean) => {
    resolveRef.current?.(value);
    resolveRef.current = undefined;
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <Modal
          title={options.title}
          onClose={() => answer(false)}
          className="modal-confirm"
          footer={
            <>
              {/* For destructive actions focus Cancel, so a stray Enter doesn't delete anything */}
              <Button variant="ghost" size="md" onClick={() => answer(false)} data-autofocus={options.danger || undefined}>
                {options.cancelLabel ?? t('common.cancel')}
              </Button>
              <Button
                variant={options.danger ? 'danger-solid' : 'primary'}
                size="md"
                onClick={() => answer(true)}
                data-autofocus={!options.danger || undefined}
              >
                {options.confirmLabel ?? t('common.confirm')}
              </Button>
            </>
          }
        >
          {options.message && <div className="modal-message">{options.message}</div>}
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  return useContext(ConfirmContext);
}
