# Rutina Gym — Control Diario de Entrenamiento (PWA)

Aplicación web mobile-first (**React 19 + TypeScript + Vite 8 + Tailwind CSS v4**) para el control diario de rutina de gimnasio, seguimiento de cargas, sobrecarga progresiva, gasto calórico, mapa muscular anatómico y calendario de consistencia. Funciona **100% sin backend** mediante `localStorage` y caché offline con Service Worker.

---

## Funcionalidades principales

### 1. Navegación semanal y detección automática
- **Detección del día actual (`new Date().getDay()`):** abre directamente la rutina del día correspondiente y marca `Hoy` en la barra superior (`Lun`, `Mar`, `Mié`, `Jue`, `Vie`, `Sáb`, `Dom`), diferenciando visualmente días de **Fuerza**, **Cardio Zona 2** y **Descanso**.
- **Detección automática de semana:** calcula la semana actual del programa desde `localStorage` (iniciando automáticamente en **Semana 3 — 3 series** por ejercicio, con posibilidad de recalibrar manualmente en `Menú → Ajustes`).

### 2. Rutina diaria, calentamiento y ejecución
- **Calentamiento previo con check persistente:** recordatorio colapsable al inicio de los días de fuerza (`10–15 min`) que puede marcarse como hecho y se limpia al reiniciar el día.
- **Palomeo automático de series:** al completar todas las series activas (`S1`, `S2`, `S3`), el ejercicio se marca como completado, cambia a estado visual verde y permite colapsarse/expandirse con un toque.
- **Guías visuales por ejercicio:** selector interno `Inicio` (`0.jpg`), `Fin` (`1.jpg` de [`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db)) y `GIF` animado ([`hasaneyldrm/exercises-dataset`](https://github.com/hasaneyldrm/exercises-dataset)), además de modal de zoom y fallback offline.
- **Temporizador flotante de descanso:** acceso rápido por ejercicio (`90s` o `2:30 min`) con barra inferior flotante (`-15s`, `+30s`, pausar/reanudar, alerta visual, timbre Web Audio y vibración).

### 3. Sobrecarga progresiva y notas de máquina
- **Registro de carga (`kg`/`lb`) y repeticiones por serie:** al ingresar peso en `S1` se refleja automáticamente en series pendientes; al marcar el check toma el peso/reps sugeridos.
- **Motor de doble progresión (`src/utils/progression.ts`):** analiza tu última sesión guardada para sugerir:
  - **Subir repeticiones** cuando aún no alcanzas el tope del rango en todas las series.
  - **Subir carga** (`+2.5 kg` / `+5 lb` en compuestos; `+1.5 kg` / `+2.5 lb` en aislamiento) al completar el techo de repeticiones en todas las series, con botón **`Aplicar`** de un toque.
- **Récords personales (`PR`) e historial por ejercicio:** modal de detalle con peso máximo, `1RM` estimado (Epley), gráfico SVG de evolución (`1RM est.` / `Volumen`) y sesiones previas.
- **Notas personales persistentes:** campo por ejercicio (asiento, agarre, ajuste de polea) conservado entre semanas.

### 4. Cálculo calórico activo y en reposo
- **Perfil físico base:** configurado por defecto con **120 kg** de peso inicial y **180 cm** de estatura (editables en `Menú → Peso`), escalando el gasto proporcionalmente a la masa corporal movida.
- **Tiempo activo (`src/utils/calories.ts`):** mide automáticamente la duración desde el primer check del día (editable en minutos) aplicando valores MET de fuerza (`~5.5–6.3`) o Cardio Zona 2 (`~6.3`) según tu peso corporal más reciente.
- **Calorías en reposo hasta el próximo entrenamiento:** estima el metabolismo basal con la ecuación clínica **Mifflin-St Jeor** (`10 × kg + 6.25 × cm - 5 × edad + s`, validada en adultos de mayor peso corporal) multiplicado por las horas hasta la siguiente sesión activa de la rutina.
- **Resumen semanal:** acumulado semanal de calorías activas, calorías en reposo (7 días) y total estimado.

### 5. Mapa corporal anatómico y series por músculo
- **Cuerpo humano completo (Frontal y Posterior):** construido con `react-body-highlighter`, pondera músculos primarios (`1.0`) y secundarios (`0.5`) en ventanas de tiempo (`Hoy`, `Semana`, `30 días`, `Total`).
- **Modo Recuperación %:** estima el porcentaje de recuperación por grupo muscular según las horas transcurridas desde el último estímulo y volumen trabajado.
- **Series efectivas semanales:** barras comparativas por grupo muscular frente a rangos de hipertrofia recomendados.

### 6. Calendario de consistencia y reporte post-sesión
- **Calendario mensual (`Menú → Calendario`):** sustituye la lista plana de sesiones mostrando puntos diferenciados para días de **Fuerza** (ámbar), **Cardio** (celeste) y **Descanso / Día libre** (gris), junto con rachas y comparativa de volumen semanal. Permite marcar días libres manuales e inspeccionar o eliminar sesiones por fecha.
- **Reporte al guardar sesión:** al pulsar **`Guardar sesión`**, muestra resumen de duración, volumen, calorías activas y mini mapa muscular del día.

### 7. Menú personal, PWA offline y respaldo
- **Peso corporal y metas (`Menú → Peso`):** registro histórico con fecha/nota, objetivo de peso, gráfico SVG de tendencia y meta semanal de días entrenados.
- **PWA instalable y 100% offline (`vite-plugin-pwa` + Workbox):** botón visible **`Instalar app`** en la barra superior y pre-caché automático de los **72 recursos externos** (`48` fotos JPG + `24` GIFs) junto con Google Fonts y el shell de la app.
- **Pantalla activa (`Wake Lock`) y respaldo `.json` (`Menú → Ajustes`):** medidor de espacio en `localStorage`, exportación e importación completa de datos en `.json`.

---

## Esquema en `localStorage`

| Clave | Contenido |
|---|---|
| `rutina_gym_start_date_v1` | Fecha ISO de inicio para cálculo automático de semana (`Semana 3` por defecto al iniciar) |
| `rutina_gym_progress_v1` | Progreso diario (`startedAt`, `warmupDone`, `sets` con `done/weight/reps`, `cardio`, `collapsed`) |
| `rutina_gym_profile_v1` | Unidad (`kg`/`lb`), objetivo, peso meta, meta semanal, `keepScreenAwake`, edad, altura y sexo |
| `rutina_gym_bodyweight_v1` | Historial cronológico de peso corporal |
| `rutina_gym_history_v1` | Sesiones guardadas con volumen, ejercicios, duración y calorías |
| `rutina_gym_notes_v1` | Notas persistentes de máquina/ajuste por ejercicio |
| `rutina_gym_rest_days_v1` | Fechas marcadas manualmente como día libre (`YYYY-MM-DD`) |

---

## Comandos

```bash
# Desarrollo local
npm run dev

# Verificación de tipos y build de producción + PWA
npm run build

# Servir build de producción con Service Worker activo
npm run preview -- --host --port 5173
```
