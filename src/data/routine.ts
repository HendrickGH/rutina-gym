import type {
  CardioBlockItem,
  DayKey,
  DayProgressState,
  DayRoutine,
  ExerciseItem,
  MediaExampleItem,
  OptionalPostCardioNote,
  ProfileId,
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
  'De 10 a 15 min: comienza con 5 min de caminata suave, sigue con movilidad de hombros, cadera y rodillas, y termina con 2 series ligeras de aproximación en el primer ejercicio.';

const WARMUP_UPPER_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'wu-treadmill',
    label: 'Caminadora',
    detail: 'Camina 5 minutos a ritmo cómodo para elevar temperatura corporal sin generar fatiga.',
    gifPath: 'videos/3666-rjiM4L3.gif',
  },
  {
    id: 'wu-chest-shoulder',
    label: 'Hombros',
    detail: 'Abre y cruza brazos al frente durante 15 repeticiones amplias para lubricar los hombros.',
    gifPath: 'videos/1167-3uj0Ozg.gif',
  },
  {
    id: 'wu-wrists',
    label: 'Muñecas',
    detail: 'Haz 10 círculos suaves por sentido antes de sujetar barras o mancuernas.',
    gifPath: 'videos/1428-2zNKRUB.gif',
  },
];

const WARMUP_LOWER_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'wu-low-treadmill',
    label: 'Caminadora',
    detail: 'Dedica 5 minutos a caminar continuo para activar la circulación en piernas.',
    gifPath: 'videos/3666-rjiM4L3.gif',
  },
  {
    id: 'wu-low-hips',
    label: 'Cadera',
    detail: 'Zancada profunda con rotación suave de torso, 6 repeticiones controladas por lado.',
    gifPath: 'videos/1604-DFGXwZr.gif',
  },
  {
    id: 'wu-low-knees',
    label: 'Rodillas',
    detail: 'Realiza 10 círculos cortos y lentos hacia cada lado antes de cargar peso.',
    gifPath: 'videos/0257-X7jbxra.gif',
  },
  {
    id: 'wu-low-bridge',
    label: 'Glúteo',
    detail: 'Completa 2 series de 15 repeticiones apretando glúteo arriba para despertar la cadera.',
    gifPath: 'videos/3013-u0cNiij.gif',
  },
];

const WARMUP_PROFILE_2_LOWER_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'wu-p2-cardio',
    label: 'Cardio',
    detail: 'Empieza con 5 a 8 minutos en elíptica, caminadora suave o bici sin impacto.',
    gifPath: 'videos/2141-rjtuP6X.gif',
  },
  {
    id: 'wu-p2-hips',
    label: 'Cadera',
    detail: 'Zancada profunda alternada para abrir flexores de cadera y mejorar rango de tobillo.',
    gifPath: 'videos/1604-DFGXwZr.gif',
  },
  {
    id: 'wu-p2-knees',
    label: 'Rodillas',
    detail: 'Haz 10 círculos controlados por sentido para preparar las articulaciones.',
    gifPath: 'videos/0257-X7jbxra.gif',
  },
  {
    id: 'wu-p2-bridge',
    label: 'Puente',
    detail: 'Activación en colchoneta: 2 × 15 repeticiones pausando arriba un segundo.',
    gifPath: 'videos/3013-u0cNiij.gif',
  },
  {
    id: 'wu-p2-abduction',
    label: 'Abducción',
    detail: 'Recostada de lado, realiza 2 × 15 elevaciones controladas por cada pierna.',
    gifPath: 'videos/0710-7WaDzyL.gif',
  },
];

const WARMUP_FULL_BODY_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'wu-fb-treadmill',
    label: 'Caminadora',
    detail: 'Comienza con 5 minutos a ritmo constante para preparar articulaciones y pulso.',
    gifPath: 'videos/3666-rjiM4L3.gif',
  },
  {
    id: 'wu-fb-global',
    label: 'Cadera y torso',
    detail: 'Zancada amplia apoyando mano en el piso para abrir cadera, espalda y hombros.',
    gifPath: 'videos/1604-DFGXwZr.gif',
  },
  {
    id: 'wu-fb-shoulders',
    label: 'Hombros',
    detail: 'Balanceos controlados abriendo brazos atrás para activar el tren superior.',
    gifPath: 'videos/1167-3uj0Ozg.gif',
  },
];

const CARDIO_ZONE2_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'cardio-treadmill',
    label: 'Caminadora',
    detail: 'Paso firme entre 4.5 y 5.5 km/h con inclinación de 4% a 8% y sin sujetar barandales.',
    gifPath: 'videos/3666-rjiM4L3.gif',
  },
  {
    id: 'cardio-elliptical',
    label: 'Elíptica',
    detail: 'Cadencia continua y fluida en Zona 2 cuidando rodillas y tobillos sin impacto.',
    gifPath: 'videos/2141-rjtuP6X.gif',
  },
  {
    id: 'cardio-bike',
    label: 'Bicicleta',
    detail: 'Pedaleo estable manteniendo postura erguida y respiración cómoda para hablar frases cortas.',
    gifPath: 'videos/0798-a8VDgLw.gif',
  },
];

const COOLDOWN_LOWER_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'cd-hamstring',
    label: 'Isquios',
    detail: 'Eleva una pierna recostado boca arriba y sostén el estiramiento 25 segundos por lado.',
    gifPath: 'videos/1511-99rWm7w.gif',
  },
  {
    id: 'cd-quads',
    label: 'Cuádriceps',
    detail: 'Recostado de lado, lleva el talón suavemente hacia el glúteo durante 25 segundos.',
    gifPath: 'videos/0613-BWnJR72.gif',
  },
  {
    id: 'cd-glute',
    label: 'Glúteo',
    detail: 'Cruza un tobillo sobre el muslo contrario e inclina el pecho hacia adelante sin encorvar.',
    gifPath: 'videos/1424-DeDThfG.gif',
  },
  {
    id: 'cd-calves',
    label: 'Pantorrilla',
    detail: 'Apoya manos en la pared y deja el talón trasero pegado al piso 25 segundos por pierna.',
    gifPath: 'videos/1377-m0tCHqc.gif',
  },
  {
    id: 'cd-lowerback',
    label: 'Lumbar',
    detail: 'De rodillas al frente, extiende brazos sobre la colchoneta respirando profundo.',
    gifPath: 'videos/1346-f38OEuO.gif',
  },
];

const COOLDOWN_UPPER_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'cd-upper-back',
    label: 'Espalda alta',
    detail: 'Entrelaza dedos al frente y redondea suave la zona dorsal durante 25 segundos.',
    gifPath: 'videos/1365-GSDioYu.gif',
  },
  {
    id: 'cd-rear-delt',
    label: 'Hombros',
    detail: 'Cruza un brazo sobre el pecho presionando cerca del codo durante 20 segundos por lado.',
    gifPath: 'videos/0669-xifhB5W.gif',
  },
  {
    id: 'cd-lat-lumbar',
    label: 'Dorsal y lumbar',
    detail: 'Extiende brazos al frente desde rodillas para descargar dorsales y columna.',
    gifPath: 'videos/1346-f38OEuO.gif',
  },
  {
    id: 'cd-wrists',
    label: 'Muñecas',
    detail: 'Círculos lentos y relajados tras el trabajo de agarres y jalones.',
    gifPath: 'videos/1428-2zNKRUB.gif',
  },
];

const COOLDOWN_FULL_BODY_EXAMPLES: MediaExampleItem[] = [
  {
    id: 'cd-fb-hamstring',
    label: 'Isquiotibiales',
    detail: 'Estira una pierna boca arriba respirando lento para soltar la cadena posterior.',
    gifPath: 'videos/1511-99rWm7w.gif',
  },
  {
    id: 'cd-fb-glute',
    label: 'Glúteo sentado',
    detail: 'Mantén 25 segundos por lado tras el trabajo de cadera y pierna.',
    gifPath: 'videos/1424-DeDThfG.gif',
  },
  {
    id: 'cd-fb-upper-back',
    label: 'Espalda alta',
    detail: 'Separa escápulas empujando manos al frente 20 a 25 segundos.',
    gifPath: 'videos/1365-GSDioYu.gif',
  },
  {
    id: 'cd-fb-shoulders',
    label: 'Hombros',
    detail: 'Estiramiento cruzado suave para relajar deltoides tras el empuje.',
    gifPath: 'videos/0669-xifhB5W.gif',
  },
  {
    id: 'cd-fb-lumbar',
    label: 'Espalda baja',
    detail: 'Alarga dorsales y descarga la columna en colchoneta al cerrar la sesión.',
    gifPath: 'videos/1346-f38OEuO.gif',
  },
];

const COOLDOWN_UPPER_NOTE =
  'De 5 a 10 min al terminar: estira suavemente espalda alta, dorsales, hombros y antebrazos sin rebotar mientras normalizas la respiración.';

const COOLDOWN_LOWER_NOTE =
  'De 5 a 10 min al terminar: descarga isquiotibiales, cuádriceps, glúteos, pantorrillas y zona lumbar con respiraciones profundas.';

const COOLDOWN_FULL_BODY_NOTE =
  'De 5 a 10 min al terminar: combina un par de estiramientos de tren inferior con descarga suave de hombros y espalda.';

export const PHASE_CONFIG = {
  readaptation: {
    id: 'readaptation' as const,
    shortLabel: 'Sem 1–2',
    label: 'Semanas 1 y 2 de readaptación',
    setsCount: 2,
    note: '2 series activas · Mantente a 2 o 3 repeticiones del fallo, en RIR 2 a 3.',
  },
  complete: {
    id: 'complete' as const,
    shortLabel: 'Sem 3+',
    label: 'Semana 3 en adelante completa',
    setsCount: 3,
    note: '3 series activas · Progresión completa de volumen.',
  },
} as const;

const CARDIO_Z2_BLOCKS: CardioBlockItem[] = [
  {
    id: 'cardio-continuous',
    title: 'Cardio continuo',
    duration: '40–50 min',
    description:
      'Caminadora inclinada entre 4.5 y 5.5 km/h con inclinación de 4% a 8% sin agarrarte de los barandales, elíptica o bicicleta fija a un ritmo constante donde puedas decir una frase corta sin ahogarte.',
    examples: CARDIO_ZONE2_EXAMPLES,
  },
  {
    id: 'cardio-cooldown',
    title: 'Enfriamiento y estiramientos',
    duration: '10 min',
    description:
      'Baja el ritmo de forma gradual y realiza estiramientos suaves de tren inferior y espalda sosteniendo cada posición 20 a 30 segundos.',
    examples: COOLDOWN_LOWER_EXAMPLES,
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
    title: 'Cardio Zona 2 de bajo impacto',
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
    title: 'Torso · Empuje y Jalón pesado',
    subtitle: 'Pecho, espalda, hombros y brazos con compuestos primero',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    warmupExamples: WARMUP_UPPER_EXAMPLES,
    cooldownNote: COOLDOWN_UPPER_NOTE,
    cooldownExamples: COOLDOWN_UPPER_EXAMPLES,
    exercises: [
      {
        id: 'mar-incline-dumbbell-press',
        dbId: 'Incline_Dumbbell_Press',
        name: 'Incline Dumbbell Press',
        mechanic: 'compound',
        target: 'Pecho superior o porción clavicular',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Banco a 30° con codos ligeramente cerrados cerca de 30° respecto al torso, nunca abiertos en T.',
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
        mechanic: 'compound',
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
        id: 'mar-seated-cable-rows',
        dbId: 'Seated_Cable_Rows',
        name: 'Seated Cable Rows',
        mechanic: 'compound',
        target: 'Espalda alta, romboides y trapecio medio',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Torso recto y firme; lleva los codos atrás juntando escápulas.',
        images: ['Seated_Cable_Rows/0.jpg', 'Seated_Cable_Rows/1.jpg'],
        gifPath: 'videos/0180-hvV79Si.gif',
        primaryMuscles: ['upper-back', 'trapezius'],
        secondaryMuscles: ['biceps', 'back-deltoids'],
      },
      {
        id: 'mar-cable-crossover',
        dbId: 'Cable_Crossover',
        name: 'Cable Crossover',
        mechanic: 'isolation',
        target: 'Pecho inferior y aducción pectoral',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Poleas altas, cruza hacia abajo y al centro manteniendo ligera flexión de codos.',
        images: ['Cable_Crossover/0.jpg', 'Cable_Crossover/1.jpg'],
        gifPath: 'videos/1269-UKWTJWR.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids'],
      },
      {
        id: 'mar-side-lateral-raise',
        dbId: 'Side_Lateral_Raise',
        name: 'Side Lateral Raise',
        mechanic: 'isolation',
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
        mechanic: 'isolation',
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
        mechanic: 'isolation',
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
        mechanic: 'isolation',
        target: 'Tríceps — cabezas lateral y medial',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Codos pegados a las costillas; extiende sin dejar que los hombros se encorven.',
        images: ['Triceps_Pushdown/0.jpg', 'Triceps_Pushdown/1.jpg'],
        gifPath: 'videos/0241-gAwDzB3.gif',
        primaryMuscles: ['triceps'],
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
    title: 'Pierna y Core con enfoque guiado',
    subtitle: 'Prensa pesada, aislamiento completo y abdomen controlado',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    warmupExamples: WARMUP_LOWER_EXAMPLES,
    cooldownNote: COOLDOWN_LOWER_NOTE,
    cooldownExamples: COOLDOWN_LOWER_EXAMPLES,
    exercises: [
      {
        id: 'jue-leg-press',
        dbId: 'Leg_Press',
        name: 'Leg Press',
        mechanic: 'compound',
        target: 'Cuádriceps y glúteo',
        reps: '8–10',
        restSeconds: 150,
        cue: 'No despegues la espalda baja del respaldo al bajar; nunca bloquees rodillas arriba.',
        images: ['Leg_Press/0.jpg', 'Leg_Press/1.jpg'],
        gifPath: 'videos/0739-10Z2DXU.gif',
        primaryMuscles: ['quadriceps', 'gluteal'],
        secondaryMuscles: ['hamstring', 'calves'],
      },
      {
        id: 'jue-leg-extensions',
        dbId: 'Leg_Extensions',
        name: 'Leg Extensions',
        mechanic: 'isolation',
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
        id: 'jue-seated-leg-curl',
        dbId: 'Seated_Leg_Curl',
        name: 'Seated Leg Curl',
        mechanic: 'isolation',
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
        mechanic: 'isolation',
        target: 'Aductores y cara interna del muslo',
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
        mechanic: 'isolation',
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
        mechanic: 'isolation',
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
        mechanic: 'isolation',
        target: 'Abdomen — recto abdominal',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Flexiona la columna enrollándote hacia el abdomen sin mover la cadera ni jalar el cuello.',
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
    title: 'Cardio Zona 2 de bajo impacto',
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
    title: 'Full Body · Compuestos pesados y aislados',
    subtitle: 'Compuestos multiarticulares primero, ángulos distintos y aislados al cierre',
    warmupNote: STRENGTH_WARMUP_REMINDER,
    warmupExamples: WARMUP_FULL_BODY_EXAMPLES,
    cooldownNote: COOLDOWN_FULL_BODY_NOTE,
    cooldownExamples: COOLDOWN_FULL_BODY_EXAMPLES,
    exercises: [
      {
        id: 'sab-hack-squat',
        dbId: 'Hack_Squat',
        name: 'Hack Squat',
        mechanic: 'compound',
        target: 'Cuádriceps y glúteo en sentadilla guiada',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Espalda y cadera pegadas al respaldo; baja profundo controlando el descenso sin despegar talones.',
        images: ['Hack_Squat/0.jpg', 'Hack_Squat/1.jpg'],
        gifPath: 'videos/0743-Qa55kX1.gif',
        primaryMuscles: ['quadriceps', 'gluteal'],
        secondaryMuscles: ['hamstring', 'calves'],
      },
      {
        id: 'sab-stiff-legged-dumbbell-deadlift',
        dbId: 'Stiff-Legged_Dumbbell_Deadlift',
        name: 'Romanian Deadlift With Dumbbells',
        mechanic: 'compound',
        target: 'Isquiotibiales, glúteo mayor y espalda baja',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Rodillas apenas semiflexionadas, mancuernas pegadas a los muslos y espalda neutra; lleva la cadera atrás sin redondear lumbar.',
        images: [
          'Stiff-Legged_Dumbbell_Deadlift/0.jpg',
          'Stiff-Legged_Dumbbell_Deadlift/1.jpg',
        ],
        gifPath: 'videos/1459-rR0LJzx.gif',
        primaryMuscles: ['hamstring', 'gluteal'],
        secondaryMuscles: ['lower-back', 'forearm'],
      },
      {
        id: 'sab-machine-bench-press',
        dbId: 'Machine_Bench_Press',
        name: 'Machine Bench Press',
        mechanic: 'compound',
        target: 'Pecho medio o porción esternocostal',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Asiento a altura media del pecho; controla el regreso sin rebotar atrás.',
        images: ['Machine_Bench_Press/0.jpg', 'Machine_Bench_Press/1.jpg'],
        gifPath: 'videos/0577-T0yTjgW.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids', 'triceps'],
      },
      {
        id: 'sab-dumbbell-incline-row',
        dbId: 'Dumbbell_Incline_Row',
        name: 'Dumbbell Incline Row',
        mechanic: 'compound',
        target: 'Espalda media, dorsal y romboides con pecho apoyado',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Pecho firme sobre banco a 30°–45°; lleva los codos atrás hacia la cadera sin despegar el torso.',
        images: ['Dumbbell_Incline_Row/0.jpg', 'Dumbbell_Incline_Row/1.jpg'],
        gifPath: 'videos/0327-7vG5o25.gif',
        primaryMuscles: ['upper-back', 'trapezius'],
        secondaryMuscles: ['biceps', 'back-deltoids'],
      },
      {
        id: 'sab-dumbbell-shoulder-press',
        dbId: 'Dumbbell_Shoulder_Press',
        name: 'Dumbbell Shoulder Press',
        mechanic: 'compound',
        target: 'Deltoides anterior y medio',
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
        id: 'sab-hammer-curls',
        dbId: 'Hammer_Curls',
        name: 'Hammer Curls',
        mechanic: 'isolation',
        target: 'Braquial y antebrazo braquiorradial',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Agarre neutro con los pulgares arriba y subida controlada sin balanceo.',
        images: ['Hammer_Curls/0.jpg', 'Hammer_Curls/1.jpg'],
        gifPath: 'videos/0313-slDvUAU.gif',
        primaryMuscles: ['biceps', 'forearm'],
        secondaryMuscles: [],
      },
      {
        id: 'sab-cable-rope-overhead-triceps-extension',
        dbId: 'Cable_Rope_Overhead_Triceps_Extension',
        name: 'Cable Rope Overhead Triceps Extension',
        mechanic: 'isolation',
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
        mechanic: 'isolation',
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
        mechanic: 'isolation',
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
          detail: 'Cuando arranques el lunes o martes, usa el botón Reiniciar día en cada jornada para limpiar los checks anteriores.',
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

export const PROFILE_2_LEGS_WARMUP =
  'De 10 a 15 min: empieza con 5 a 8 min de cardio sin impacto en caminadora suave, elíptica o bici, sigue con movilidad de cadera, rodillas y tobillos, y cierra con 2 × 15 puente de glúteo en piso más 2 × 15 abducciones laterales por lado.';

export const PROFILE_2_UPPER_WARMUP =
  'De 10 a 15 min: dedica 5 a 8 min a cardio sin impacto, haz movilidad de hombros, escápulas y muñecas, y completa 2 series muy ligeras de aproximación en el primer ejercicio.';

const PROFILE_2_POST_CARDIO_NOTE: OptionalPostCardioNote = {
  id: 'post-weights-cardio',
  title: 'Cardio post-pesas opcional de 20 a 25 min',
  note: 'Haz 20 a 25 min de caminata inclinada sin correr, elíptica o bici en Zona 2 solo si no entrenas cardio lunes y viernes. Si ya haces cardio esos días, omite este bloque o haz solo 10 min suaves.',
  examples: CARDIO_ZONE2_EXAMPLES,
};

const PROFILE_2_CARDIO_Z2_BLOCKS: CardioBlockItem[] = [
  {
    id: 'cardio-continuous',
    title: 'Cardio continuo',
    duration: '35–45 min',
    description:
      'Caminadora inclinada sin correr, elíptica o bicicleta fija en Zona 2 a un ritmo constante donde puedas decir frases cortas sin ahogarte.',
    examples: CARDIO_ZONE2_EXAMPLES,
  },
  {
    id: 'cardio-cooldown',
    title: 'Enfriamiento y estiramientos',
    duration: '10 min',
    description:
      'Baja las pulsaciones gradualmente con estiramientos suaves de tren inferior y espalda sosteniendo 20 a 30 segundos por posición.',
    examples: COOLDOWN_LOWER_EXAMPLES,
  },
];

export const PROFILE_2_WEEKLY_ROUTINE: DayRoutine[] = [
  {
    key: 'lun',
    jsDay: 1,
    shortLabel: 'Lun',
    fullLabel: 'Lunes',
    category: 'cardio',
    categoryLabel: 'Cardio Zona 2',
    title: 'Cardio Zona 2 opcional de bajo impacto',
    subtitle: 'Base aeróbica constante sin impacto articular',
    cardioBlocks: PROFILE_2_CARDIO_Z2_BLOCKS.map((block) => ({
      ...block,
      id: `p2-lun-${block.id}`,
    })),
  },
  {
    key: 'mar',
    jsDay: 2,
    shortLabel: 'Mar',
    fullLabel: 'Martes',
    category: 'strength',
    categoryLabel: 'Fuerza',
    title: 'Pierna A · Glúteo, Cuádriceps y Abdomen',
    subtitle: 'Énfasis en glúteo mayor, cuádriceps, aductores y core',
    warmupNote: PROFILE_2_LEGS_WARMUP,
    warmupExamples: WARMUP_PROFILE_2_LOWER_EXAMPLES,
    optionalPostCardio: PROFILE_2_POST_CARDIO_NOTE,
    cooldownNote: COOLDOWN_LOWER_NOTE,
    cooldownExamples: COOLDOWN_LOWER_EXAMPLES,
    exercises: [
      {
        id: 'p2-mar-barbell-hip-thrust',
        dbId: 'Barbell_Hip_Thrust',
        name: 'Barbell Hip Thrust',
        mechanic: 'compound',
        target: 'Glúteo mayor en acortamiento',
        reps: '8–10',
        restSeconds: 150,
        cue: 'En máquina de hip thrust o con barra y almohadilla; empuja con talones y mirada al frente sin hiperextender la espalda baja.',
        images: ['Barbell_Hip_Thrust/0.jpg', 'Barbell_Hip_Thrust/1.jpg'],
        gifPath: 'videos/3562-qg2PGl6.gif',
        primaryMuscles: ['gluteal'],
        secondaryMuscles: ['hamstring', 'quadriceps'],
      },
      {
        id: 'p2-mar-leg-press',
        dbId: 'Leg_Press',
        name: 'Leg Press',
        mechanic: 'compound',
        target: 'Cuádriceps y glúteo',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Pies a altura media-alta; baja sin despegar la zona lumbar del respaldo y nunca bloquees rodillas arriba.',
        images: ['Leg_Press/0.jpg', 'Leg_Press/1.jpg'],
        gifPath: 'videos/0739-10Z2DXU.gif',
        primaryMuscles: ['quadriceps', 'gluteal'],
        secondaryMuscles: ['hamstring', 'calves'],
      },
      {
        id: 'p2-mar-leg-extensions',
        dbId: 'Leg_Extensions',
        name: 'Leg Extensions',
        mechanic: 'isolation',
        target: 'Cuádriceps — recto femoral',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Alinea el eje de la máquina con la rodilla; pausa de 1 s arriba sin patear ni rebotar.',
        images: ['Leg_Extensions/0.jpg', 'Leg_Extensions/1.jpg'],
        gifPath: 'videos/0585-my33uHU.gif',
        primaryMuscles: ['quadriceps'],
        secondaryMuscles: [],
      },
      {
        id: 'p2-mar-thigh-adductor',
        dbId: 'Thigh_Adductor',
        name: 'Thigh Adductor',
        mechanic: 'isolation',
        target: 'Aductores y cara interna del muslo',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Cierra controlado con pausa de 1 s; fortalece y estabiliza la rodilla.',
        images: ['Thigh_Adductor/0.jpg', 'Thigh_Adductor/1.jpg'],
        gifPath: 'videos/0598-oHsrypV.gif',
        primaryMuscles: ['adductor'],
        secondaryMuscles: ['gluteal'],
      },
      {
        id: 'p2-mar-standing-calf-raises',
        dbId: 'Standing_Calf_Raises',
        name: 'Standing Calf Raises',
        mechanic: 'isolation',
        target: 'Pantorrilla — gastrocnemio',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Rodillas extendidas sin hiperextender; estira completo abajo 1 s.',
        images: ['Standing_Calf_Raises/0.jpg', 'Standing_Calf_Raises/1.jpg'],
        gifPath: 'videos/0605-ykUOVze.gif',
        primaryMuscles: ['calves'],
        secondaryMuscles: [],
      },
      {
        id: 'p2-mar-cable-crunch',
        dbId: 'Cable_Crunch',
        name: 'Cable Crunch',
        mechanic: 'isolation',
        target: 'Abdomen — recto abdominal',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Flexiona la columna hacia el abdomen sin mover la cadera ni jalar el cuello.',
        images: ['Cable_Crunch/0.jpg', 'Cable_Crunch/1.jpg'],
        gifPath: 'videos/0175-WW95auq.gif',
        primaryMuscles: ['abs'],
        secondaryMuscles: ['obliques'],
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
    subtitle: 'Recuperación muscular, hidratación y caminata ligera opcional',
    restGuidance: {
      headline: 'Recuperación muscular activa',
      summary:
        'Hoy no hay cargas ni series. Prioriza la recuperación del sistema nervioso y las articulaciones para rendir mejor en Torso Completo.',
      tips: [
        {
          title: 'Hidratación constante',
          detail: 'Repone agua y electrolitos a lo largo del día para favorecer la recuperación muscular.',
        },
        {
          title: 'Caminata ligera opcional',
          detail: 'Entre 20 y 30 minutos a paso cómodo para activar circulación sin generar fatiga.',
        },
        {
          title: 'Sueño y movilidad suave',
          detail: 'Apunta a 7–8 horas de sueño y estiramientos suaves si sientes rigidez en caderas o espalda.',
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
    title: 'Torso Completo · Empuje, Jalón y Hombros',
    subtitle: 'Espalda, pecho, empuje vertical de hombros y brazos equilibrados',
    warmupNote: PROFILE_2_UPPER_WARMUP,
    warmupExamples: WARMUP_UPPER_EXAMPLES,
    optionalPostCardio: PROFILE_2_POST_CARDIO_NOTE,
    cooldownNote: COOLDOWN_UPPER_NOTE,
    cooldownExamples: COOLDOWN_UPPER_EXAMPLES,
    exercises: [
      {
        id: 'p2-jue-wide-grip-lat-pulldown',
        dbId: 'Wide-Grip_Lat_Pulldown',
        name: 'Wide-Grip Lat Pulldown',
        mechanic: 'compound',
        target: 'Dorsal ancho y redondo mayor',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Saca el pecho y baja la barra hacia la clavícula sin balancear el torso.',
        images: [
          'Wide-Grip_Lat_Pulldown/0.jpg',
          'Wide-Grip_Lat_Pulldown/1.jpg',
        ],
        gifPath: 'videos/0150-eYnzaCm.gif',
        primaryMuscles: ['upper-back'],
        secondaryMuscles: ['trapezius', 'biceps', 'back-deltoids'],
      },
      {
        id: 'p2-jue-incline-dumbbell-press',
        dbId: 'Incline_Dumbbell_Press',
        name: 'Incline Dumbbell Press',
        mechanic: 'compound',
        target: 'Pecho superior clavicular y deltoides anterior',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Banco a 30° con codos ligeramente cerrados cerca de 30° para cuidar el hombro.',
        images: [
          'Incline_Dumbbell_Press/0.jpg',
          'Incline_Dumbbell_Press/1.jpg',
        ],
        gifPath: 'videos/0314-ns0SIbU.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids', 'triceps'],
      },
      {
        id: 'p2-jue-seated-cable-rows',
        dbId: 'Seated_Cable_Rows',
        name: 'Seated Cable Rows',
        mechanic: 'compound',
        target: 'Espalda alta, romboides y trapecio medio',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Si el gym tiene remo en máquina con pecho apoyado, úsalo como equivalente; junta escápulas atrás.',
        images: ['Seated_Cable_Rows/0.jpg', 'Seated_Cable_Rows/1.jpg'],
        gifPath: 'videos/0180-hvV79Si.gif',
        primaryMuscles: ['upper-back', 'trapezius'],
        secondaryMuscles: ['biceps', 'back-deltoids'],
      },
      {
        id: 'p2-jue-dumbbell-shoulder-press',
        dbId: 'Dumbbell_Shoulder_Press',
        name: 'Dumbbell Shoulder Press',
        mechanic: 'compound',
        target: 'Deltoides anterior y medio',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Sentada con respaldo casi vertical; codos ligeramente al frente para proteger hombros.',
        images: [
          'Dumbbell_Shoulder_Press/0.jpg',
          'Dumbbell_Shoulder_Press/1.jpg',
        ],
        gifPath: 'videos/0405-znQUdHY.gif',
        primaryMuscles: ['front-deltoids'],
        secondaryMuscles: ['triceps', 'trapezius'],
      },
      {
        id: 'p2-jue-side-lateral-raise',
        dbId: 'Side_Lateral_Raise',
        name: 'Side Lateral Raise',
        mechanic: 'isolation',
        target: 'Deltoides lateral',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Sube solo hasta los 90° a la altura del hombro y nunca hasta las orejas para evitar pinzamiento.',
        images: ['Side_Lateral_Raise/0.jpg', 'Side_Lateral_Raise/1.jpg'],
        gifPath: 'videos/0334-DsgkuIt.gif',
        primaryMuscles: ['front-deltoids', 'back-deltoids'],
        secondaryMuscles: ['trapezius'],
      },
      {
        id: 'p2-jue-face-pull',
        dbId: 'Face_Pull',
        name: 'Face Pull',
        mechanic: 'isolation',
        target: 'Deltoides posterior y manguito rotador',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Jala la cuerda hacia la frente abriendo las manos al final; protege los hombros.',
        images: ['Face_Pull/0.jpg', 'Face_Pull/1.jpg'],
        gifPath: 'videos/0203-wqNPGCg.gif',
        primaryMuscles: ['back-deltoids', 'upper-back'],
        secondaryMuscles: ['trapezius'],
      },
      {
        id: 'p2-jue-incline-dumbbell-curl',
        dbId: 'Incline_Dumbbell_Curl',
        name: 'Incline Dumbbell Curl',
        mechanic: 'isolation',
        target: 'Bíceps — cabeza larga',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Banco a 45°; mantén los codos detrás del torso en todo el movimiento.',
        images: ['Incline_Dumbbell_Curl/0.jpg', 'Incline_Dumbbell_Curl/1.jpg'],
        gifPath: 'videos/0315-F3xgbjF.gif',
        primaryMuscles: ['biceps'],
        secondaryMuscles: ['forearm'],
      },
      {
        id: 'p2-jue-triceps-pushdown',
        dbId: 'Triceps_Pushdown',
        name: 'Triceps Pushdown',
        mechanic: 'isolation',
        target: 'Tríceps — cabezas lateral y medial',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Con cuerda o barra; codos pegados a las costillas sin encorvar hombros.',
        images: ['Triceps_Pushdown/0.jpg', 'Triceps_Pushdown/1.jpg'],
        gifPath: 'videos/0241-gAwDzB3.gif',
        primaryMuscles: ['triceps'],
        secondaryMuscles: [],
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
    title: 'Cardio Zona 2 opcional de bajo impacto',
    subtitle: 'Base aeróbica constante sin impacto articular',
    cardioBlocks: PROFILE_2_CARDIO_Z2_BLOCKS.map((block) => ({
      ...block,
      id: `p2-vie-${block.id}`,
    })),
  },
  {
    key: 'sab',
    jsDay: 6,
    shortLabel: 'Sáb',
    fullLabel: 'Sábado',
    category: 'strength',
    categoryLabel: 'Fuerza',
    title: 'Pierna B y Torso · Glúteo, Isquios y Empuje/Jalón',
    subtitle: 'Compuestos pesados de cadena posterior, zancada unilateral y torso primero; aislados al cierre',
    warmupNote: PROFILE_2_LEGS_WARMUP,
    warmupExamples: WARMUP_PROFILE_2_LOWER_EXAMPLES,
    optionalPostCardio: PROFILE_2_POST_CARDIO_NOTE,
    cooldownNote: COOLDOWN_LOWER_NOTE,
    cooldownExamples: COOLDOWN_LOWER_EXAMPLES,
    exercises: [
      {
        id: 'p2-sab-romanian-deadlift-dumbbells',
        dbId: 'Stiff-Legged_Dumbbell_Deadlift',
        name: 'Romanian Deadlift With Dumbbells',
        mechanic: 'compound',
        target: 'Isquiotibiales, glúteo mayor en estiramiento y espalda baja',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Rodillas apenas semiflexionadas, mancuernas pegadas a las piernas y espalda neutra; baja solo hasta donde la cadera deje de ir atrás.',
        images: [
          'Stiff-Legged_Dumbbell_Deadlift/0.jpg',
          'Stiff-Legged_Dumbbell_Deadlift/1.jpg',
        ],
        gifPath: 'videos/1459-rR0LJzx.gif',
        primaryMuscles: ['hamstring', 'gluteal'],
        secondaryMuscles: ['lower-back', 'forearm'],
      },
      {
        id: 'p2-sab-dumbbell-rear-lunge',
        dbId: 'Dumbbell_Rear_Lunge',
        name: 'Dumbbell Rear Lunge',
        mechanic: 'compound',
        target: 'Cuádriceps y glúteo mayor unilateral en estiramiento',
        reps: '8–10 / lado',
        restSeconds: 150,
        cue: 'Da un paso largo atrás inclinando apenas el torso; empuja con el talón delantero sin que la rodilla colapse hacia adentro.',
        images: ['Dumbbell_Rear_Lunge/0.jpg', 'Dumbbell_Rear_Lunge/1.jpg'],
        gifPath: 'videos/0381-SSsBDwB.gif',
        primaryMuscles: ['quadriceps', 'gluteal'],
        secondaryMuscles: ['hamstring', 'calves'],
      },
      {
        id: 'p2-sab-dumbbell-incline-row',
        dbId: 'Dumbbell_Incline_Row',
        name: 'Dumbbell Incline Row',
        mechanic: 'compound',
        target: 'Espalda media, dorsal y romboides con pecho apoyado',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Pecho firme sobre banco a 30°–45°; jala los codos hacia la cadera protegiendo la zona lumbar.',
        images: ['Dumbbell_Incline_Row/0.jpg', 'Dumbbell_Incline_Row/1.jpg'],
        gifPath: 'videos/0327-7vG5o25.gif',
        primaryMuscles: ['upper-back', 'trapezius'],
        secondaryMuscles: ['biceps', 'back-deltoids'],
      },
      {
        id: 'p2-sab-machine-bench-press',
        dbId: 'Machine_Bench_Press',
        name: 'Machine Bench Press',
        mechanic: 'compound',
        target: 'Pecho medio y tríceps',
        reps: '8–10',
        restSeconds: 150,
        cue: 'Asiento a altura media del pecho; empuja estable y controla el regreso sin rebotar.',
        images: ['Machine_Bench_Press/0.jpg', 'Machine_Bench_Press/1.jpg'],
        gifPath: 'videos/0577-T0yTjgW.gif',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['front-deltoids', 'triceps'],
      },
      {
        id: 'p2-sab-seated-leg-curl',
        dbId: 'Seated_Leg_Curl',
        name: 'Seated Leg Curl',
        mechanic: 'isolation',
        target: 'Isquiotibiales en flexión de rodilla',
        reps: '10–12',
        restSeconds: 90,
        cue: 'Ajusta el cojín firme sobre los muslos y controla el regreso en 2 segundos.',
        images: ['Seated_Leg_Curl/0.jpg', 'Seated_Leg_Curl/1.jpg'],
        gifPath: 'videos/0599-Zg3XY7P.gif',
        primaryMuscles: ['hamstring'],
        secondaryMuscles: ['calves'],
      },
      {
        id: 'p2-sab-one-legged-cable-kickback',
        dbId: 'One-Legged_Cable_Kickback',
        name: 'One-Legged Cable Kickback',
        mechanic: 'isolation',
        target: 'Glúteo mayor aislado de forma unilateral',
        reps: '12–15 / lado',
        restSeconds: 90,
        cue: 'Torso estable sujeto a la estructura; extiende la pierna atrás sin arquear la espalda baja.',
        images: [
          'One-Legged_Cable_Kickback/0.jpg',
          'One-Legged_Cable_Kickback/1.jpg',
        ],
        gifPath: 'videos/0228-Kpajagk.gif',
        primaryMuscles: ['gluteal'],
        secondaryMuscles: ['hamstring'],
      },
      {
        id: 'p2-sab-thigh-abductor',
        dbId: 'Thigh_Abductor',
        name: 'Thigh Abductor',
        mechanic: 'isolation',
        target: 'Glúteo medio y menor',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Inclina ligeramente el torso al frente y sostén 1 segundo en la apertura máxima.',
        images: ['Thigh_Abductor/0.jpg', 'Thigh_Abductor/1.jpg'],
        gifPath: 'videos/0597-CHpahtl.gif',
        primaryMuscles: ['abductors', 'gluteal'],
        secondaryMuscles: [],
      },
      {
        id: 'p2-sab-seated-calf-raise',
        dbId: 'Seated_Calf_Raise',
        name: 'Seated Calf Raise',
        mechanic: 'isolation',
        target: 'Pantorrilla — sóleo',
        reps: '12–15',
        restSeconds: 90,
        cue: 'Rodillas a 90°; baja despacio estirando bien el talón.',
        images: ['Seated_Calf_Raise/0.jpg', 'Seated_Calf_Raise/1.jpg'],
        gifPath: 'videos/0594-bOOdeyc.gif',
        primaryMuscles: ['calves', 'left-soleus', 'right-soleus'],
        secondaryMuscles: [],
      },
      {
        id: 'p2-sab-standing-cable-wood-chop',
        dbId: 'Standing_Cable_Wood_Chop',
        name: 'Standing Cable Wood Chop',
        mechanic: 'isolation',
        target: 'Oblicuos y core rotacional',
        reps: '10–12 / lado',
        restSeconds: 90,
        cue: 'Gira desde el torso con brazos firmes y controlados, sin tirones bruscos.',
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
    subtitle: 'Recuperación total y preparación de la semana',
    restGuidance: {
      headline: 'Recuperación total y preparación semanal',
      summary:
        'Cierra la semana consolidando la recuperación. Aprovecha para recargar energía y revisar las metas de la próxima semana.',
      tips: [
        {
          title: 'Descarga completa',
          detail: 'Sin trabajo de fuerza ni cardio estructurado; deja que músculos y articulaciones se recuperen al 100%.',
        },
        {
          title: 'Prepara la nueva semana',
          detail: 'Cuando arranques la siguiente semana, usa el botón Reiniciar día en cada jornada para limpiar los checks anteriores.',
        },
        {
          title: 'Movilidad y sueño reparador',
          detail: 'Hidratación estable, alimentación suficiente y buen descanso nocturno.',
        },
      ],
    },
  },
];

export const PROFILE_2_ROUTINE_BY_DAY: Record<DayKey, DayRoutine> =
  PROFILE_2_WEEKLY_ROUTINE.reduce((acc, day) => {
    acc[day.key] = day;
    return acc;
  }, {} as Record<DayKey, DayRoutine>);

export interface ProfileMeta {
  id: ProfileId;
  label: string;
  accentDotClass: string;
  activeBadgeClass: string;
}

export const PROFILES_LIST: ProfileMeta[] = [
  {
    id: 'perfil-1',
    label: 'Hendrick',
    accentDotClass: 'bg-[#D97706]',
    activeBadgeClass: 'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309]',
  },
  {
    id: 'perfil-2',
    label: 'Ariana',
    accentDotClass: 'bg-[#0284C7]',
    activeBadgeClass: 'border-[#0284C7]/35 bg-[#F0F9FF] text-[#0369A1]',
  },
];

export function getWeeklyRoutineForProfile(profileId: ProfileId): DayRoutine[] {
  return profileId === 'perfil-2' ? PROFILE_2_WEEKLY_ROUTINE : WEEKLY_ROUTINE;
}

export function getRoutineByDayForProfile(
  profileId: ProfileId
): Record<DayKey, DayRoutine> {
  return profileId === 'perfil-2' ? PROFILE_2_ROUTINE_BY_DAY : ROUTINE_BY_DAY;
}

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
    setCounts: {},
    efforts: {},
    swaps: {},
    cardio: {},
    collapsed: {},
  };
}

export const ALL_EXERCISES_BY_ID: Record<string, ExerciseItem> = [
  ...WEEKLY_ROUTINE,
  ...PROFILE_2_WEEKLY_ROUTINE,
].reduce(
  (acc, day) => {
    if (day.exercises) {
      for (const ex of day.exercises) {
        acc[ex.id] = ex;
      }
    }
    return acc;
  },
  {} as Record<string, ExerciseItem>
);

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
  const seen = new Set<string>();

  const addEntry = (entry: ExternalMediaEntry) => {
    if (seen.has(entry.url)) return;
    seen.add(entry.url);
    entries.push(entry);
  };

  for (const routine of [WEEKLY_ROUTINE, PROFILE_2_WEEKLY_ROUTINE]) {
    for (const day of routine) {
      if (day.warmupExamples) {
        for (const item of day.warmupExamples) {
          addEntry({
            url: buildExerciseGifUrl(item.gifPath),
            cacheName: 'exercise-gifs-v1',
          });
        }
      }
      if (day.cooldownExamples) {
        for (const item of day.cooldownExamples) {
          addEntry({
            url: buildExerciseGifUrl(item.gifPath),
            cacheName: 'exercise-gifs-v1',
          });
        }
      }
      if (day.optionalPostCardio?.examples) {
        for (const item of day.optionalPostCardio.examples) {
          addEntry({
            url: buildExerciseGifUrl(item.gifPath),
            cacheName: 'exercise-gifs-v1',
          });
        }
      }
      if (day.cardioBlocks) {
        for (const block of day.cardioBlocks) {
          if (!block.examples) continue;
          for (const item of block.examples) {
            addEntry({
              url: buildExerciseGifUrl(item.gifPath),
              cacheName: 'exercise-gifs-v1',
            });
          }
        }
      }
      if (!day.exercises) continue;
      for (const ex of day.exercises) {
        addEntry({
          url: buildExerciseImageUrl(ex.images[0]),
          cacheName: 'exercise-photos-v1',
        });
        addEntry({
          url: buildExerciseImageUrl(ex.images[1]),
          cacheName: 'exercise-photos-v1',
        });
        addEntry({
          url: buildExerciseGifUrl(ex.gifPath),
          cacheName: 'exercise-gifs-v1',
        });
      }
    }
  }
  return entries;
}

export const TOTAL_EXTERNAL_MEDIA_COUNT = getAllExternalMediaEntries().length;
