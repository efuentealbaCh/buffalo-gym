import { type ExerciseMap, type MapView, type Muscle, exerciseMap, regionLevel } from '@app/shared';
import { treeOf } from '../../catalog/muscle-map/MuscleMap.tsx';
import { renderSvgTree } from '../../catalog/muscle-map/svg-tree.ts';

const countPrimary = (map: ExerciseMap, view: MapView): number => Object.values(map[view]).filter((level) => level === 'primary').length;

/** La vista con más regiones principales; la frontal si hay empate o si es cuerpo completo (ADR 0016 D2). */
export function miniMapView(map: ExerciseMap): MapView {
  return countPrimary(map, 'back') > countPrimary(map, 'front') ? 'back' : 'front';
}

/**
 * Mapa muscular compacto de la hoja (ADR 0016 D2): una sola vista, oculta a los lectores. Los músculos salen del catálogo
 * (`exerciseMap`), nunca de la animación; esta solo aporta la fase, que se refleja en `data-intensity`
 * (`strong` en concéntrica e isométrica, `normal` en excéntrica y reposo). La intensidad nunca apaga el resaltado.
 */
export function PhaseMiniMap({ primary, secondary, intensity }: { primary: Muscle; secondary: readonly Muscle[]; intensity: 'strong' | 'normal' }) {
  const map = exerciseMap(primary, secondary.filter((m) => m !== primary));
  if (map.mode !== 'highlight') return null;
  const view = miniMapView(map);
  return (
    <div className="exec-mini" data-intensity={intensity} data-view={view} aria-hidden="true">
      {renderSvgTree(treeOf(view), (region) => regionLevel(map, view, region))}
    </div>
  );
}
