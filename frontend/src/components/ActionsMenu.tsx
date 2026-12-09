import { useEffect, useRef, useState } from 'react';

export type MenuItem =
  | { label: string; onClick: () => void; danger?: boolean; disabled?: boolean }
  | 'divider';

export function ActionsMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="actions-menu" ref={ref}>
      <button
        className="users-btn users-btn-edit actions-menu-toggle"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Ещё"
      >
        ⋯
      </button>
      {open && (
        <div className="actions-menu-list" role="menu">
          {items.map((item, i) => item === 'divider' ? (
            <div key={i} className="actions-menu-divider" />
          ) : (
            <button
              key={i}
              role="menuitem"
              className={`actions-menu-item${item.danger ? ' actions-menu-item-danger' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
