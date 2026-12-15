import type { SettingsRecord } from '../settings/settings-record';
import type { SettingsStorage } from '../settings/settings-store';

export const settingsKey = 'chatdraft.settings';

interface LocalStorageArea {
  setAccessLevel(options: { accessLevel: 'TRUSTED_CONTEXTS' }): Promise<void>;
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export function createTrustedStorage(area: LocalStorageArea): SettingsStorage {
  const restricted = restrictAccess(area);

  async function requireTrustedAccess(): Promise<void> {
    if (!(await restricted)) throw new Error('Trusted local storage is unavailable.');
  }

  return {
    async read() {
      await requireTrustedAccess();
      const values = await area.get(settingsKey);
      return values[settingsKey];
    },
    async write(record: SettingsRecord) {
      await requireTrustedAccess();
      await area.set({ [settingsKey]: record });
    },
  };
}

async function restrictAccess(area: LocalStorageArea): Promise<boolean> {
  try {
    await area.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    return true;
  } catch {
    return false;
  }
}
