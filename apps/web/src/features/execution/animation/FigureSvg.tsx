import { type ReactElement, type Ref, createElement } from 'react';
import type { Camera, Layer } from './figure.ts';

/** Atributos SVG con guion que React escribe en camelCase. */
const REACT_NAMES: Record<string, string> = { 'stroke-width': 'strokeWidth' };

/** Un elemento por especificación, con su clave estable en `data-k` para que el reproductor lo encuentre sin volver a renderizar. */
function render(layers: readonly Layer[], hatchId: string): ReactElement[] {
  return layers.map((layer) => (
    <g key={layer.id} data-layer={layer.id} {...(layer.className ? { className: layer.className } : {})}>
      {layer.items.map((item) => {
        const props: Record<string, string> = { key: item.key, className: item.className, 'data-k': item.key };
        for (const [name, value] of Object.entries(item.attrs)) props[REACT_NAMES[name] ?? name] = value;
        if (item.className === 'an-m2') props.fill = `url(#${hatchId})`;
        return createElement(item.tag, props);
      })}
    </g>
  ));
}

interface Props {
  camera: Camera;
  layers: readonly Layer[];
  /** Id único por instancia (la trama del músculo secundario). */
  hatchId: string;
  /** `strong` o `normal`: lo cambia el reproductor al pasar de fase (ADR 0016 D2). */
  intensity?: 'strong' | 'normal';
  svgRef?: Ref<SVGSVGElement>;
}

/**
 * Dibuja una figura (ADR 0016 D2). Sin `fill`/`stroke` en atributos ni `style` en línea (CSP): el color sale de las clases
 * `an-*` y de los tokens `--an-*`. Va oculto a los lectores: el nombre accesible lo pone el escenario.
 */
export function FigureSvg({ camera, layers, hatchId, intensity = 'strong', svgRef }: Props) {
  return (
    <svg ref={svgRef} className="an" viewBox={camera.viewBox} data-intensity={intensity} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={hatchId} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect className="an-ph" width="3.6" height="8" />
        </pattern>
      </defs>
      <line className="an-floor" x1={camera.x + camera.size * 0.03} y1={camera.floorY} x2={camera.x + camera.size * 0.97} y2={camera.floorY} />
      {render(layers, hatchId)}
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
  for (const layer of layers) {
    for (const item of layer.items) {
      const el = index.get(item.key);
      if (!el) continue;
      for (const [name, value] of Object.entries(item.attrs)) {
        if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      }
    }
  }
}
