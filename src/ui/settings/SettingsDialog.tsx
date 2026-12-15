import { useEffect, useId, useRef, type ReactNode } from 'react';

interface SettingsDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly closeLabel: string;
  readonly wide?: boolean;
  readonly error?: string | undefined;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function SettingsDialog({
  open,
  title,
  closeLabel,
  wide = false,
  error,
  onClose,
  children,
}: SettingsDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      element.showModal();
      requestAnimationFrame(() => {
        element.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      });
    }
    if (!open && element.open) {
      element.close();
      const previous = returnFocus.current;
      returnFocus.current = null;
      requestAnimationFrame(() => {
        if (previous?.isConnected) previous.focus({ preventScroll: true });
      });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={wide ? 'settings-dialog wide' : 'settings-dialog'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="settings-dialog-content">
        <div className="settings-dialog-heading">
          <h2 id={titleId}>{title}</h2>
          <button type="button" aria-label={closeLabel} onClick={onClose}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {error && (
          <div className="settings-alert" role="alert">
            {error}
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
