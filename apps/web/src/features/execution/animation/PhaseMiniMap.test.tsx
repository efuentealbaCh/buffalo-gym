import { exerciseMap } from '@app/shared';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhaseMiniMap, miniMapView } from './PhaseMiniMap.tsx';

describe('PhaseMiniMap', () => {
  it('muestra una sola vista: la posterior si tiene más regiones principales', () => {
    expect(miniMapView(exerciseMap('lats', []))).toBe('back');
    expect(miniMapView(exerciseMap('quadriceps', []))).toBe('front');
    expect(miniMapView(exerciseMap('full_body', []))).toBe('front');
  });

  it('está oculto a los lectores y lleva la intensidad de la fase', () => {
    const { container, rerender } = render(<PhaseMiniMap primary="quadriceps" secondary={['glutes']} intensity="strong" />);
    const root = container.firstElementChild!;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.getAttribute('data-intensity')).toBe('strong');
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    rerender(<PhaseMiniMap primary="quadriceps" secondary={['glutes']} intensity="normal" />);
    expect(container.firstElementChild!.getAttribute('data-intensity')).toBe('normal');
  });

  it('resalta la región principal y la secundaria visibles en esa vista; nunca se apaga con la intensidad normal', () => {
    const { container } = render(<PhaseMiniMap primary="quadriceps" secondary={['tibialis_anterior']} intensity="normal" />);
    expect(container.querySelector('[data-region="quadriceps"]')?.getAttribute('data-state')).toBe('primary');
    expect(container.querySelector('[data-region="tibialis"]')?.getAttribute('data-state')).toBe('secondary');
  });

  it('un principal no dibujable no pinta nada', () => {
    const { container } = render(<PhaseMiniMap primary="cardiovascular" secondary={[]} intensity="strong" />);
    expect(container.firstChild).toBeNull();
  });
});
