import { type ReactElement, createElement } from 'react';
import type { HighlightLevel } from '@app/shared';

/**
 * Lee el SVG propio del mapa (ADR 0014, D3) y lo vuelve elementos de React con lista blanca: sin `innerHTML`.
 * Lanza si el archivo trae algo fuera de la lista; en la práctica eso es un fallo de prueba o de desarrollo.
 */
export interface SvgNode {
  tag: string;
  attrs: Record<string, string>;
  children: SvgNode[];
}

const ELEMENTS = new Set(['svg', 'title', 'style', 'defs', 'pattern', 'g', 'path', 'ellipse', 'circle', 'rect', 'polygon', 'polyline', 'line', 'use']);
const ATTRIBUTES = new Set([
  'xmlns', 'viewBox', 'width', 'height', 'class', 'id', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'points', 'transform', 'patternUnits', 'patternTransform', 'href', 'data-region', 'aria-hidden', 'focusable',
]);
/** `style` y `title` se leen (y se validan) pero no se renderizan: la CSP bloquea el `<style>` en línea. */
const NOT_RENDERED = new Set(['style', 'title']);

const fail = (reason: string): never => {
  throw new Error(`SVG del mapa no válido: ${reason}`);
};

function readNode(element: Element, idPrefix: string, ids: Set<string>, refs: string[]): SvgNode {
  const tag = element.tagName;
  if (!ELEMENTS.has(tag)) fail(`elemento <${tag}> no permitido`);
  const attrs: Record<string, string> = {};
  for (const attr of Array.from(element.attributes)) {
    if (!ATTRIBUTES.has(attr.name)) fail(`atributo ${attr.name} no permitido en <${tag}>`);
    attrs[attr.name] = attr.value;
    if (attr.name === 'id') {
      if (!attr.value.startsWith(idPrefix)) fail(`el id ${attr.value} debe empezar por ${idPrefix}`);
      if (ids.has(attr.value)) fail(`id repetido ${attr.value}`);
      ids.add(attr.value);
    }
    if (attr.name === 'href') {
      if (!/^#[\w-]+$/u.test(attr.value)) fail(`href ${attr.value} no es una referencia local`);
      refs.push(attr.value.slice(1));
    }
  }
  const children: SvgNode[] = [];
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 1) children.push(readNode(child as Element, idPrefix, ids, refs));
    else if (child.nodeType === 3 || child.nodeType === 4) {
      if (!NOT_RENDERED.has(tag) && (child.textContent ?? '').trim() !== '') fail(`texto suelto dentro de <${tag}>`);
    }
  }
  return { tag, attrs, children };
}

/** `idPrefix`: `f-` en la vista frontal y `p-` en la posterior (conviven en el mismo documento). */
export function parseSvgTree(raw: string, idPrefix: string): SvgNode {
  const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
  if (doc.getElementsByTagName('parsererror').length > 0) fail('XML mal formado');
  const root = doc.documentElement;
  if (root.tagName !== 'svg') fail('la raíz debe ser <svg>');
  const ids = new Set<string>();
  const refs: string[] = [];
  const tree = readNode(root, idPrefix, ids, refs);
  for (const ref of refs) if (!ids.has(ref)) fail(`href a un id inexistente (#${ref})`);
  return tree;
}

/** Ids de `data-region` del dibujo. */
export function regionsOf(node: SvgNode): Set<string> {
  const found = new Set<string>();
  const walk = (n: SvgNode) => {
    const region = n.attrs['data-region'];
    if (region) found.add(region);
    n.children.forEach(walk);
  };
  walk(node);
  return found;
}

function toProps(node: SvgNode, key?: number): Record<string, string | number> {
  const props: Record<string, string | number> = {};
  if (key !== undefined) props.key = key;
  for (const [name, value] of Object.entries(node.attrs)) {
    if (name === 'xmlns') continue;
    props[name === 'class' ? 'className' : name] = value;
  }
  return props;
}

/** Cada `<g data-region>` resaltado recibe `data-state`; lo que no lleva `data-region` (silueta, contorno) nunca. */
export function renderSvgTree(tree: SvgNode, levelOf: (region: string) => HighlightLevel | null): ReactElement {
  const build = (node: SvgNode, key?: number): ReactElement => {
    const props = toProps(node, key);
    const region = node.attrs['data-region'];
    const level = region ? levelOf(region) : null;
    if (level) props['data-state'] = level;
    const children = node.children.filter((c) => !NOT_RENDERED.has(c.tag)).map((c, i) => build(c, i));
    return createElement(node.tag, props, ...children);
  };
  return build(tree);
}
