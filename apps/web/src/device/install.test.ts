import { describe, expect, it } from 'vitest';
import type { DetectEnv } from './detect.ts';
import { installTarget } from './install.ts';

const env = (userAgent: string, extra: Partial<DetectEnv> = {}): DetectEnv => ({ userAgent, maxTouchPoints: 5, standalone: false, ...extra });

const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const CHROME_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1';
const FIREFOX_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/130.0 Mobile/15E148 Safari/605.1.15';
const SAFARI_IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const ELECTRON = `${CHROME_WIN} Electron/45.0.0 BuffaloGymDesktop/1.2.3`;

describe('qué guía de instalación corresponde (CA-67, CA-68)', () => {
  it.each([
    ['Android', CHROME_ANDROID, 'android'],
    ['iPhone con Safari', SAFARI_IPHONE, 'ios-safari'],
    ['iPad con Safari', SAFARI_IPAD, 'ios-safari'],
    ['iPhone con Chrome', CHROME_IPHONE, 'ios-browser'],
    ['iPhone con Firefox', FIREFOX_IPHONE, 'ios-browser'],
    ['Windows', CHROME_WIN, 'desktop'],
  ])('%s', (_label, ua, expected) => {
    expect(installTarget(env(ua, { maxTouchPoints: ua === CHROME_WIN ? 0 : 5 }))).toBe(expected);
  });

  it('una app ya instalada (PWA o escritorio) no necesita guía', () => {
    expect(installTarget(env(CHROME_ANDROID, { standalone: true }))).toBe('installed');
    expect(installTarget(env(SAFARI_IPHONE, { navigatorStandalone: true }))).toBe('installed');
    expect(installTarget(env(ELECTRON, { maxTouchPoints: 0 }))).toBe('installed');
  });
});
