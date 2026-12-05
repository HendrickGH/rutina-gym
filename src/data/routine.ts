import type {
  DayKey,
  DayProgressState,
  DayRoutine,
  WeeklyProgressMap,
} from '../types/routine';

const IMAGE_BASE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

const GIF_BASE_URL =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main';

export function buildExerciseImageUrl(relativePath: string): string {
  return `${IMAGE_BASE_URL}/${relativePath}`;
}

export function buildExerciseGifUrl(relativePath: string): string {
  return `${GIF_BASE_URL}/${relativePath}`;
}

export const STRENGTH_WARMUP_REMINDER =
  '10–15 min: 5 min caminata suave + movilidad de hombros, cadera y rodillas + 2 series ligeras de aproximación en el primer ejercicio';

export const PHASE_CONFIG = {
  readaptation: {
    id: 'readaptation' as const,
    shortLabel: 'Sem 1–2',
    label: 'Semanas 1–2 (Readaptación)',
    setsCount: 2,
    note: '2 series activas · Mantente a 2–3 reps del fallo (RIR 2–3).',
  },
  complete: {
    id: 'complete' as const,
    shortLabel: 'Sem 3+',
    label: 'Semana 3+ (Completa)',
    setsCount: 3,
    note: '3 series activas · Progresión completa de volumen.',
  },
} as const;

const CARDIO_Z2_BLOCKS = [
  {
    id: 'cardio-continuous',
    title: 'Cardio continuo (40–50 min)',
    duration: '40–50 min',
    description:
      'Caminadora inclinada (4.5–5.5 km/h, inclinación 4%–8% sin agarrarse de los barandales), elíptica o bicicleta fija. Ritmo constante donde puedas decir una frase corta sin ahogarte.',
  },
  {
    id: 'cardio-cooldown',
    title: 'Enfriamiento (10 min)',
    duration: '10 min',
    description: 'Estiramientos suaves de tren inferior y espalda.',
  },
];

export const WEEKLY_ROUTINE: DayRoutine[] = [
  {
    key: 'lun',
    jsDay: 1,
    shortLabel: 'Lun',
    fullLabel: 'Lunes',
    category: 'cardio',
    categoryLabel: 'Cardio Zona 2',
    title: 'Cardio Zona 2 (Bajo impacto)',
    subtitle: 'Base aeróbica constante y recuperación activa articular',
    cardioBlocks: CARDIO_Z2_BLOCKS.map((block) => ({
      ...block,
      id: `lun-${block.id}`,
    })),
  },
  {
    key: 'mar',
    jsDay: 2,
    shortLabel: 'Mar',
    fullLabel: 'Martes',
    category: 'strength',
    categoryLabel: 'Fuerza',
    title: 'Torso (Empuje y Jalón A)',
    subtitle: 'Pecho, dorsal, deltoides y brazos',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    exercises: [
      {
        id: 'mar-incline-dumbbell-press',
        dbId: 'Incline_Dumbbell_Press',
        name: 'Incline Dumbbell Press',
        target: 'Pecho superior (clavicular)',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Banco a 30°; codos ligeramente cerrados (~30°), no abiertos en T.',
        images: [
          'Incline_Dumbbell_Press/0.jpg',
          'Incline_Dumbbell_Press/1.jpg',
        ],
        gifPath: 'videos/0314-ns0SIbU.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids', 'triceps'],
      },
      {
        id: 'mar-wide-grip-lat-pulldown',
        dbId: 'Wide-Grip_Lat_Pulldown',
        name: 'Wide-Grip Lat Pulldown',
        target: 'Dorsal ancho y redondo mayor',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Saca el pecho y baja la barra a la clavícula sin balancear el torso.',
        images: [
          'Wide-Grip_Lat_Pulldown/0.jpg',
          'Wide-Grip_Lat_Pulldown/1.jpg',
        ],
        gifPath: 'videos/0150-eYnzaCm.gif',
        primaryMuscles: ['upper-back'],
        secondaryMuscles: ['trapezius', 'biceps', 'back-deltoids'],
      },
      {
        id: 'mar-cable-crossover',
        dbId: 'Cable_Crossover',
        name: 'Cable Crossover',
        target: 'Pecho inferior (costal) y aducción',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Poleas altas, cruza hacia abajo y al centro manteniendo ligera flexión de codos.',
        images: ['Cable_Crossover/0.jpg', 'Cable_Crossover/1.jpg'],
        gifPath: 'videos/1269-UKWTJWR.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids'],
      },
      {
        id: 'mar-seated-cable-rows',
        dbId: 'Seated_Cable_Rows',
        name: 'Seated Cable Rows',
        target: 'Espalda alta (romboides y trapecio medio)',
        reps: '10–12',
        restSeconds: 150,
        cue: 'Torso recto y firme; lleva los codos atrás juntando escápulas.',
        images: ['Seated_Cable_Rows/0.jpg', 'Seated_Cable_Rows/1.jpg'],
        gifPath: 'videos/0180-hvV79Si.gif',
        primaryMuscles: ['upper-back', 'trapezius'],
        secondaryMuscles: ['biceps', 'back-deltoids'],
      },
      {
        id: 'mar-side-lateral-raise',
        dbId: 'Side_Lateral_Raise',
        name: 'Side Lateral Raise',
        target: 'Deltoides lateral',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Sube hasta la altura del hombro inclinando apenas el torso hacia adelante.',
        images: ['Side_Lateral_Raise/0.jpg', 'Side_Lateral_Raise/1.jpg'],
        gifPath: 'videos/0334-DsgkuIt.gif',
        primaryMuscles: ['front-deltoids', 'back-deltoids'],
        secondaryMuscles: ['trapezius'],
      },
      {
        id: 'mar-face-pull',
        dbId: 'Face_Pull',
        name: 'Face Pull',
        target: 'Deltoides posterior y manguito rotador',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Jala la cuerda hacia tu frente separando las manos al final para proteger hombros.',
        images: ['Face_Pull/0.jpg', 'Face_Pull/1.jpg'],
        gifPath: 'videos/0203-wqNPGCg.gif',
        primaryMuscles: ['back-deltoids', 'upper-back'],
        secondaryMuscles: ['trapezius'],
      },
      {
        id: 'mar-incline-dumbbell-curl',
        dbId: 'Incline_Dumbbell_Curl',
        name: 'Incline Dumbbell Curl',
        target: 'Bíceps — cabeza larga',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Banco a 45°; mantén los codos detrás del torso durante todo el recorrido.',
        images: ['Incline_Dumbbell_Curl/0.jpg', 'Incline_Dumbbell_Curl/1.jpg'],
        gifPath: 'videos/0315-F3xgbjF.gif',
        primaryMuscles: ['biceps'],
        secondaryMuscles: ['forearm'],
      },
      {
        id: 'mar-triceps-pushdown',
        dbId: 'Triceps_Pushdown',
        name: 'Triceps Pushdown',
        target: 'Tríceps — cabezas lateral y medial',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Codos pegados a las costillas; extiende sin dejar que los hombros se encorven.',
        images: ['Triceps_Pushdown/0.jpg', 'Triceps_Pushdown/1.jpg'],
        gifPath: 'videos/0241-gAwDzB3.gif',
        primaryMuscles: ['triceps'],
        secondaryMuscles: [],
      },
      {
        id: 'mar-hammer-curls',
        dbId: 'Hammer_Curls',
        name: 'Hammer Curls',
        target: 'Braquial y antebrazo (braquiorradial)',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Agarre neutro (pulgares arriba), sube controlado sin balanceo.',
        images: ['Hammer_Curls/0.jpg', 'Hammer_Curls/1.jpg'],
        gifPath: 'videos/0313-slDvUAU.gif',
        primaryMuscles: ['biceps', 'forearm'],
        secondaryMuscles: [],
      },
    ],
  },
  {
    key: 'mie',
    jsDay: 3,
    shortLabel: 'Mié',
    fullLabel: 'Miércoles',
    category: 'rest',
    categoryLabel: 'Descanso',
    title: 'Descanso y recuperación',
    subtitle: 'Pausa programada entre bloques de fuerza',
    restGuidance: {
      headline: 'Recuperación muscular activa',
      summary:
        'Hoy no hay cargas ni series. Prioriza el descanso del sistema nervioso y las articulaciones para rendir mejor en Pierna y Core.',
      tips: [
        {
          title: 'Hidratación constante',
          detail: 'Repone agua y electrolitos a lo largo del día para favorecer la recuperación muscular.',
        },
        {
          title: 'Caminata ligera opcional',
          detail: 'Entre 20 y 30 minutos a paso cómodo si quieres activar circulación sin generar fatiga.',
        },
        {
          title: 'Sueño y movilidad suave',
          detail: 'Apunta a 7–8 horas de sueño y descarga ligera de caderas o espalda si sientes rigidez.',
        },
      ],
    },
  },
  {
    key: 'jue',
    jsDay: 4,
    shortLabel: 'Jue',
    fullLabel: 'Jueves',
    category: 'strength',
    categoryLabel: 'Fuerza',
    title: 'Pierna y Core (Enfoque guiado)',
    subtitle: 'Tren inferior estable en máquinas y abdomen controlado',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    exercises: [
      {
        id: 'jue-leg-press',
        dbId: 'Leg_Press',
        name: 'Leg Press',
        target: 'Cuádriceps (vastos) + glúteo',
        reps: '10–12',
        restSeconds: 150,
        cue: 'No despegues la espalda baja del respaldo al bajar; nunca bloquees rodillas arriba.',
        images: ['Leg_Press/0.jpg', 'Leg_Press/1.jpg'],
        gifPath: 'videos/0739-10Z2DXU.gif',
        primaryMuscles: ['quadriceps', 'gluteal'],
        secondaryMuscles: ['hamstring', 'calves'],
      },
      {
        id: 'jue-seated-leg-curl',
        dbId: 'Seated_Leg_Curl',
        name: 'Seated Leg Curl',
        target: 'Isquiotibiales en flexión de rodilla',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Ajusta el cojín firme sobre los muslos y controla la subida en 2 segundos.',
        images: ['Seated_Leg_Curl/0.jpg', 'Seated_Leg_Curl/1.jpg'],
        gifPath: 'videos/0599-Zg3XY7P.gif',
        primaryMuscles: ['hamstring'],
        secondaryMuscles: ['calves'],
      },
      {
        id: 'jue-thigh-adductor',
        dbId: 'Thigh_Adductor',
        name: 'Thigh Adductor',
        target: 'Aductores (cara interna del muslo)',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Pausa de 1 segundo al cerrar; ayuda a estabilizar la rodilla.',
        images: ['Thigh_Adductor/0.jpg', 'Thigh_Adductor/1.jpg'],
        gifPath: 'videos/0598-oHsrypV.gif',
        primaryMuscles: ['adductor'],
        secondaryMuscles: ['gluteal'],
      },
      {
        id: 'jue-thigh-abductor',
        dbId: 'Thigh_Abductor',
        name: 'Thigh Abductor',
        target: 'Glúteo medio y menor',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Inclina el torso apenas hacia adelante para enfocar mejor el glúteo lateral.',
        images: ['Thigh_Abductor/0.jpg', 'Thigh_Abductor/1.jpg'],
        gifPath: 'videos/0597-CHpahtl.gif',
        primaryMuscles: ['abductors', 'gluteal'],
        secondaryMuscles: [],
      },
      {
        id: 'jue-standing-calf-raises',
        dbId: 'Standing_Calf_Raises',
        name: 'Standing Calf Raises',
        target: 'Pantorrilla — gastrocnemio',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Rodillas extendidas sin hiperextender; baja completo y aguanta 1 s abajo.',
        images: ['Standing_Calf_Raises/0.jpg', 'Standing_Calf_Raises/1.jpg'],
        gifPath: 'videos/0605-ykUOVze.gif',
        primaryMuscles: ['calves'],
        secondaryMuscles: [],
      },
      {
        id: 'jue-cable-crunch',
        dbId: 'Cable_Crunch',
        name: 'Cable Crunch',
        target: 'Abdomen — recto abdominal',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Flexiona la columna (enróllate hacia el abdomen) sin mover la cadera ni jalar el cuello.',
        images: ['Cable_Crunch/0.jpg', 'Cable_Crunch/1.jpg'],
        gifPath: 'videos/0175-WW95auq.gif',
        primaryMuscles: ['abs'],
        secondaryMuscles: ['obliques'],
      },
    ],
  },
  {
    key: 'vie',
    jsDay: 5,
    shortLabel: 'Vie',
    fullLabel: 'Viernes',
    category: 'cardio',
    categoryLabel: 'Cardio Zona 2',
    title: 'Cardio Zona 2 (Bajo impacto)',
    subtitle: 'Base aeróbica constante y recuperación activa articular',
    cardioBlocks: CARDIO_Z2_BLOCKS.map((block) => ({
      ...block,
      id: `vie-${block.id}`,
    })),
  },
  {
    key: 'sab',
    jsDay: 6,
    shortLabel: 'Sáb',
    fullLabel: 'Sábado',
    category: 'strength',
    categoryLabel: 'Fuerza',
    title: 'Full Body (Ángulos y cabezas complementarias)',
    subtitle: 'Estímulo global con ángulos distintos al martes y jueves',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    exercises: [
      {
        id: 'sab-stiff-legged-dumbbell-deadlift',
        dbId: 'Stiff-Legged_Dumbbell_Deadlift',
        name: 'Stiff-Legged Dumbbell Deadlift',
        target: 'Isquiotibiales (cabeza larga), glúteo mayor y espalda baja',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Rodillas apenas semiflexionadas, mancuernas pegadas a los muslos y espalda neutra; baja solo hasta donde tu cadera deje de ir atrás.',
        images: [
          'Stiff-Legged_Dumbbell_Deadlift/0.jpg',
          'Stiff-Legged_Dumbbell_Deadlift/1.jpg',
        ],
        gifPath: 'videos/0432-5eLRITT.gif',
        primaryMuscles: ['hamstring', 'gluteal'],
        secondaryMuscles: ['lower-back', 'forearm'],
      },
      {
        id: 'sab-machine-bench-press',
        dbId: 'Machine_Bench_Press',
        name: 'Machine Bench Press',
        target: 'Pecho medio (porción esternocostal)',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Asiento a altura media del pecho; controla el regreso sin rebotar atrás.',
        images: ['Machine_Bench_Press/0.jpg', 'Machine_Bench_Press/1.jpg'],
        gifPath: 'videos/0577-T0yTjgW.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids', 'triceps'],
      },
      {
        id: 'sab-straight-arm-pulldown',
        dbId: 'Straight-Arm_Pulldown',
        name: 'Straight-Arm Pulldown',
        target: 'Dorsal ancho aislado',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Brazos casi rectos, lleva la barra/cuerda hacia los muslos sin involucrar bíceps.',
        images: ['Straight-Arm_Pulldown/0.jpg', 'Straight-Arm_Pulldown/1.jpg'],
        gifPath: 'videos/0237-DT14T9T.gif',
        primaryMuscles: ['upper-back'],
        secondaryMuscles: ['triceps', 'abs'],
      },
      {
        id: 'sab-leg-extensions',
        dbId: 'Leg_Extensions',
        name: 'Leg Extensions',
        target: 'Cuádriceps — recto femoral',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Alinea el eje de la máquina con tu rodilla; sube controlado sin patear.',
        images: ['Leg_Extensions/0.jpg', 'Leg_Extensions/1.jpg'],
        gifPath: 'videos/0585-my33uHU.gif',
        primaryMuscles: ['quadriceps'],
        secondaryMuscles: [],
      },
      {
        id: 'sab-dumbbell-shoulder-press',
        dbId: 'Dumbbell_Shoulder_Press',
        name: 'Dumbbell Shoulder Press',
        target: 'Deltoides anterior',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Sentado con respaldo casi vertical; codos ligeramente al frente para cuidar el hombro.',
        images: [
          'Dumbbell_Shoulder_Press/0.jpg',
          'Dumbbell_Shoulder_Press/1.jpg',
        ],
        gifPath: 'videos/0405-znQUdHY.gif',
        primaryMuscles: ['front-deltoids'],
        secondaryMuscles: ['triceps', 'trapezius'],
      },
      {
        id: 'sab-preacher-curl',
        dbId: 'Preacher_Curl',
        name: 'Preacher Curl',
        target: 'Bíceps — cabeza corta',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Axilas bien apoyadas en el banco; no dejes caer el peso al extender abajo.',
        images: ['Preacher_Curl/0.jpg', 'Preacher_Curl/1.jpg'],
        gifPath: 'videos/0070-qOgPVf6.gif',
        primaryMuscles: ['biceps'],
        secondaryMuscles: ['forearm'],
      },
      {
        id: 'sab-cable-rope-overhead-triceps-extension',
        dbId: 'Cable_Rope_Overhead_Triceps_Extension',
        name: 'Cable Rope Overhead Triceps Extension',
        target: 'Tríceps — cabeza larga',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Brazos estirados sobre la cabeza en polea; más amable con los codos que el press francés.',
        images: [
          'Cable_Rope_Overhead_Triceps_Extension/0.jpg',
          'Cable_Rope_Overhead_Triceps_Extension/1.jpg',
        ],
        gifPath: 'videos/0194-2IxROQ1.gif',
        primaryMuscles: ['triceps'],
        secondaryMuscles: [],
      },
      {
        id: 'sab-seated-calf-raise',
        dbId: 'Seated_Calf_Raise',
        name: 'Seated Calf Raise',
        target: 'Pantorrilla — sóleo',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Rodillas a 90°; sube despacio y estira a fondo abajo.',
        images: ['Seated_Calf_Raise/0.jpg', 'Seated_Calf_Raise/1.jpg'],
        gifPath: 'videos/0594-bOOdeyc.gif',
        primaryMuscles: ['calves', 'left-soleus', 'right-soleus'],
        secondaryMuscles: [],
      },
      {
        id: 'sab-standing-cable-wood-chop',
        dbId: 'Standing_Cable_Wood_Chop',
        name: 'Standing Cable Wood Chop',
        target: 'Oblicuos y core rotacional',
        reps: '10–12 / lado',
        restSeconds: 90,
        cue: 'Gira desde el torso manteniendo brazos firmes, sin tirones bruscos en la espalda baja.',
        images: [
          'Standing_Cable_Wood_Chop/0.jpg',
          'Standing_Cable_Wood_Chop/1.jpg',
        ],
        gifPath: 'videos/0862-fhZQPlV.gif',
        primaryMuscles: ['obliques', 'abs'],
        secondaryMuscles: ['front-deltoids'],
      },
    ],
  },
  {
    key: 'dom',
    jsDay: 0,
    shortLabel: 'Dom',
    fullLabel: 'Domingo',
    category: 'rest',
    categoryLabel: 'Descanso',
    title: 'Descanso total',
    subtitle: 'Recuperación completa y preparación de la semana',
    restGuidance: {
      headline: 'Recuperación total y preparación semanal',
      summary:
        'Cierra la semana consolidando la recuperación. Aprovecha para dejar listo tu equipo y revisar los días de la próxima semana.',
      tips: [
        {
          title: 'Descarga completa',
          detail: 'Sin trabajo de fuerza ni cardio estructurado; deja que tejidos y tendones se recuperen al 100%.',
        },
        {
          title: 'Prepara la nueva semana',
          detail: 'Cuando arranques el lunes o martes, usa el botón "Reiniciar día" en cada jornada para limpiar los checks anteriores.',
        },
        {
          title: 'Movilidad y sueño reparador',
          detail: 'Hidratación estable, comida suficiente y buen descanso nocturno para volver fuerte el lunes.',
        },
      ],
    },
  },
];

export const ROUTINE_BY_DAY: Record<DayKey, DayRoutine> = WEEKLY_ROUTINE.reduce(
  (acc, day) => {
    acc[day.key] = day;
    return acc;
  },
  {} as Record<DayKey, DayRoutine>
);

export function getDayKeyFromDate(date: Date = new Date()): DayKey {
  const jsDay = date.getDay();
  const match = WEEKLY_ROUTINE.find((day) => day.jsDay === jsDay);
  return match ? match.key : 'lun';
}

export function createEmptyDayProgress(): DayProgressState {
  return {
    startedAt: null,
    warmupDone: false,
    sets: {},
    cardio: {},
    collapsed: {},
  };
}

export function createEmptyWeeklyProgress(): WeeklyProgressMap {
  return {
    lun: createEmptyDayProgress(),
    mar: createEmptyDayProgress(),
    mie: createEmptyDayProgress(),
    jue: createEmptyDayProgress(),
    vie: createEmptyDayProgress(),
    sab: createEmptyDayProgress(),
    dom: createEmptyDayProgress(),
  };
}

export interface ExternalMediaEntry {
  url: string;
  cacheName: 'exercise-photos-v1' | 'exercise-gifs-v1';
}

export function getAllExternalMediaEntries(): ExternalMediaEntry[] {
  const entries: ExternalMediaEntry[] = [];
  for (const day of WEEKLY_ROUTINE) {
    if (!day.exercises) continue;
    for (const ex of day.exercises) {
      entries.push({
        url: buildExerciseImageUrl(ex.images[0]),
        cacheName: 'exercise-photos-v1',
      });
      entries.push({
        url: buildExerciseImageUrl(ex.images[1]),
        cacheName: 'exercise-photos-v1',
      });
      entries.push({
        url: buildExerciseGifUrl(ex.gifPath),
        cacheName: 'exercise-gifs-v1',
      });
    }
  }
  return entries;
}
