import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { t } from '../../i18n/index.ts';
import {
  THEME_PREFS,
  THEME_STORAGE_KEY,
  type ThemePref,
  applyTheme,
  readThemePref,
  systemPrefersLight,
} from './theme.ts';

interface ThemeContextValue {
  pref: ThemePref;
  setPref: (pref: ThemePref) => void;
  /** Vuelve al tema por defecto y borra la preferencia guardada en el dispositivo (al cerrar sesión). */
  resetPref: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(() => readThemePref(localStorage));

  useEffect(() => {
    applyTheme(document, pref, systemPrefersLight());
    if (pref !== 'system' || typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-color-scheme: light)');
    const onChange = (event: { matches: boolean }) => applyTheme(document, 'system', event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [pref]);

  const setPref = useCallback((next: ThemePref) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento: el tema vale para esta visita.
    }
    setPrefState(next);
  }, []);

  const resetPref = useCallback(() => {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // Sin almacenamiento no hay nada que borrar.
    }
    setPrefState('dark');
  }, []);

  const value = useMemo(() => ({ pref, setPref, resetPref }), [pref, setPref, resetPref]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Para quien puede montarse sin `ThemeProvider` (pruebas de la sesión). */
export function useOptionalTheme(): ThemeContextValue | null {
  return useContext(ThemeContext);
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme requiere ThemeProvider');
  return ctx;
}

const LABELS = { dark: 'account.theme.dark', light: 'account.theme.light', system: 'account.theme.system' } as const;

/** Selector de tres opciones: radios nativos (flechas y Tab gratis) con aspecto de segmentado. */
export function ThemeSelector({ onSelect, disabled = false }: { onSelect?: (pref: ThemePref) => void; disabled?: boolean } = {}) {
  const { pref, setPref } = useTheme();
  return (
    <fieldset className="seg-group">
      <legend className="lbl">{t('account.theme')}</legend>
      <div className="seg">
        {THEME_PREFS.map((value) => (
          <label key={value} className="seg-option">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={pref === value}
              disabled={disabled}
              onChange={() => {
                setPref(value);
                onSelect?.(value);
              }}
            />
            <span>{t(LABELS[value])}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
