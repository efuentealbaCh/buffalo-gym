/** Qué guía de instalación mostrar según lo detectado (ADR 0011, CA-67 a CA-69). */
import { type DetectEnv, detectDevice } from './detect.ts';

export type InstallTarget = 'installed' | 'android' | 'ios-safari' | 'ios-browser' | 'desktop';

/** En iPhone y iPad solo Safari puede agregar la app al inicio; el resto de navegadores lo dice en su user agent. */
const IOS_OTHER_BROWSER = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Brave/;

export function installTarget(env: DetectEnv): InstallTarget {
  const device = detectDevice(env);
  if (device.appMode !== 'browser') return 'installed';
  if (device.os === 'ios' || device.os === 'ipados') return IOS_OTHER_BROWSER.test(env.userAgent) ? 'ios-browser' : 'ios-safari';
  if (device.os === 'android') return 'android';
  return 'desktop';
}

export const isIos = (target: InstallTarget) => target === 'ios-safari' || target === 'ios-browser';
