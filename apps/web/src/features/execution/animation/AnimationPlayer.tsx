import { type AnimationPhase, type Muscle, type ResolvedAnimation, exerciseMap, phaseIntensity, sampleAt } from '@app/shared';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { t } from '../../../i18n/index.ts';
import type { MessageKey } from '../../../i18n/index.ts';
import { Swatch } from '../../catalog/muscle-map/MuscleMap.tsx';
import { muscleLabel } from '../../catalog/labels.ts';
import { OrientativeNotice } from '../OrientativeNotice.tsx';
import { PlayerControls, ReducedControls } from '../PlayerControls.tsx';
import { AnimationCredit } from './AnimationCredit.tsx';
import { FigureSvg, applyLayers, indexFigure } from './FigureSvg.tsx';
import { PhaseMiniMap } from './PhaseMiniMap.tsx';
import { buildLayers, cameraFor, drawFrameAt, figureMuscles } from './figure.ts';
import { useAnimationClock } from './useAnimationClock.ts';

const Figure = memo(FigureSvg);

export interface AnimationMuscles {
  primary: Muscle;
  secondary: readonly Muscle[];
}

interface Props {
  anim: ResolvedAnimation;
  exerciseName: string;
  /** Músculos del catálogo: de ahí salen el mapa compacto y los husos de la figura (nunca de la animación). */
  muscles?: AnimationMuscles | undefined;
  reduced: boolean;
  /** Falso mientras la pestaña de la hoja está oculta: no se pide ningún cuadro. */
  active: boolean;
  /** Aviso «orientativo» (en escritorio se muestra una vez, junto a los consejos). */
  showNotice: boolean;
}

/** «A», «A y B», «A, B y C». */
function joinList(items: readonly string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

/** Instante (ms) en que cada fotograma del selector muestra su pose: el inicio de su pausa. */
export function positionTimes(anim: ResolvedAnimation): number[] {
  const times: number[] = [];
  let acc = 0;
  for (const k of anim.keyframes) {
    if (k.selector) times.push(acc);
    acc += k.holdMs + k.toNextMs;
  }
  return times;
}

/**
 * Pestaña «Ejecución» con la animación propia (ADR 0016 D2 y D4). Un SVG que React monta una vez y un bucle de
 * `requestAnimationFrame` que solo escribe atributos. Sin red: no hay estados de carga, error ni sin conexión.
 * Pausar es dejar de pedir cuadros; con movimiento reducido no arranca sola y hay un selector de posiciones.
 */
export function AnimationPlayer({ anim, exerciseName, muscles, reduced, active, showNotice }: Props) {
  const hatchId = `an-h-${useId().replace(/[^\w-]/gu, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const index = useRef<Map<string, Element>>(new Map());
  const [playing, setPlaying] = useState(!reduced);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [once, setOnce] = useState(false);
  const [phase, setPhase] = useState<AnimationPhase>(() => sampleAt(anim, 0).phase);
  const [position, setPosition] = useState(1);

  const map = useMemo(() => (muscles ? exerciseMap(muscles.primary, muscles.secondary.filter((m) => m !== muscles.primary)) : null), [muscles]);
  const figure = useMemo(() => (map ? figureMuscles(map) : []), [map]);
  const camera = useMemo(() => cameraFor(anim), [anim]);
  const initial = useMemo(() => buildLayers(anim, drawFrameAt(anim, 0), figure, camera.rim), [anim, figure, camera]);
  const times = useMemo(() => positionTimes(anim), [anim]);

  useEffect(() => {
    if (svgRef.current) index.current = indexFigure(svgRef.current);
  }, [initial]);

  const onFrame = (tMs: number) => {
    const next = sampleAt(anim, tMs).phase;
    applyLayers(index.current, buildLayers(anim, drawFrameAt(anim, tMs), figure, camera.rim));
    setPhase((current) => (current === next ? current : next));
  };
  const onCycleEnd = useCallback(() => {
    setPlaying(false);
    setOnce(false);
    setPosition(1);
  }, []);
  const clock = useAnimationClock({ cycleMs: anim.cycleMs, playing, active, speed, once, onFrame, onCycleEnd });

  // Con movimiento reducido, la animación se detiene al momento (también si la preferencia cambia con la hoja abierta).
  useEffect(() => {
    if (reduced) {
      setPlaying(false);
      setOnce(false);
    }
  }, [reduced]);

  const choosePosition = (n: number) => {
    setPlaying(false);
    setOnce(false);
    setPosition(n);
    clock.seek(times[n - 1] ?? 0);
  };
  const intensity = phaseIntensity(phase);
  const secondaries = map && muscles ? [...new Set(muscles.secondary)].filter((m) => m !== muscles.primary) : [];
  const hasSecondary = map ? map.wholeFigure === 'secondary' || [...Object.values(map.front), ...Object.values(map.back)].includes('secondary') : false;

  return (
    <div className="exec-own">
      <div className="exec-stage own" role="img" aria-label={t('execution.stage.alt.own', { ejercicio: exerciseName, descripcion: anim.alt })}>
        <Figure camera={camera} layers={initial} hatchId={hatchId} intensity={intensity} svgRef={svgRef} />
      </div>
      {/* Fuera del escenario (anexo v2.2 §A): el chip y el mini mapa ya no tapan la figura. */}
      <div className="exec-chips" aria-hidden="true">
        <span className="exec-chip" data-on="true">
          {t(`execution.phase.${phase}` as MessageKey)}
        </span>
      </div>
      {/* Controles juntos: en ventana baja van justo debajo del escenario, antes que el chip (features.css). */}
      <div className="exec-own-ctl">
        {reduced ? (
          <ReducedControls
            pose={position}
            count={Math.max(2, times.length)}
            numbered
            onPose={choosePosition}
            playing={playing}
            started={once}
            onPlay={() => {
              setPosition(1);
              clock.seek(0);
              setOnce(true);
              setPlaying(true);
            }}
            onToggle={() => setPlaying((p) => !p)}
          />
        ) : (
          <PlayerControls
            playing={playing}
            onToggle={() => setPlaying((p) => !p)}
            onRestart={() => {
              clock.seek(0);
              setPlaying(true);
            }}
            speed={speed}
            onSpeed={setSpeed}
          />
        )}
      </div>
      {map?.mode === 'highlight' && muscles ? (
        <div className="exec-muscles">
          <PhaseMiniMap primary={muscles.primary} secondary={muscles.secondary} intensity={intensity} />
          <div>
            <ul className="mm-legend" aria-hidden="true">
              <li>
                <Swatch kind="primary" />
                {t('ficha.map.legend.primary')}
              </li>
              {hasSecondary ? (
                <li>
                  <Swatch kind="secondary" />
                  {t('ficha.map.legend.secondary')}
                </li>
              ) : null}
            </ul>
            <div className="mm-list">
              <p>{t('ficha.muscles.primary', { principal: muscleLabel(muscles.primary) })}</p>
              <p>{secondaries.length === 0 ? t('ficha.muscles.secondary.none') : t('ficha.muscles.secondary', { secundarios: joinList(secondaries.map(muscleLabel)), n: secondaries.length })}</p>
            </div>
          </div>
        </div>
      ) : null}
      <AnimationCredit author={anim.author} />
      {showNotice ? <OrientativeNotice /> : null}
    </div>
  );
}
