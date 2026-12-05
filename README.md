# Rutina Gym — Control Diario de Entrenamiento (PWA)

Aplicación web mobile-first (**React 19 + TypeScript + Vite 8 + Tailwind CSS v4**) para el control diario de rutina de gimnasio con **soporte multi-perfil (2 usuarios)**, seguimiento de cargas, sobrecarga progresiva inteligente, gasto calórico, mapa muscular anatómico, calendario de consistencia y dinámicas en pareja. Funciona **100% sin backend propio** mediante `localStorage`, caché offline con Service Worker y sincronización segura usando un **GitHub Gist como base de datos**.

---

## Funcionalidades principales

### 1. Selección permanente en primer uso (`Hendrick` y `Ariana`) y navegación semanal
- **Elección única al iniciar:** la primera vez que se abre la app en un navegador/teléfono, solicita elegir si el dispositivo pertenece a **Hendrick** o **Ariana**. Esa selección se guarda en `localStorage` (`rutina_gym_active_profile_v1`) y puede revertirse desde `Menú → Ajustes` si se eligió por error.
  - **`perfil-1` · Hendrick:** rutina equilibrada en 3 días de fuerza con compuestos pesados primero y aislados al cierre (Torso pesado, Pierna y Core guiados, Full Body con `Hack Squat` y `Dumbbell Incline Row`) más 2 días de Cardio Zona 2.
  - **`perfil-2` · Ariana:** rutina dedicada con compuestos pesados primero (Pierna A con `Barbell Hip Thrust` y `Leg Press`, Torso Completo con `Dumbbell Shoulder Press`, Pierna B y Torso con `RDL` con mancuernas, `Dumbbell Rear Lunge`, `Dumbbell Incline Row` y `Machine Bench Press`), Cardio Zona 2 de 35–45 min y bloque opcional de cardio post-pesas de 20–25 min en Martes, Jueves y Sábado.
- **Navegación superior minimalista:** barra superior limpia con título, pulso silencioso cuando tu pareja entrenó hoy (con acceso directo a `Comparar`), selector de los 7 días de la semana e ícono de menú (en el menú se muestra el saludo `Hola, Hendrick` / `Hola, Ariana` y la semana actual).
- **Detección automática de día y reinicio semanal ISO:** abre directamente la rutina del día actual, actualiza al pasar la medianoche y limpia automáticamente los checks semanales al iniciar una nueva semana ISO (`rutina_gym_<perfil>_progress_week_v1`), conservando intactos el historial, notas, peso y medidas.
- **Detección automática de semana por perfil (inicio en Semana 1):** inicia en **Semana 1 — Readaptación (2 series)** desde la fecha de primer uso en `localStorage`, avanzando automáticamente a **Semana 3+ — Completa (3 series)** al cumplirse las dos primeras semanas (calibración manual disponible en `Menú → Ajustes`).

### 2. Rutina diaria, calentamiento, series flexibles y cronómetros
- **Calentamiento previo, enfriamiento y cardio con ejemplos en GIF:** recordatorio colapsable al inicio de cada día de fuerza (`10–15 min`, adaptado en `Perfil 2` para piernas frente a torso) con pestañas GIF interactivas y ampliación por movimiento, bloques de **Cardio continuo** y **Enfriamiento** en Zona 2 con ejemplos en GIF, y sección colapsable de **Enfriamiento y estiramientos finales** al término de las jornadas de fuerza.
- **Cardio post-pesas opcional (`Perfil 2`):** bloque independiente al final de Martes, Jueves y Sábado (`20–25 min` en Zona 2) con ejemplos en GIF opcionales que se guarda en el historial (`postCardioDone`) y suma su gasto calórico estimado.
- **Series dinámicas y aproximación (`W`):** permite agregar series de trabajo (`+ Serie` / `- Serie`) y series de aproximación (`+ Aproximación W` / `- W`). Las series `W` quedan excluidas del volumen efectivo, PRs y motor de sobrecarga progresiva.
- **Palomeo de series, sustitución y personalización ligera:**
  - Al completar todas las series objetivo, el ejercicio pasa a estado visual verde y puede colapsarse (o auto-colapsarse si se activa en `Ajustes`).
  - **Sustituir por hoy por máquina ocupada:** menú rápido con alternativas biomecánicas ya cacheadas offline que mantienen el historial independiente por ejercicio.
  - **Personalización ligera (`Ajustar`):** permite adaptar series base y descanso (`60s`, `90s`, `2:00 min`, `2:30 min`) por ejercicio.
- **Calculadora rápida de discos (`Discos`):** calcula la combinación exacta por lado (en `kg` o `lb`, con selector de barra olímpica, Z, técnica o sin barra para máquinas) desde ejercicios con barra o placas.
- **Guías visuales optimizadas offline:** selector interno `Inicio` (`0.jpg`), `Fin` (`1.jpg` de [`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db)) y `GIF` animado ([`hasaneyldrm/exercises-dataset`](https://github.com/hasaneyldrm/exercises-dataset)) que renderiza únicamente la vista activa para cuidar batería y memoria en móvil, además de modal de zoom.
- **Temporizador de descanso y cronómetro resilientes a segundo plano:** ambos relojes calculan deltas reales mediante marcas de tiempo (`endsAt` y `lastTickAt`), recuperando el tiempo transcurrido al bloquear la pantalla o cambiar de app, separando automáticamente tiempo activo y tiempo en reposo (`dailyTimeMetrics`). En `Ajustes` pueden habilitarse/deshabilitarse el **auto-descanso** al marcar serie y el **auto-inicio del cronómetro**.

### 3. Sobrecarga progresiva con RIR y notas de máquina
- **Registro de carga (`kg`/`lb`) y repeticiones por serie:** al ingresar peso en `S1` se refleja automáticamente en series pendientes; al marcar el check toma el peso/reps sugeridos.
- **Motor de doble progresión (`src/utils/progression.ts`):** evalúa siempre la sesión previa (excluyendo la sesión en curso de hoy y las series `W`) junto al selector opcional de sensación final (`Fácil · RIR 3+`, `Justo · RIR 1–2`, `Al límite · RIR 0`) para sugerir:
  - **Subir repeticiones** cuando aún no alcanzas el tope del rango en todas las series.
  - **Subir carga** (`+2.5 kg` / `+5 lb` en ejercicios `compound`; `+1.5 kg` / `+2.5 lb` en `isolation` según el campo `mechanic` del ejercicio) al completar el techo de repeticiones con margen, o **consolidar** una sesión más si se alcanzó al límite (`RIR 0`).
  - **Descarga sugerida (`-10%`)** ante estancamientos prolongados al límite en 3 sesiones seguidas.
- **Récords personales (`PR`) e historial por ejercicio:** detección en tiempo real del badge `PR` frente a tu histórico previo a hoy y modal de detalle con peso máximo, `1RM` estimado (Epley), gráfico SVG de evolución (`1RM est.` / `Volumen`) y sesiones previas.
- **Notas personales persistentes:** campo por ejercicio (asiento, agarre, ajuste de polea) conservado entre semanas.

### 4. Cálculo calórico activo y en reposo
- **Perfil físico base:** configurado por defecto con **120 kg** / **180 cm** (`perfil-1`) y **65 kg** / **165 cm** (`perfil-2`), editables en `Menú → Peso`, escalando el gasto proporcionalmente a la masa corporal movida.
- **Tiempo activo (`src/utils/calories.ts`):** sincronizado con el cronómetro diario (o editable manualmente) aplicando valores MET de fuerza (`~5.5–6.3`), Cardio Zona 2 (`~6.3`) y bloque post-pesas opcional (`22 min` en Zona 2).
- **Calorías en reposo hasta el próximo entrenamiento:** estima el metabolismo basal con la ecuación clínica **Mifflin-St Jeor** (`10 × kg + 6.25 × cm - 5 × edad + s`) multiplicado por las horas hasta la siguiente sesión activa de la rutina.

### 5. Mapa corporal anatómico y experiencia en pareja (`Menú → Cuerpo` y `Menú → Comparar`)
- **Cuerpo humano completo (Frontal y Posterior):** construido con `react-body-highlighter`, pondera músculos primarios (`1.0`) y secundarios (`0.5`) en ventanas de tiempo (`Hoy`, `Semana`, `30 días`, `Total`) usando siempre el día actual real sin doble conteo de fatiga.
- **Modo Recuperación %:** estima el porcentaje de recuperación por grupo muscular según las horas transcurridas desde el último estímulo y volumen trabajado.
- **Series efectivas semanales:** barras comparativas por grupo muscular frente a rangos de hipertrofia recomendados.
- **Comparativa y conexión Hendrick vs. Ariana (`Menú → Comparar`):**
  - **Hoy en pareja y Racha juntos (Duo Streak):** muestra qué rutina le toca a cada uno hoy, si ya entrenó y cuántas semanas consecutivas han cumplido ambos su meta semanal.
  - **Ánimo en 1 toque:** envía reacciones rápidas o una nota corta que aparece en la app de tu pareja al sincronizar su Gist.
  - **Comparativa justa:** además de sesiones, tiempo activo, volumen total y calorías (**Activas** vs. **En reposo** a 7 días), compara **% de meta semanal**, **volumen relativo al peso corporal (`× peso`)** y **PRs superados en la semana**, junto con el mapa anatómico dual lado a lado.

### 6. Calendario de consistencia y resumen post-sesión
- **Calendario mensual (`Menú → Calendario`):** puntos diferenciados para días de **Fuerza** (ámbar), **Cardio** (celeste) y **Descanso / Día libre** (gris), con rachas, comparativa semanal de volumen, marcado de días libres manuales e inspección/eliminación de sesiones.
- **Resumen post-sesión (`Ver resumen`):** al registrar series o cardio, la sesión se guarda automáticamente y el botón **`Ver resumen`** abre el modal con duración activa/reposo, volumen con delta vs. sesión anterior del mismo día, PRs superados hoy, calorías activas, mini mapa muscular y botón **Compartir resumen** (Web Share API o portapapeles).

### 7. Menú personal, PWA offline, respaldo y GitHub Gist DB
- **Peso corporal, medidas y metas (`Menú → Peso`):** registro histórico de peso por perfil con objetivo, gráfico SVG de tendencia, registro opcional de **medidas corporales en cm** (cintura, cadera, pecho, brazo, muslo), meta semanal de días y conversión automática al cambiar entre `kg` y `lb`.
- **PWA offline silenciosa (`vite-plugin-pwa` + Workbox):** pre-caché automático en segundo plano de los **97 recursos externos únicos** (`54` fotos JPG + `43` GIFs de ejercicios, calentamientos, cardio y enfriamiento) junto con Google Fonts, fuentes locales `Big Shoulders` y el shell de la app. En `Menú → Ajustes` se muestra el estado de caché offline y el instalador PWA (`PwaInstallButton`).
- **Base de datos segura en GitHub Gist (`Menú → Ajustes`):** archivos aislados por usuario (`hendrick.json` para Hendrick y `ariana.json` para Ariana). Cada dispositivo sube **únicamente su propio archivo** para evitar sobrescribir los datos de la pareja, realiza auto-pull silencioso con caché `ETag` (`If-None-Match`) y combina historiales mediante `mergeBackupPayloads` sin perder sesiones locales. Si no hay red, guarda la cola pendiente en `rutina_gym_gist_pending_v1` y reintenta al reconectar.
  > **Nota de seguridad:** evita definir `VITE_GIST_TOKEN` al desplegar en hosting público porque Vite incrusta variables `VITE_*` en el bundle del cliente; en despliegues públicos ingresa el token directamente desde `Menú → Ajustes` en cada teléfono.
- **Pantalla activa (`Wake Lock`) y respaldo `.json` (`Menú → Ajustes`):** medidor de espacio en `localStorage`, exportación e importación completa `.json` (incluyendo métricas diarias de tiempo, personalizaciones, medidas corporales y mensajes de ánimo).
- **Vista Mock de demostración (`/test`):** ruta aislada en memoria (sin lectura ni escritura en `localStorage` ni sincronización Gist) con **Usuario 3** y **Usuario 4** usando las mismas rutinas y **3 meses (13 semanas)** de historial simulado (sesiones, cargas progresivas, peso corporal, medidas y comparativa de pareja).

---

## Esquema en `localStorage` (con migración segura)

Al iniciar, si existen claves previas sin namespace, se migran automáticamente a `perfil-1` (`rutina_gym_perfil-1_*`) para preservar el progreso previo sin pérdida de datos.

| Clave | Contenido |
|---|---|
| `rutina_gym_active_profile_v1` | Perfil fijo elegido al primer uso (`perfil-1` = Hendrick, `perfil-2` = Ariana) |
| `rutina_gym_legacy_migrated_v1` | Bandera de migración retrocompatible completada hacia `perfil-1` |
| `rutina_gym_week1_init_v1` | Bandera de inicialización en Semana 1 para perfiles sin sesiones previas |
| `rutina_gym_dismissed_cheers_v1` | IDs de mensajes de ánimo de la pareja ya descartados en este dispositivo |
| `rutina_gym_gist_sync_v1` | Configuración local de GitHub Gist (`gistId`, `token`, `autoSync`, `lastSyncedAt`, `lastEtag`) |
| `rutina_gym_gist_pending_v1` | Cola pendiente de subida por perfil (`perfil-1` / `perfil-2`) para reintento automático al reconectar |
| `rutina_gym_<perfil>_start_date_v1` | Fecha ISO de inicio del programa por perfil (`Semana 1` por defecto al iniciar) |
| `rutina_gym_<perfil>_progress_v1` | Progreso semanal por perfil (`startedAt`, `warmupDone`, `sets` dinámicos con `isWarmup`, `setCounts`, `efforts`, `swaps`, `cardio`, `collapsed`) |
| `rutina_gym_<perfil>_progress_week_v1` | Clave ISO del lunes de la semana activa en `progress_v1` para reinicio automático semanal |
| `rutina_gym_<perfil>_profile_v1` | Unidad (`kg`/`lb`), objetivo, peso meta, meta semanal, `keepScreenAwake`, preferencias de automatización, edad, altura y sexo |
| `rutina_gym_<perfil>_bodyweight_v1` | Historial cronológico de peso corporal por perfil |
| `rutina_gym_<perfil>_bw_seeded_v1` | Bandera para sembrar `120 kg` iniciales una sola vez en `perfil-1` sin reaparecer si el usuario borra registros |
| `rutina_gym_<perfil>_measurements_v1` | Historial opcional de medidas corporales en centímetros por perfil |
| `rutina_gym_<perfil>_history_v1` | Sesiones guardadas con volumen, ejercicios, esfuerzo, cardio post-pesas, duración activa/reposo, unidad y calorías por perfil |
| `rutina_gym_<perfil>_notes_v1` | Notas persistentes de máquina/ajuste por ejercicio y perfil |
| `rutina_gym_<perfil>_overrides_v1` | Personalizaciones ligeras por ejercicio (series base y descanso) |
| `rutina_gym_<perfil>_rest_days_v1` | Fechas marcadas manualmente como día libre (`YYYY-MM-DD`) por perfil |
| `rutina_gym_<perfil>_dailyTimeMetrics_v1` | Métricas diarias de tiempo activo y tiempo en reposo por fecha y día (`YYYY-MM-DD:dayKey`) |
| `rutina_gym_<perfil>_cheer_v1` | Último mensaje de ánimo enviado por este perfil hacia su pareja |

---

## Comandos

```bash
# Desarrollo local
npm run dev

# Verificación de tipos
npm run typecheck

# Pruebas unitarias de lógica pura (progresión, calorías, analítica, discos, almacenamiento)
npm test

# Verificación de tipos y build de producción + PWA
npm run build

# Servir build de producción con Service Worker activo
npm run preview -- --host --port 5173
```
