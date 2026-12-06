/** Logo C «Cuernos-barra», con su cuadrado carbón en ambos temas (sistema de diseño §9). */
export function Logo({ size = 40, label = 'Buffalo Gym' }: { size?: number; label?: string | null }) {
  return <img className="logo" src="/favicon.svg" width={size} height={size} alt={label ?? ''} />;
}
