/**
 * Detección de dispositivo, de mejor esfuerzo y sin identificadores (ADR 0011, NF-15).
 * Función pura: `readEnv()` toma los datos del navegador y `detectDevice()` los interpreta.
 */
import { DESKTOP_UA_TOKEN, type DeviceInput } from '@app/shared';

export interface DetectEnv {
  userAgent: string;
  maxTouchPoints: number;
  /** `matchMedia('(display-mode: standalone)')`. */
  standalone: boolean;
  /** `navigator.standalone` (solo iOS). */
  navigatorStandalone?: boolean;
  userAgentData?: { mobile?: boolean; platform?: string; platformVersion?: string };
}

export type DetectedDevice = Required<Pick<DeviceInput, 'name' | 'formFactor' | 'os' | 'osMajor' | 'appMode'>>;

const NAMES: Record<DeviceInput['os'], string> = {
  android: 'Android',
  ios: 'iPhone',
  ipados: 'iPad',
  windows: 'Windows',
  macos: 'Mac',
  linux: 'Linux',
  chromeos: 'Chromebook',
  other: 'Dispositivo',
};

function major(value: string | undefined): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n >= 0 && n <= 999 ? n : 0;
}

function osFromUserAgentData(platform: string | undefined): DeviceInput['os'] | null {
  switch ((platform ?? '').toLowerCase()) {
    case 'android':
      return 'android';
    case 'windows':
      return 'windows';
    case 'macos':
      return 'macos';
    case 'linux':
      return 'linux';
    case 'chrome os':
    case 'chromeos':
      return 'chromeos';
    default:
      return null;
  }
}

export function detectDevice(env: DetectEnv): DetectedDevice {
  const ua = env.userAgent;
  let os: DeviceInput['os'] = 'other';
  let osMajor = 0;
  let formFactor: DeviceInput['formFactor'] = 'unknown';

  if (/iPad/.test(ua)) {
    os = 'ipados';
    osMajor = major(/OS (\d+)[_.]/.exec(ua)?.[1]);
    formFactor = 'tablet';
  } else if (/iPhone|iPod/.test(ua)) {
    os = 'ios';
    osMajor = major(/OS (\d+)[_.]/.exec(ua)?.[1]);
    formFactor = 'phone';
  } else if (/Macintosh/.test(ua) && env.maxTouchPoints > 1) {
    // iPadOS se presenta como Mac; una Mac real no tiene pantalla táctil.
    os = 'ipados';
    formFactor = 'tablet';
    osMajor = major(/Version\/(\d+)/.exec(ua)?.[1]);
  } else {
    const fromData = osFromUserAgentData(env.userAgentData?.platform);
    if (fromData) {
      os = fromData;
      osMajor = major(env.userAgentData?.platformVersion);
    } else if (/Android/.test(ua)) {
      os = 'android';
    } else if (/CrOS/.test(ua)) {
      os = 'chromeos';
    } else if (/Windows/.test(ua)) {
      os = 'windows';
    } else if (/Macintosh|Mac OS X/.test(ua)) {
      os = 'macos';
    } else if (/Linux|X11/.test(ua)) {
      os = 'linux';
    }
    if (os === 'android') {
      if (osMajor === 0) osMajor = major(/Android (\d+)/.exec(ua)?.[1]);
      const mobile = env.userAgentData?.mobile ?? /Mobile/.test(ua);
      formFactor = mobile ? 'phone' : 'tablet';
    } else if (os !== 'other') {
      formFactor = 'desktop';
    }
  }

  const appMode: DeviceInput['appMode'] = ua.includes(`${DESKTOP_UA_TOKEN}/`)
    ? 'desktop_app'
    : env.standalone || env.navigatorStandalone === true
      ? 'installed_pwa'
      : 'browser';

  return { name: NAMES[os], formFactor, os, osMajor, appMode };
}

/** Datos del navegador actual. */
export function readEnv(): DetectEnv {
  const nav = navigator as Navigator & {
    standalone?: boolean;
    userAgentData?: DetectEnv['userAgentData'];
  };
  const env: DetectEnv = {
    userAgent: nav.userAgent,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    standalone: typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches,
  };
  if (nav.standalone !== undefined) env.navigatorStandalone = nav.standalone;
  if (nav.userAgentData) env.userAgentData = nav.userAgentData;
  return env;
}
