import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY, applyTheme, readThemePref, resolveTheme } from './theme.ts';
import { ThemeProvider, ThemeSelector } from './ThemeProvider.tsx';

type Listener = (e: { matches: boolean }) => void;

function mockMatchMedia(prefersLight: boolean) {
  const listeners = new Set<Listener>();
  const mql = {
    matches: prefersLight,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  };
  window.matchMedia = ((query: string) => ({ ...mql, media: query, matches: query.includes('light') ? mql.matches : !mql.matches })) as unknown as typeof window.matchMedia;
  return {
    set(light: boolean) {
      mql.matches = light;
      for (const l of listeners) l({ matches: light });
    },
  };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-theme-pref');
  document.head.innerHTML = '<meta name="theme-color" content="#1A1412">';
});
afterEach(cleanup);

describe('lógica del tema', () => {
  it('oscuro por defecto y valores inválidos caen en oscuro (CA-76)', () => {
    expect(readThemePref(localStorage)).toBe('dark');
    localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(readThemePref(localStorage)).toBe('dark');
  });

  it('system se resuelve con prefers-color-scheme', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
    expect(resolveTheme('dark', true)).toBe('dark');
  });

  it('applyTheme fija data-theme resuelto, data-theme-pref y theme-color', () => {
    applyTheme(document, 'light', false);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.themePref).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#F6F1E8');
    applyTheme(document, 'system', false);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.themePref).toBe('system');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#1A1412');
  });
});

describe('theme-init.js (antes del primer pintado)', () => {
  const script = readFileSync(path.resolve(process.cwd(), 'public/theme-init.js'), 'utf8');
  const run = () => new Function(script)();

  it.each([
    [null, true, 'dark'],
    ['light', false, 'light'],
    ['system', true, 'light'],
    ['system', false, 'dark'],
    ['dark', true, 'dark'],
    ['basura', true, 'dark'],
  ])('preferencia %s, sistema claro=%s -> %s', (stored, systemLight, expected) => {
    mockMatchMedia(systemLight);
    if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
    run();
    expect(document.documentElement.dataset.theme).toBe(expected);
  });
});

describe('ThemeSelector', () => {
  function setup() {
    const media = mockMatchMedia(false);
    render(
      <ThemeProvider>
        <ThemeSelector />
      </ThemeProvider>,
    );
    return media;
  }

  it('ofrece oscuro, claro y seguir al sistema, con oscuro marcado por defecto', () => {
    setup();
    expect((screen.getByRole('radio', { name: 'Oscuro' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Seguir al sistema' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Apariencia' })).toBeTruthy();
  });

  it('elegir claro aplica el tema y lo guarda', () => {
    setup();
    fireEvent.click(screen.getByRole('radio', { name: 'Claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('con «Seguir al sistema» reacciona si el teléfono cambia de modo', () => {
    const media = setup();
    fireEvent.click(screen.getByRole('radio', { name: 'Seguir al sistema' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    act(() => media.set(true));
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('con una preferencia fija ignora el cambio del sistema', () => {
    const media = setup();
    act(() => media.set(true));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
