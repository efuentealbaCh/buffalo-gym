// jsdom no implementa scrollTo (el router lo llama al navegar).
window.scrollTo = () => undefined;

// Con varios archivos en paralelo, el primer render carga las rutas por partes y tarda más de 1 s.
import { configure } from '@testing-library/react';
configure({ asyncUtilTimeout: 10_000 });
