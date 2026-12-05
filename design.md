# Sistema de Diseño — Rutina Gym ("Silencio Mineral")

**Rutina Gym** adopta la filosofía visual **"Silencio Mineral"**: un único lienzo continuo de papel mineral neutro (`#F8F8F6`) estructurado como libreta técnica de entrenamiento. Cero tarjetas flotantes, cero bloques grises contenedores detrás de métricas o textos simples, y cero bordes decorativos; la jerarquía nace del contraste tipográfico (`Big Shoulders` + `Instrument Sans` + `JetBrains Mono`), el espacio negativo y reglas hairline de `1px`.

---

## Filosofía Visual (`canvas-design`)

La interfaz parte de la disciplina del diseño editorial suizo aplicado a un instrumento deportivo: nada se encierra si puede respirar en el plano abierto. Un entrenamiento no es una colección de widgets SaaS apilados; es una hoja continua de observación física donde el número, la postura y el esfuerzo dominan el espacio sin ruido cromático.

El material es papel mineral mate (`#F8F8F6`) con tinta profunda (`#111315`) y reglas técnicas (`#E2E2DC`) que trazan columnas y secciones con precisión milimétrica. El color nunca rellena cajas detrás de textos informativos: actúa como tinta clínica, punto índice o acento lineal reservado para distinguir fuerza (`#C25E00`), cardio (`#0369A1`) y cumplimiento real (`#15803D`).

La escala tipográfica construye arquitectura sin recuadros. Los índices de ejercicio (`01`, `02`), el cronómetro y las cifras clave se alzan en `Big Shoulders` condensado como anclas espaciales; los pesos y series conservan el rigor monoespaciado tabular de `JetBrains Mono`; las instrucciones biomecánicas viven en `Instrument Sans` directamente sobre el papel.

Cada control interactivo obedece la honestidad táctil del formato libreta: líneas inferiores (`border-b`) para ingresar cargas y repeticiones, pestañas subrayadas en `2px` para alternar vistas y relleno sólido reservado exclusivamente al CTA principal, al día activo y al check completado.

---

## Reglas rápidas de decisión ("Cero Cajas")

| Elemento | Regla obligatoria (Hacer) | Anti-patrón prohibido (Evitar) |
|---|---|---|
| **Lienzo y secciones** | Todo vive directo sobre `#F8F8F6` separado por aire generoso (`py-6` / `space-y-6`) y reglas `border-t border-[#E2E2DC]`. | Tarjetas blancas redondeadas flotantes sobre fondo gris o bloques grises/tintados (`bg-[#F6F7F9]`) detrás de KPIs, gráficos o listas. |
| **Textos simples y avisos** | Mensajes informativos, etiquetas (`Fuerza`, `Hoy`, `PR`, `Sustituto`) y sugerencias de sobrecarga van **directo sobre el papel** con tinta semántica o barra lateral `border-l-2`. | Píldoras o rectángulos con color de fondo (`bg-[#FFFBEB]`, `bg-[#F0FDF4]`, `bg-[#ECEFF3]`) envolviendo 1–2 líneas de texto. |
| **Inputs y formularios** | Estilo libreta `.field-line`: fondo transparente, `border-b border-[#C4C6C0]`, foco `border-b-2` `#111315` y tamaño **`>= 16px`** en móvil. | Inputs en cajas redondeadas grises o blancos con altura o fuente `< 16px`. |
| **Tabs y controles secundarios** | Pestañas con subrayado de `2px`; botones secundarios ghost (`.btn-ghost`, solo texto + ícono, `min-h-[44px]`). | Segmented controls dentro de cajas grises redondeadas o botones secundarios con relleno de caja permanente. |
| **Relleno sólido permitido** | Únicamente en: CTA primario (`#111315`), día activo en `DayNav`, check de serie completada (`#16A34A` / `#C25E00`) e indicador de switch activo. | Usar fondos sólidos o tintados en múltiples botones o badges dentro de una misma fila. |
| **Ergonomía táctil** | Todo control interactivo `>= 44×44px` con `gap-2` (`>= 8px`) mínimo entre targets adyacentes. | Botones apretados (`gap-0` / `gap-1`) o enlaces/botones `< 44px` de alto. |

---

## Tokens de diseño (`src/index.css`)

### Color y material

| Token | Valor | Uso estricto |
|---|---|---|
| `--bg-canvas` | `#F8F8F6` | Lienzo único continuo de toda la app (incluyendo drawer y modales) |
| `--bg-hover` | `#EFEFEA` | Hover táctil sutil en botones ghost y filas interactivas |
| `--divider-hairline` | `#E2E2DC` | Reglas divisorias de `1px` entre secciones, columnas e ítems |
| `--line-field` | `#C4C6C0` | Línea inferior en reposo de inputs `.field-line` |
| `--ink-primary` | `#111315` | Títulos, display numérico, CTAs primarios y texto principal |
| `--ink-secondary` | `#5A606B` | Metadatos, etiquetas de campo y descripciones (`>= 5.8:1` sobre `#F8F8F6`) |
| `--ink-muted` | `#757A84` | Estados deshabilitados o auxiliares no críticos |
| `--accent-strength` | `#C25E00` | Tinta, punto y acento lineal para Fuerza y aproximación (`W`) |
| `--accent-cardio` | `#0369A1` | Tinta, punto y acento lineal para Cardio, reposo y perfil `Ariana` |
| `--accent-done` | `#15803D` | Tinta de estado completado y confirmaciones positivas |
| `--accent-done-solid` | `#16A34A` | Fondo sólido exclusivo del check completado y switch activo |
| `--accent-danger` | `#B91C1C` | Tinta de error, eliminación y confirmaciones destructivas |

### Tipografía y escalas

- **Display atlético (`--font-display`):** `Big Shoulders` (`400` y `700`, empaquetado localmente en `public/fonts/` y precacheado por Workbox). Se usa en índices de ejercicio (`01`..`09` a `32px–36px`), lecturas de cronómetro (`32px`), KPIs numéricos (`28px–36px`) y título principal de onboarding.
- **UI y lectura (`--font-sans`):** `Instrument Sans` para nombres de ejercicio, subtítulos, claves articulares y navegación.
- **Datos tabulares (`--font-mono`):** `JetBrains Mono` con `tabular-nums` en inputs de carga/reps, rangos de descanso, fechas y marcas históricas.
- **Regla móvil:** todo `<input>`, `<select>` y `<textarea>` tiene `font-size >= 16px` para evitar auto-zoom en iOS Safari.

### Excepciones de superficie elevada

Solo 3 elementos pueden proyectar sombra o separar plano sobre el contenido desplazado:
1. Cabecera fija superior (`DayNav` con `bg-[#F8F8F6]/95 backdrop-blur-md border-b border-[#E2E2DC]`).
2. Barra flotante de descanso (`RestTimerBar` con `--shadow-floating` y línea de progreso superior).
3. Overlays modales y drawer (`ProfileMenuDrawer`, `WorkoutSummaryModal`, `PlateCalculatorModal`, `ExerciseHistoryModal`, `ImageZoomModal`) sobre scrim `#111315/45` usando el mismo papel `#F8F8F6` sin tarjetas internas.

---

## Ergonomía, interacción y accesibilidad

- **Cero scroll horizontal:** verificado desde `320px` hasta `1440px` (`min-w-0` en contenedores flex/grid).
- **Movimiento:** feedback táctil `.tactile-btn` (`scale(0.985)` en `:active`) con soporte `@media (prefers-reduced-motion: reduce)`.
- **Foco y teclado:** anillo `:focus-visible` de `2px` en `#111315`; modales y drawer gestionados mediante `useDialogFocus` (`Escape` y retorno de foco al disparador).
- **Iconografía:** únicamente SVG de `lucide-react` con `aria-hidden="true"` junto a texto; prohibido usar emojis como iconos de UI.

---

## Checklist antes de cerrar cambios de UI

- [ ] No existe ninguna tarjeta con borde ni bloque con fondo de color detrás de textos simples, KPIs, gráficos o listas.
- [ ] Todos los inputs usan `.field-line` (`>= 16px` en móvil) y los tabs usan indicador subrayado.
- [ ] Todos los controles interactivos miden `>= 44×44px` con separación `>= 8px` (`gap-2`).
- [ ] Contraste de texto `>= 4.5:1` sobre `#F8F8F6` y cero scroll horizontal en `320px`, `390×844` y `1440×900`.
- [ ] `npm test` y `npm run build` pasan sin errores, con capturas verificadas en móvil y escritorio.
