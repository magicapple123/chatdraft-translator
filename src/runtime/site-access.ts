import { browser } from 'wxt/browser';

import {
  enabledDedicatedSite,
  hostPermissionsForSite,
  type DedicatedSiteId,
  type DedicatedSitePreferences,
} from '../dedicated-sites';
import type { TranslationPath } from './translation-wire';

export async function hasSiteGrant(site: DedicatedSiteId): Promise<boolean> {
  try {
    return await browser.permissions.contains({ origins: [...hostPermissionsForSite(site)] });
  } catch {
    return false;
  }
}

/** Call directly from the user's Options action so the browser can show its prompt. */
export async function requestSiteGrant(site: DedicatedSiteId): Promise<boolean> {
  try {
    return await browser.permissions.request({ origins: [...hostPermissionsForSite(site)] });
  } catch {
    return false;
  }
}

export async function allowedTranslationPaths(
  preferences: DedicatedSitePreferences & { readonly universalMode: boolean },
  url: string,
): Promise<TranslationPath[]> {
  const paths: TranslationPath[] = [];
  const site = enabledDedicatedSite(preferences, url);
  if (site && (await hasSiteGrant(site))) paths.push('dedicated');
  if (preferences.universalMode) paths.push('universal');
  return paths;
}
