---
name: verify-buffalo-gym
description: Verifica cambios en Buffalo Gym con datos aislados, las comprobaciones existentes afectadas y los flujos de usuario relevantes.
---

# Verificar Buffalo Gym

Úsala tras cambiar Buffalo Gym o cuando pidan verificarlo. Lee [el mapa de cobertura](coverage.md), elige las rutas afectadas e informa qué se ejercitó y qué no.

## Identificar el objetivo
Desde la raíz, registra `pwd`, `git rev-parse HEAD` y `git status --short`, y las versiones de las herramientas que necesita la ruta elegida. Antes de ejecutar algo que escribe datos, confirma que el entorno (servicios, puertos, volúmenes, `.env` y revisión) pertenece a este checkout y está aislado de otras personas y de producción. Una URL que responde no lo demuestra. Si no puedes confirmarlo, deja esa ruta como NO VERIFICADO.

## Ejecutar comprobaciones
Ejecuta las comprobaciones más pequeñas que cubran el cambio y el archivo del mapa que corresponda. Comandos desde la raíz: `pnpm check:repo`; `pnpm typecheck`; `pnpm test` (unitarios de shared, api, web y worker); `pnpm test:int` (API con Postgres desechable vía Testcontainers; Docker con `sg docker -c` si hace falta); `pnpm test:e2e` (web contra la API simulada; `E2E_PORT` evita choques de puerto); `pnpm build`; `pnpm smoke:prod` (arranque de producción contra una base desechable). Para una ruta con API real: `pnpm --filter @app/web test:e2e:real`, con puertos aislados (ver la guía de desarrollo). Nunca uses el Postgres del puerto 5432.

## Evidencia y limpieza
Guarda comandos, resultados, revisión y destino fuera del repositorio. Informa VERIFICADO, NO VERIFICADO o INCONCLUSO por cada ruta elegida. Cierra solo lo que arrancaste y conserva la evidencia.
