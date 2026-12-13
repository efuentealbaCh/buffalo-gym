import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { type ResolvedAnimation, techniqueTipsOf } from '@app/shared';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { AnimationMuscles } from './animation/AnimationPlayer.tsx';
import type { DemoMedia } from './availability.ts';
import { t } from '../../i18n/index.ts';
import { ExecutionPlayer } from './ExecutionPlayer.tsx';
import { RestStrip } from './RestStrip.tsx';
import { SheetTips } from './SheetTips.tsx';
import { useMediaQuery } from './useMediaQuery.ts';

type Tab = 'move' | 'tips';
const TABS: readonly Tab[] = ['move', 'tips'];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exerciseName: string;
  instructions: readonly string[];
  media: DemoMedia | null;
  /** Animación propia (ADR 0016): si existe, la pestaña «Ejecución» la muestra en vez de `media`. */
  animation?: ResolvedAnimation | null | undefined;
  /** Músculos del catálogo para el mapa compacto de la animación. */
  muscles?: AnimationMuscles | undefined;
  /** Hora de término del descanso de la sesión: la franja sigue corriendo mientras la hoja está abierta. */
  restEndsAt?: number | null | undefined;
}

/**
 * Hoja «Cómo se hace» (UX §4 y §7): hoja inferior en móvil y diálogo en escritorio. Modal con Base UI: foco atrapado, fondo
 * inerte, `Esc` cierra y el foco vuelve al botón que la abrió. Abre con el foco en el título.
 */
export function ExecutionSheet({ open, onOpenChange, ...body }: Props) {
  const titleId = useId();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="sheet-backdrop" />
        <Dialog.Popup className="exec-sheet" initialFocus={() => document.getElementById(titleId)}>
          <SheetBody {...body} titleId={titleId} onClose={() => onOpenChange(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SheetBody({ exerciseName, instructions, media, animation, muscles, restEndsAt, titleId, onClose }: Omit<Props, 'open' | 'onOpenChange'> & { titleId: string; onClose: () => void }) {
  const wide = useMediaQuery('(min-width: 1024px)');
  const base = useId();
  const [tab, setTab] = useState<Tab>(media || animation ? 'move' : 'tips');
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ move: null, tips: null });
  const focusTabAfter = useRef(false);
  const goTips = () => {
    focusTabAfter.current = true;
    setTab('tips');
  };
  // El botón «Leer los consejos» queda oculto al cambiar de pestaña: el foco pasa a la pestaña Consejos (2.4.3).
  useEffect(() => {
    if (focusTabAfter.current && tab === 'tips') {
      focusTabAfter.current = false;
      tabRefs.current.tips?.focus();
    }
  }, [tab]);
  const hasTips = techniqueTipsOf(instructions) !== null;

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.indexOf(tab);
    const next = event.key === 'ArrowRight' ? TABS[(index + 1) % TABS.length] : event.key === 'ArrowLeft' ? TABS[(index + TABS.length - 1) % TABS.length] : event.key === 'Home' ? TABS[0] : event.key === 'End' ? TABS[TABS.length - 1] : undefined;
    if (!next) return;
    event.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const player = (showNotice: boolean) => <ExecutionPlayer exerciseName={exerciseName} media={media} animation={animation} muscles={muscles} active={wide || tab === 'move'} showNotice={showNotice} hasTips={hasTips} focusId={titleId} {...(wide ? {} : { onGoTips: goTips })} />;
  const tips = <SheetTips instructions={instructions} noDemo={media === null && !animation} />;

  return (
    <>
      <div className="exec-grab" aria-hidden="true" />
      <header className="exec-head">
        <div>
          <Dialog.Title id={titleId} render={<h2 tabIndex={-1} className="exec-title" />}>{t('execution.title')}</Dialog.Title>
          <Dialog.Description render={<p className="muted sm" />}>{exerciseName}</Dialog.Description>
        </div>
        <button type="button" className="ib" aria-label={t('common.close')} onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </header>
      <RestStrip endsAt={restEndsAt} />
      {wide ? (
        <div className="exec-body exec-cols">
          <div>{player(!hasTips)}</div>
          <div>{tips}</div>
        </div>
      ) : (
        <>
          <div className="exec-tabs seg" role="tablist" aria-label={t('execution.tabs.label')}>
            {TABS.map((key) => (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[key] = el;
                }}
                type="button"
                role="tab"
                id={`${base}-tab-${key}`}
                aria-selected={tab === key}
                aria-controls={`${base}-panel-${key}`}
                tabIndex={tab === key ? 0 : -1}
                onClick={() => setTab(key)}
                onKeyDown={onTabKey}
              >
                {t(key === 'move' ? 'execution.tab.move' : 'execution.tab.tips')}
              </button>
            ))}
          </div>
          <div className="exec-body" role="tabpanel" id={`${base}-panel-move`} aria-labelledby={`${base}-tab-move`} hidden={tab !== 'move'}>
            {player(true)}
          </div>
          <div className="exec-body" role="tabpanel" tabIndex={0} id={`${base}-panel-tips`} aria-labelledby={`${base}-tab-tips`} hidden={tab !== 'tips'}>
            {tips}
          </div>
        </>
      )}
    </>
  );
}
