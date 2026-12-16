import { browser } from 'wxt/browser';

export type SettingsDestination = 'providers' | 'custom-style';

export function settingsDestinationUrl(destination: SettingsDestination): string {
  return browser.runtime.getURL(
    ('options.html#' + destination) as Parameters<typeof browser.runtime.getURL>[0],
  );
}
