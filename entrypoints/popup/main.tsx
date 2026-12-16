import { createRoot } from 'react-dom/client';
import { browser } from 'wxt/browser';

import { SettingsClient } from '../../src/runtime/settings-client';
import { settingsPortName } from '../../src/runtime/settings-protocol';
import { Popup } from '../../src/ui/Popup';
import '../../src/ui/extension.css';
import '../../src/ui/settings/settings.css';
import '../../src/ui/settings/settings-controls.css';
import '../../src/ui/settings/settings-custom-style.css';

const root = document.getElementById('root');
if (!root) throw new Error('Popup root is missing.');

const client = new SettingsClient(() => browser.runtime.connect({ name: settingsPortName }));
createRoot(root).render(
  <Popup client={client} openOptions={() => browser.runtime.openOptionsPage()} />,
);
