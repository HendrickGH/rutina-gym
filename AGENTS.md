# AGENTS.md — Reglas del repositorio

Este repositorio contiene la aplicación PWA mobile-first **Rutina Gym** (`React + TypeScript + Vite + Tailwind CSS v4`).

## Regla obligatoria de documentación viva

- **Siempre que se agregue, modifique o elimine una funcionalidad, esquema de `localStorage`, cálculo o flujo principal de la interfaz, se debe actualizar `README.md` dentro del mismo cambio.**
- No se considera completo un cambio funcional si `README.md` queda desactualizado respecto al comportamiento real de la aplicación.

## Convenciones técnicas

- **Diseño UI:** seguir estrictamente las reglas y tokens definidos en [design.md](./design.md) (filosofía *Silencio Mineral*: lienzo único `#F8F8F6`, cero tarjetas ni cajas con color de fondo detrás de textos o métricas, inputs estilo libreta `.field-line` `>= 16px`, tipografía `Big Shoulders` + `Instrument Sans` + `JetBrains Mono`, objetivos táctiles `>= 44px` con separación `>= 8px` y cero desbordamiento horizontal desde `320px`).
- **Sin backend:** toda persistencia se gestiona localmente en `src/utils/storage.ts` y debe mantenerse compatible con versiones previas de `localStorage` y con el formato de respaldo `.json` (`createFullBackupPayload` / `parseAndValidateBackup`).
- **PWA Offline:** cualquier recurso externo o fuente local nueva debe ser cacheado en Workbox (`vite.config.ts`) o incluido en `src/utils/offlineCache.ts`.
- **Verificación:** antes de dar por cerrada cualquier modificación, ejecutar `npm run build` (`tsc --noEmit && vite build`) y validar las vistas afectadas en navegador móvil (`390×844`) y escritorio (`1440×900`).
- **Commits atómicos:** todo cambio realizado debe seguir las reglas de commits atómicos definidas en [commits.md](./commits.md).
