import type { MessageKey } from '../../i18n/en';
import { SettingsIcon, type SettingsIconName } from './settings-icons';

export type SettingsCategory = 'language' | 'sites' | 'providers' | 'shortcuts' | 'experiments';

interface SettingsCategoryDefinition {
  readonly id: SettingsCategory;
  readonly labelKey: MessageKey;
  readonly icon: SettingsIconName;
}

export const settingsCategories: readonly SettingsCategoryDefinition[] = [
  { id: 'language', labelKey: 'settingsNavLanguage', icon: 'lang' },
  { id: 'sites', labelKey: 'settingsNavSites', icon: 'shield' },
  { id: 'providers', labelKey: 'settingsNavProviders', icon: 'box' },
  { id: 'shortcuts', labelKey: 'settingsNavShortcuts', icon: 'keys' },
  { id: 'experiments', labelKey: 'settingsNavExperiments', icon: 'lab' },
];

interface SettingsNavProps {
  readonly active: SettingsCategory;
  readonly pending: Partial<Record<SettingsCategory, boolean>>;
  text(key: MessageKey): string;
  onSelect(category: SettingsCategory): void;
}

export function SettingsNav({ active, pending, text, onSelect }: SettingsNavProps) {
  return (
    <nav aria-label={text('settingsCategoriesLabel')}>
      {settingsCategories.map((category) => {
        const current = category.id === active;
        const dirty = pending[category.id] === true;
        return (
          <button
            key={category.id}
            data-settings-category={category.id}
            type="button"
            aria-pressed={current}
            aria-controls={'settings-panel-' + category.id}
            aria-label={dirty ? text(category.labelKey) + ', ' + text('unsavedChanges') : undefined}
            className={(current ? 'active ' : '') + (dirty ? 'pending' : '')}
            title={dirty ? text('unsavedChanges') : undefined}
            onClick={(event) => {
              onSelect(category.id);
              if (matchMedia('(max-width: 840px)').matches) {
                event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              }
            }}
          >
            <SettingsIcon name={category.icon} />
            <span>{text(category.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
}
