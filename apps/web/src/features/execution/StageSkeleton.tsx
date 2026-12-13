/** Esqueleto visual del escenario con su texto; con movimiento reducido queda fijo (CSS global). No lleva rol: lo anuncia `StageStatus`. */
export function StageSkeleton({ text }: { text: string }) {
  return (
    <div className="exec-skel skel" aria-hidden="true">
      <span className="sm">{text}</span>
    </div>
  );
}

/**
 * Región de estado del escenario. Va como hermana del `role="img"` (dentro de una imagen sus hijos son presentacionales y
 * no se anunciarían) y siempre montada: un texto solo se anuncia si la región ya estaba en la página (4.1.3).
 */
export function StageStatus({ text }: { text: string }) {
  return (
    <div role="status" className="sr-only">
      {text}
    </div>
  );
}
