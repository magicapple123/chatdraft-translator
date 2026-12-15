interface SettingsFeedbackProps {
  readonly toast?: string | undefined;
  readonly error?: string | undefined;
  readonly reloadLabel?: string | undefined;
  readonly onReload?: (() => void) | undefined;
}

export function SettingsFeedback({ toast, error, reloadLabel, onReload }: SettingsFeedbackProps) {
  return (
    <>
      {error && (
        <div className="settings-alert" role="alert">
          <span id="settings-error">{error}</span>
          {onReload && reloadLabel && (
            <button type="button" className="secondary-button" onClick={onReload}>
              {reloadLabel}
            </button>
          )}
        </div>
      )}
      <div
        id="settings-toast"
        className="settings-toast"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {toast ?? ''}
      </div>
    </>
  );
}
