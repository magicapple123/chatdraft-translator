import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';

import { hasSiteGrant } from '../src/runtime/site-access';
import { ProviderAccess } from '../src/runtime/provider-access';
import { ProviderTestService } from '../src/runtime/provider-test-service';
import { createSettingsWorker } from '../src/runtime/settings-worker';
import { createTrustedStorage } from '../src/runtime/trusted-storage';
import { installShortcutTestService } from '../src/runtime/shortcut-test-service';
import { installUniversalInvocation } from '../src/runtime/universal-invocation';
import { SettingsStore } from '../src/settings/settings-store';

export default defineBackground(() => {
  const store = new SettingsStore(createTrustedStorage(browser.storage.local));
  const optionsUrl = browser.runtime.getURL('/options.html');
  const popupUrl = browser.runtime.getURL('/popup.html');
  const providerAccess = new ProviderAccess(store, browser.permissions);
  const providerTests = new ProviderTestService(store, providerAccess);
  const connect = createSettingsWorker(
    store,
    {
      extensionId: browser.runtime.id,
      origin: 'chrome-extension://' + browser.runtime.id,
      optionsUrl,
      popupUrl,
    },
    providerAccess,
    hasSiteGrant,
    providerTests,
    browser.permissions,
  );

  browser.runtime.onConnect.addListener(connect);
  const shortcutTest = installShortcutTestService({
    extensionId: browser.runtime.id,
    origin: 'chrome-extension://' + browser.runtime.id,
    optionsUrl,
  });
  browser.runtime.onConnect.addListener(shortcutTest.connect);
  browser.commands.onCommand.addListener((command) => shortcutTest.dispatch(command));
  installUniversalInvocation(store, providerAccess);
});
