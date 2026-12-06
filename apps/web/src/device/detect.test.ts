import { describe, expect, it } from 'vitest';
import { type DetectEnv, detectDevice } from './detect.ts';

const base: DetectEnv = { userAgent: '', maxTouchPoints: 0, standalone: false };

const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const CHROME_ANDROID_TABLET = 'Mozilla/5.0 (Linux; Android 13; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const SAFARI_IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const SAFARI_IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const CHROME_LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const CHROME_CROS = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const SAFARI_MAC = SAFARI_IPAD_AS_MAC;
const ELECTRON = `${CHROME_WIN} Electron/45.0.0 BuffaloGymDesktop/1.2.3`;

describe('detectDevice', () => {
  const cases: [string, string, Partial<DetectEnv>, object][] = [
    ['Android teléfono', CHROME_ANDROID, { maxTouchPoints: 5 }, { formFactor: 'phone', os: 'android', osMajor: 14, appMode: 'browser', name: 'Android' }],
    ['Android tablet (sin «Mobile»)', CHROME_ANDROID_TABLET, { maxTouchPoints: 5 }, { formFactor: 'tablet', os: 'android', osMajor: 13 }],
    ['iPhone', SAFARI_IPHONE, { maxTouchPoints: 5 }, { formFactor: 'phone', os: 'ios', osMajor: 17, name: 'iPhone' }],
    ['iPad', SAFARI_IPAD, { maxTouchPoints: 5 }, { formFactor: 'tablet', os: 'ipados', osMajor: 17, name: 'iPad' }],
    ['iPad que se presenta como Mac', SAFARI_IPAD_AS_MAC, { maxTouchPoints: 5 }, { formFactor: 'tablet', os: 'ipados', name: 'iPad' }],
    ['Mac de escritorio', SAFARI_MAC, { maxTouchPoints: 0 }, { formFactor: 'desktop', os: 'macos', name: 'Mac' }],
    ['Windows', CHROME_WIN, {}, { formFactor: 'desktop', os: 'windows', name: 'Windows' }],
    ['Linux', CHROME_LINUX, {}, { formFactor: 'desktop', os: 'linux', name: 'Linux' }],
    ['ChromeOS', CHROME_CROS, {}, { formFactor: 'desktop', os: 'chromeos', name: 'Chromebook' }],
    ['desconocido', 'curl/8.0', {}, { formFactor: 'unknown', os: 'other', name: 'Dispositivo' }],
  ];

  it.each(cases)('%s', (_label, userAgent, env, expected) => {
    expect(detectDevice({ ...base, userAgent, ...env })).toMatchObject(expected);
  });

  it('prefiere userAgentData (Chromium) y toma solo la versión mayor', () => {
    const device = detectDevice({
      ...base,
      userAgent: CHROME_ANDROID,
      maxTouchPoints: 5,
      userAgentData: { mobile: true, platform: 'Android', platformVersion: '15.0.0' },
    });
    expect(device).toMatchObject({ os: 'android', osMajor: 15, formFactor: 'phone' });
  });

  it('PWA instalada: standalone o navigator.standalone de iOS', () => {
    expect(detectDevice({ ...base, userAgent: CHROME_ANDROID, standalone: true }).appMode).toBe('installed_pwa');
    expect(detectDevice({ ...base, userAgent: SAFARI_IPHONE, navigatorStandalone: true }).appMode).toBe('installed_pwa');
  });

  it('app de escritorio por el token BuffaloGymDesktop/', () => {
    expect(detectDevice({ ...base, userAgent: ELECTRON }).appMode).toBe('desktop_app');
  });

  it('no incluye identificadores ni el user agent completo (NF-15) y el nombre cabe en 40 caracteres', () => {
    const device = detectDevice({ ...base, userAgent: CHROME_ANDROID });
    expect(Object.keys(device).sort()).toEqual(['appMode', 'formFactor', 'name', 'os', 'osMajor']);
    expect(device.name?.length).toBeLessThanOrEqual(40);
  });
});
