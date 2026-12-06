/**
 * Tema dark / light / system (decisión D-6, CA-76, CA-84). `data-theme` en <html> siempre vale
 * `dark` o `light` (resuelto); `data-theme-pref` guarda la elección. La misma lógica corre antes
 * del primer pintado en `public/theme-init.js` (archivo propio por la CSP, sin script en línea).
 */
export type ThemePref = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'bg.theme';
export const THEME_PREFS: readonly ThemePref[] = ['dark', 'light', 'system'];
/** Coincide con `--bg` de cada tema. */
export const THEME_COLOR: Record<ResolvedTheme, string> = { dark: '#1A1412', light: '#F6F1E8' };

export function isThemePref(value: unknown): value is ThemePref {
  return value === 'dark' || value === 'light' || value === 'system';
}

export function readThemePref(storage: Pick<Storage, 'getItem'>): ThemePref {
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);
    return isThemePref(value) ? value : 'dark';
  } catch {
    return 'dark';
  }
}

export function resolveTheme(pref: ThemePref, systemPrefersLight: boolean): ResolvedTheme {
  if (pref === 'system') return systemPrefersLight ? 'light' : 'dark';
  return pref;
}

export function systemPrefersLight(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
}

export function applyTheme(doc: Document, pref: ThemePref, prefersLight: boolean): ResolvedTheme {
  const resolved = resolveTheme(pref, prefersLight);
  doc.documentElement.dataset.theme = resolved;
  doc.documentElement.dataset.themePref = pref;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
  return resolved;
}
