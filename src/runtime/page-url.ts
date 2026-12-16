/** Extension pages may carry a fragment (#providers, #custom-style) without changing identity. */
export function matchesExtensionPageUrl(value: string | undefined, expected: string): boolean {
  if (!value) return false;
  try {
    const actual = new URL(value);
    const target = new URL(expected);
    return (
      actual.origin === target.origin &&
      actual.pathname === target.pathname &&
      actual.search === target.search
    );
  } catch {
    return false;
  }
}
