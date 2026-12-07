import type { Device, DeviceInput } from '@app/shared';
import { type MessageKey, t } from '../../i18n/index.ts';

export const FORM_FACTORS = ['phone', 'tablet', 'desktop', 'unknown'] as const satisfies readonly DeviceInput['formFactor'][];
export const OPERATING_SYSTEMS = ['android', 'ios', 'ipados', 'windows', 'macos', 'linux', 'chromeos', 'other'] as const satisfies readonly DeviceInput['os'][];

export const formFactorLabel = (value: Device['formFactor']) => t(`devices.form.${value}` as MessageKey);
export const osLabel = (value: Device['os']) => t(`devices.os.${value}` as MessageKey);
export const appModeLabel = (value: Device['appMode']) => t(`devices.mode.${value}` as MessageKey);

/** «Teléfono · iOS 18». */
export function deviceKind(device: Pick<Device, 'formFactor' | 'os' | 'osMajor'>): string {
  const os = device.osMajor ? `${osLabel(device.os)} ${device.osMajor}` : osLabel(device.os);
  return `${formFactorLabel(device.formFactor)} · ${os}`;
}
