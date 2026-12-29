import { ModuleInfo } from '../types';

export const MODULES: ModuleInfo[] = [
  {
    id: 'mod1',
    order: '01',
    shortTitle: 'Fundamentos y signos',
    title: 'Fundamentos y Regla de Signos',
    description:
      'Adición, sustracción, multiplicación y división de naturales y enteros. Práctica directa de la regla de signos y del signo del mayor valor absoluto.',
    topics: [
      'Operaciones básicas de naturales',
      'Suma y resta de enteros (SVM)',
      'Doble signo negativo: a − (−b)',
      'Multiplicación y división con signos',
    ],
    available: true,
    pdfRefs: 'Taller de Matemáticas Básica · Actividades 1, 3 y 4',
  },
  {
    id: 'mod2',
    order: '02',
    shortTitle: 'Operatoria combinada',
    title: 'Jerarquía y Operatoria Combinada',
    description:
      'Orden de resolución PAPOMUDAS con números negativos y signos de agrupación anidados: paréntesis ( ), corchetes [ ] y llaves { }.',
    topics: [
      'Jerarquía PA-PO-MU-D-A-S',
      'Multiplicación y división de izquierda a derecha',
      'Paréntesis, corchetes y llaves anidados',
      'Cadenas con enteros negativos',
    ],
    available: true,
    pdfRefs: 'Taller Act. 5 y Guía Operatoria Combinada',
  },
  {
    id: 'mod3',
    order: '03',
    shortTitle: 'Problemas aplicados',
    title: 'Problemas Aplicados con Respuesta Escrita',
    description:
      'Situaciones reales con preguntas encadenadas: temperaturas bajo cero, saldos bancarios, ascensores, profundidad marina y reposición de stock.',
    topics: [
      'Temperaturas y variaciones diarias (°C)',
      'Saldos bancarios, deudas y déficit ($)',
      'Ascensores y pisos subterráneos',
      'Buceo y control de stock en farmacia',
    ],
    available: true,
    pdfRefs: 'Guía Operatoria Combinada · Problemas 1 al 7',
  },
  {
    id: 'mod4',
    order: '04',
    shortTitle: 'Razones y porcentajes',
    title: 'Razones, Proporciones, Porcentajes y Estadística',
    description:
      'Estructura modular preparada para incorporar los siguientes contenidos del programa Técnico Social sin modificar tu historial actual.',
    topics: [
      'Razones y proporciones directas e inversas',
      'Porcentajes, descuentos y presupuestos',
      'Tablas de frecuencia e interpretación de gráficos',
      'Media, mediana y moda en datos sociales',
    ],
    available: false,
    plannedSubtopics: [
      {
        title: 'Razones y proporciones',
        detail: 'Comparación de cantidades, regla de tres simple y reparto proporcional en contextos comunitarios.',
      },
      {
        title: 'Porcentajes aplicados',
        detail: 'Cálculo de variaciones porcentuales, cobertura de beneficios sociales, subsidios y presupuestos familiares.',
      },
      {
        title: 'Estadística básica descriptiva',
        detail: 'Lectura de tablas de frecuencia, porcentajes acumulados, promedio (media), mediana y moda.',
      },
      {
        title: 'Evaluación contextualizada',
        detail: 'Ejercicios de respuesta escrita con validación flexible, pistas progresivas y desglose paso a paso.',
      },
    ],
  },
];

export const MODULE_MAP = Object.fromEntries(
  MODULES.map((m) => [m.id, m])
) as Record<ModuleInfo['id'], ModuleInfo>;
