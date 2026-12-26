import { type ReactElement, type Ref, createElement } from 'react';
import { type Camera, type ElementSpec, type Layer, SHAPES, type ShapeId, flatItems, hatchOf } from './figure.ts';

/** Atributos SVG con guion que React escribe en camelCase. */
const REACT_NAMES: Record<string, string> = { 'stroke-width': 'strokeWidth' };

/**
 * Un elemento por especificación. Los que llevan atributos (los que el reproductor puede reescribir) llevan su clave estable
 * en `data-k`. Las siluetas van una vez en `<defs>` con el prefijo de la instancia y se reutilizan con `<use>`.
 */
function renderSpec(item: ElementSpec, prefix: string, hatchId: string): ReactElement {
  const props: Record<string, string> = { key: item.key };
  if (item.className) props.className = item.className;
  if (Object.keys(item.attrs).length) props['data-k'] = item.key;
  for (const [name, value] of Object.entries(item.attrs)) props[REACT_NAMES[name] ?? name] = value;
  if (item.ref) props.href = `#${prefix}${item.ref}`;
  if (item.clip) props.clipPath = `url(#${prefix}c-${item.clip})`;
  if (item.hatch) props.fill = `url(#${hatchId})`;
  return createElement(item.tag, props, ...(item.children ?? []).map((c) => renderSpec(c, prefix, hatchId)));
}

interface Props {
  camera: Camera;
  layers: readonly Layer[];
  /** Id único por instancia (la trama del músculo secundario; también prefija las siluetas y los recortes). */
  hatchId: string;
  /** `strong` o `normal`: lo cambia el reproductor al pasar de fase (ADR 0016 D2). */
  intensity?: 'strong' | 'normal';
  svgRef?: Ref<SVGSVGElement>;
}

/**
 * Dibuja una figura (ADR 0016 D2; figura-v2). Sin `fill`/`stroke` en atributos ni `style` en línea (CSP): el color sale de
 * las clases `an-*` y de los tokens `--an-*`. Va oculto a los lectores: el nombre accesible lo pone el escenario.
 */
export function FigureSvg({ camera, layers, hatchId, intensity = 'strong', svgRef }: Props) {
  const prefix = `${hatchId}-`;
  const items = flatItems(layers);
  const hatch = hatchOf(camera);
  const shapes = new Set<ShapeId>();
  const clips = new Set<ShapeId>();
  for (const item of items) {
    if (item.ref) shapes.add(item.ref);
    if (item.clip) {
      shapes.add(item.clip);
      clips.add(item.clip);
    }
  }
  return (
    <svg ref={svgRef} className="an" viewBox={camera.viewBox} data-intensity={intensity} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={hatchId} width={hatch.period} height={hatch.period} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect className="an-ph" width={hatch.stripe} height={hatch.period} />
        </pattern>
        {[...shapes].sort().map((id) => (
          <path key={id} id={`${prefix}${id}`} d={SHAPES[id]} />
        ))}
        {[...clips].sort().map((id) => (
          <clipPath key={`c-${id}`} id={`${prefix}c-${id}`}>
            <use href={`#${prefix}${id}`} />
          </clipPath>
        ))}
      </defs>
      <line className="an-floor" x1={camera.x + camera.size * 0.03} y1={camera.floorY} x2={camera.x + camera.size * 0.97} y2={camera.floorY} />
      {layers.map((layer) => (
        <g key={layer.id} data-layer={layer.id} {...(layer.className ? { className: layer.className } : {})}>
          {layer.items.map((item) => renderSpec(item, prefix, hatchId))}
        </g>
      ))}
    </svg>
  );
}

/** Índice clave → elemento de un SVG ya montado. */
export function indexFigure(svg: SVGSVGElement): Map<string, Element> {
  const map = new Map<string, Element>();
  for (const el of Array.from(svg.querySelectorAll('[data-k]'))) map.set(el.getAttribute('data-k') ?? '', el);
  return map;
}

/** Escribe los atributos de un cuadro en los elementos del SVG; solo toca lo que cambió. No vuelve a renderizar React. */
export function applyLayers(index: ReadonlyMap<string, Element>, layers: readonly Layer[]): void {
  for (const item of flatItems(layers)) {
    const el = index.get(item.key);
    if (!el) continue;
    for (const [name, value] of Object.entries(item.attrs)) {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    }
  }
}
