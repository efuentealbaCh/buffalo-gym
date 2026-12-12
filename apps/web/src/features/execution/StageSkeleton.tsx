/** Esqueleto del escenario con su texto (`role="status"`); con movimiento reducido queda fijo (CSS global). */
export function StageSkeleton({ text }: { text: string }) {
  return (
    <div className="exec-skel skel" role="status">
      <span className="sm">{text}</span>
    </div>
  );
}
