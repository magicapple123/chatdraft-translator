export type ShortcutBrowser = 'chrome' | 'edge' | 'unknown';

export interface ShortcutBrowserInput {
  readonly userAgentData?: { readonly brands?: readonly { readonly brand?: string }[] };
  readonly userAgent?: string;
}

export function detectShortcutBrowser(input?: ShortcutBrowserInput): ShortcutBrowser {
  const source =
    input ??
    (typeof navigator === 'undefined'
      ? undefined
      : (navigator as Navigator & ShortcutBrowserInput));
  if (!source) return 'unknown';
  const brands = (source.userAgentData?.brands ?? []).map(({ brand }) =>
    (brand ?? '').toLowerCase(),
  );
  if (brands.some((brand) => brand.includes('edge'))) return 'edge';
  if (brands.some((brand) => brand.includes('chrome'))) return 'chrome';
  const userAgent = source.userAgent ?? '';
  if (/Edg\//u.test(userAgent)) return 'edge';
  if (/Chrome\//u.test(userAgent)) return 'chrome';
  return 'unknown';
}
