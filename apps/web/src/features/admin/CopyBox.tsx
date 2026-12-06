import { Copy } from 'lucide-react';
import { Button } from '../../components/ui/Button.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { t } from '../../i18n/index.ts';

/** Clave de un solo uso: texto seleccionable de un toque y botón «Copiar» (sistema de diseño §7). */
export function CopyBox({ text, testId }: { text: string; testId: string }) {
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast(t('common.copied'));
    } catch {
      // Sin portapapeles el texto sigue seleccionable.
    }
  }
  return (
    <>
      <div className="keybox" data-testid={testId}>
        {text}
      </div>
      <div style={{ marginTop: 'var(--s3)' }}>
        <Button size="m" onClick={copy}>
          <Copy size={18} aria-hidden="true" />
          {t('common.copy')}
        </Button>
      </div>
    </>
  );
}
