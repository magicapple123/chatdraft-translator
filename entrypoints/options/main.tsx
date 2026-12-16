import { createRoot } from 'react-dom/client';
import { browser } from 'wxt/browser';

import { SettingsClient } from '../../src/runtime/settings-client';
import { settingsPortName } from '../../src/runtime/settings-protocol';
import { readShortcutAssignments } from '../../src/runtime/shortcut-assignments';
import { Options } from '../../src/ui/Options';
import '../../src/ui/settings/settings.css';
import '../../src/ui/settings/settings-controls.css';
import '../../src/ui/settings/settings-pages.css';
import '../../src/ui/settings/settings-provider.css';
import '../../src/ui/settings/settings-provider-form.css';
import '../../src/ui/settings/settings-custom-style.css';
import '../../src/ui/settings/settings-shortcut.css';
import '../../src/ui/settings/settings-responsive.css';

const root = document.getElementById('root');
if (!root) throw new Error('Options root is missing.');

const client = new SettingsClient(() => browser.runtime.connect({ name: settingsPortName }));
createRoot(root).render(
  <Options
    client={client}
    readAssignments={() => readShortcutAssignments(() => browser.commands.getAll())}
  />,
);
