import type { MessageKey } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { ScreenHeader } from './ScreenHeader.tsx';

/** Pestaña aún sin contenido: la reemplaza 16b (catálogo, rutinas y progreso). */
export function TabPlaceholder({ title }: { title: MessageKey }) {
  return <ScreenHeader title={t(title)} />;
}
