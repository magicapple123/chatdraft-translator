import type { ReactNode } from 'react';

import brandUrl from '../../../assets/brand/chatdraft-translator-settings.png';
import type { MessageKey } from '../../i18n/en';
import { SettingsIcon } from './settings-icons';
import { SettingsNav, settingsCategories, type SettingsCategory } from './SettingsNav';

interface SettingsShellProps {
  readonly active: SettingsCategory;
  readonly pending: Partial<Record<SettingsCategory, boolean>>;
  text(key: MessageKey): string;
  onSelect(category: SettingsCategory): void;
  children: ReactNode;
}

export function SettingsShell({ active, pending, text, onSelect, children }: SettingsShellProps) {
  const activeCategory = settingsCategories.find((category) => category.id === active);
  return (
    <>
      <header>
        <div className="brand">
          <img width={42} height={42} alt="" src={brandUrl} />
          <b>{text('productName')}</b>
          <span>{text('settingsTitle')}</span>
        </div>
        <a
          className="github-link"
          title="GitHub"
          href="https://github.com/magicapple123/chatdraft-translator"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={text('settingsGithubAria')}
        >
          <SettingsIcon name="github" />
        </a>
      </header>
      <div className="shell">
        <aside>
          <SettingsNav active={active} pending={pending} text={text} onSelect={onSelect} />
          <footer>
            <strong className="group">
              <SettingsIcon name="shield" />
              <span>{text('settingsFooterTitle')}</span>
            </strong>
            <p>{text('settingsFooterBody')}</p>
          </footer>
        </aside>
        <main aria-labelledby="settings-page-title">
          <h1 id="settings-page-title">{text(activeCategory?.labelKey ?? 'settingsTitle')}</h1>
          {children}
        </main>
      </div>
    </>
  );
}
