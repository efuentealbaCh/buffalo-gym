// jsdom no implementa scrollTo (el router lo llama al navegar).
window.scrollTo = () => undefined;
