import { type ExerciseMap, type Muscle, type MapView, exerciseMap, regionLevel } from '@app/shared';
import { type ReactElement, useId } from 'react';
import { Notice } from '../../../components/ui/Notice.tsx';
import { t } from '../../../i18n/index.ts';
import type { MessageKey } from '../../../i18n/index.ts';
import backRaw from '../../../assets/muscle-map/back.svg?raw';
import frontRaw from '../../../assets/muscle-map/front.svg?raw';
import { muscleLabel } from '../labels.ts';
import { type SvgNode, parseSvgTree, renderSvgTree } from './svg-tree.ts';

/** Una sola lectura de cada SVG: el recorrido valida la lista blanca y se reutiliza en cada ficha. */
const trees: Partial<Record<MapView, SvgNode>> = {};
export function treeOf(view: MapView): SvgNode {
  trees[view] ??= parseSvgTree(view === 'front' ? frontRaw : backRaw, view === 'front' ? 'f-' : 'p-');
  return trees[view];
}

const GLOSSED = ['hip_flexors', 'brachioradialis', 'soleus'] as const;
const GLOSS_KEY: Record<(typeof GLOSSED)[number], MessageKey> = {
  hip_flexors: 'ficha.gloss.hip_flexors',
  brachioradialis: 'ficha.gloss.brachioradialis',
  soleus: 'ficha.gloss.soleus',
};
const isGlossed = (m: Muscle): m is (typeof GLOSSED)[number] => (GLOSSED as readonly string[]).includes(m);

/** «A», «A y B», «A, B y C». */
function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function hasLevel(map: ExerciseMap, level: 'primary' | 'secondary'): boolean {
  return map.wholeFigure === level || [...Object.values(map.front), ...Object.values(map.back)].includes(level);
}

/** Muestra de la leyenda. La trama lleva un id propio por instancia (con varias leyendas en la página, `url()` tomaría la primera). */
export function Swatch({ kind }: { kind: 'primary' | 'secondary' }) {
  const hatchId = `mm-sw-${useId().replace(/:/gu, '')}`;
  return (
    <svg className="mm-sw" viewBox="0 0 28 16" aria-hidden="true" focusable="false">
      {kind === 'secondary' ? (
        <defs>
          <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect className="ph" width="6" height="6" />
            <rect className="pl" width="2.4" height="6" />
          </pattern>
        </defs>
      ) : null}
      {kind === 'primary' ? <rect className="sw-p" x="1" y="1" width="26" height="14" rx="3" /> : <rect className="sw-s" fill={`url(#${hatchId})`} x="1" y="1" width="26" height="14" rx="3" />}
    </svg>
  );
}

/**
 * Mapa muscular de la ficha (HU-22, HU-23, ADR 0014 D3): vista frontal y posterior, leyenda y lista de texto.
 * Los dibujos van ocultos a lectores; la lista visible es la única fuente accesible y lleva un solo nombre (CA-93).
 */
export function MuscleMap({ exerciseName, primary, secondary }: { exerciseName: string; primary: Muscle; secondary: readonly Muscle[] }): ReactElement {
  const titleId = useId();
  const secondaries = [...new Set(secondary)].filter((m) => m !== primary);
  const map = exerciseMap(primary, secondaries);
  const drawable = map.mode === 'highlight';
  const principal = muscleLabel(primary);
  const secundarios = joinList(secondaries.map(muscleLabel));

  const name = !drawable
    ? undefined
    : secondaries.length === 0
      ? t('ficha.map.a11y.name.noSecondary', { ejercicio: exerciseName, principal })
      : t(secondaries.length === 1 ? 'ficha.map.a11y.name.one' : 'ficha.map.a11y.name', { ejercicio: exerciseName, principal, secundarios });

  const lines = (
    <>
      <p>{t('ficha.muscles.primary', { principal })}</p>
      <p>{secondaries.length === 0 ? t('ficha.muscles.secondary.none') : t('ficha.muscles.secondary', { secundarios, n: secondaries.length })}</p>
    </>
  );
  const glossed = [primary, ...secondaries].filter(isGlossed);

  return (
    <section className="card" aria-labelledby={titleId}>
      <h2 className="h-s" id={titleId}>
        {t('ficha.map.title')}
      </h2>
      {drawable ? (
        <div aria-hidden="true">
          <ul className="mm-legend" style={{ marginTop: 'var(--s3)' }}>
            <li>
              <Swatch kind="primary" />
              {t('ficha.map.legend.primary')}
            </li>
            {hasLevel(map, 'secondary') ? (
              <li>
                <Swatch kind="secondary" />
                {t('ficha.map.legend.secondary')}
              </li>
            ) : null}
          </ul>
          <div className="mm-views">
            {(['front', 'back'] as const).map((view) => (
              <figure key={view} className="mm-view">
                <figcaption>{t(view === 'front' ? 'ficha.map.view.front' : 'ficha.map.view.back')}</figcaption>
                {renderSvgTree(treeOf(view), (region) => regionLevel(map, view, region))}
              </figure>
            ))}
          </div>
        </div>
      ) : (
        <Notice title={t('ficha.undrawable.title')}>
          <p>{t('ficha.undrawable.body', { principal: lowerFirst(principal) })}</p>
        </Notice>
      )}
      {drawable ? (
        <div className="mm-list" role="img" aria-label={name}>
          {lines}
        </div>
      ) : (
        <div className="mm-list">{lines}</div>
      )}
      <div className="mm-notes">
        {primary === 'core' ? <p>{t('ficha.core.note')}</p> : null}
        {primary === 'full_body' ? <p>{t('ficha.fullBody.note')}</p> : null}
        {map.deepMuscles.length > 0 ? <p>{t('ficha.muscles.deep')}</p> : null}
        {glossed.map((m) => (
          <p key={m}>{t(GLOSS_KEY[m])}</p>
        ))}
      </div>
    </section>
  );
}
