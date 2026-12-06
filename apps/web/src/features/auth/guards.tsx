import { useLocation, useNavigate } from '@tanstack/react-router';
import { type ReactNode, useEffect } from 'react';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { useSession } from './session.tsx';

function Splash() {
  return (
    <div className="screen-pad">
      <SkeletonList rows={3} height={64} />
    </div>
  );
}

type Target = '/' | '/ingresar' | '/cambiar-clave' | '/legal/aceptar';

/**
 * Redirige una sola vez. Mientras el router resuelve la ruta nueva, el componente viejo sigue montado
 * con la ruta nueva en `pathname`: por eso no se usa `<Navigate>` (repetía la navegación en bucle).
 */
function RedirectTo({ to }: { to: Target }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname !== to) void navigate({ to, replace: true });
  }, [pathname, to, navigate]);
  return <Splash />;
}

/** Pantallas públicas (ingreso, registro): quien ya tiene sesión va a Hoy. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const session = useSession();
  if (session.status === 'loading') return <Splash />;
  if (session.status === 'authenticated') return <RedirectTo to="/" />;
  return <>{children}</>;
}

/**
 * Pantallas con sesión. `gate` = la pantalla que bloquea al resto (cambiar contraseña, aceptar versión legal):
 * mientras haya una pendiente, solo se puede estar en ella.
 */
export function RequireAuth({ children, gate }: { children: ReactNode; gate?: '/cambiar-clave' | '/legal/aceptar' }) {
  const session = useSession();
  const { pathname } = useLocation();
  if (session.status === 'loading') return <Splash />;
  if (session.status === 'anonymous') return <RedirectTo to="/ingresar" />;
  if (session.user?.mustChangePassword && gate !== '/cambiar-clave') return <RedirectTo to="/cambiar-clave" />;
  if (!session.user?.mustChangePassword && gate === '/cambiar-clave') return <RedirectTo to="/" />;
  if (session.legal?.pending && !session.user?.mustChangePassword && gate !== '/legal/aceptar' && pathname !== '/legal/aceptar') {
    return <RedirectTo to="/legal/aceptar" />;
  }
  if (!session.legal?.pending && gate === '/legal/aceptar') return <RedirectTo to="/" />;
  return <>{children}</>;
}
