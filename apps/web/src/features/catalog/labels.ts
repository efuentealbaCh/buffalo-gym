/** Etiquetas es-CL de la taxonomía compartida (`@app/shared`): son datos del dominio, no textos de interfaz. */
import { BODY_PARTS, EQUIPMENT, MUSCLES, TRACKING_TYPES } from '@app/shared';

const find = <T extends { code: string; label: string }>(list: readonly T[], code: string) => list.find((e) => e.code === code)?.label ?? code;

export const bodyPartLabel = (code: string) => find(BODY_PARTS, code);
export const muscleLabel = (code: string) => find(MUSCLES, code);
export const equipmentLabel = (code: string) => find(EQUIPMENT, code);
export const trackingLabel = (code: string) => find(TRACKING_TYPES, code);
