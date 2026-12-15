import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { SettingsIcon, type SettingsIconName } from './settings-icons';

interface SettingGroupProps {
  readonly id: string;
  readonly title: string;
  readonly icon: SettingsIconName;
  readonly badge?: string;
  readonly children: ReactNode;
}

export function SettingGroup({ id, title, icon, badge, children }: SettingGroupProps) {
  return (
    <section aria-labelledby={id}>
      <h2>
        <SettingsIcon name={icon} />
        <span id={id}>{title}</span>
        {badge && <em>{badge}</em>}
      </h2>
      {children}
    </section>
  );
}

interface SettingRowProps {
  readonly htmlFor?: string;
  readonly label?: ReactNode;
  readonly description?: ReactNode;
  readonly leading?: ReactNode;
  readonly control?: ReactNode;
  readonly children?: ReactNode;
  readonly divided?: boolean;
  readonly className?: string;
}

export function SettingRow({
  htmlFor,
  label,
  description,
  leading,
  control,
  children,
  divided = false,
  className = '',
}: SettingRowProps) {
  return (
    <div className={['row', divided && 'divide', className].filter(Boolean).join(' ')}>
      <div className="group setting-copy">
        {leading}
        <div>
          {label &&
            (htmlFor ? (
              <label htmlFor={htmlFor}>{label}</label>
            ) : (
              <strong className="setting-label">{label}</strong>
            ))}
          {description && <p className="setting-description">{description}</p>}
          {children}
        </div>
      </div>
      {control && <div className="setting-control">{control}</div>}
    </div>
  );
}

export function SettingsSwitch({
  className = '',
  ...props
}: Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'role'>) {
  return (
    <input
      {...props}
      type="checkbox"
      role="switch"
      className={['settings-switch', className].filter(Boolean).join(' ')}
    />
  );
}

export function SettingsActions({ children }: { readonly children: ReactNode }) {
  return <div className="actions">{children}</div>;
}
