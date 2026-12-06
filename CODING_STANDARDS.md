# Estándares de código

Guían los cambios y las revisiones en Buffalo Gym. Aplícalos al comportamiento que cambias y conserva los contratos y datos existentes. El vocabulario está en [GLOSSARY.md](GLOSSARY.md).

> Propuesta inicial: pendiente de confirmar (ver [observaciones pendientes](docs/pending.md)).

- Cada regla de negocio tiene un único lugar autoritativo en el servidor. Los clientes solo presentan las acciones disponibles.
- Lecturas, decisiones y escrituras que dependen entre sí son atómicas; conserva los límites de transacción existentes.
- Los tipos conservan el significado de estados y errores entre capas; valida los datos externos en vez de forzar tipos. Usa códigos de error estables para los clientes y mensajes controlados para las personas, sin exponer detalles internos.
- Los nombres siguen el glosario y los contratos existentes; cambiar un modelo interno no rompe datos guardados, rutas públicas ni consumidores.
- Extrae lógica compartida solo cuando los consumidores tienen la misma responsabilidad; evita abstracciones que solo mueven código.
- Prueba el comportamiento relevante a través del flujo afectado, incluidas denegaciones de acceso, reintentos y concurrencia cuando afectan al resultado.
