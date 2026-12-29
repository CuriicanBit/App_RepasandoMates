import { ModuleId } from '../types';

export interface TheoryExample {
  title: string;
  expression: string;
  steps: string[];
  result: string;
}

export interface TheoryLesson {
  id: string;
  moduleId: Exclude<ModuleId, 'mod4'>;
  title: string;
  summary: string;
  keyPoints: { label: string; detail: string }[];
  signTable?: {
    caption: string;
    headers: string[];
    rows: string[][];
    note?: string;
  };
  examples: TheoryExample[];
}

export const THEORY_LESSONS: TheoryLesson[] = [
  {
    id: 'm1-suma-resta',
    moduleId: 'mod1',
    title: 'Adición y sustracción de números enteros',
    summary:
      'Para sumar o restar enteros no se usa la regla de "menos por menos es más". En suma y resta manda la comparación de valores absolutos (SVM).',
    keyPoints: [
      {
        label: 'Signos iguales',
        detail: 'Se suman los valores absolutos y se conserva el mismo signo.',
      },
      {
        label: 'Signos distintos',
        detail: 'Se restan los valores absolutos (el mayor menos el menor) y se conserva el signo del mayor valor absoluto (SVM).',
      },
      {
        label: 'Restar un negativo',
        detail: 'Un signo menos delante de un paréntesis negativo transforma la resta en suma: a − (−b) = a + b.',
      },
      {
        label: 'Sumar un negativo',
        detail: 'Sumar un número negativo equivale a restar su valor positivo: a + (−b) = a − b.',
      },
    ],
    signTable: {
      caption: 'Resumen para suma y resta (SVM = Signo del mayor valor absoluto)',
      headers: ['Operación', '¿Qué hago con los números?', 'Signo del resultado'],
      rows: [
        ['(+) + (+)', 'Sumo sus valores', 'Positivo (+)'],
        ['(−) + (−)', 'Sumo sus valores', 'Negativo (−)'],
        ['(+) + (−) o (−) + (+)', 'Resto sus valores (mayor − menor)', 'SVM (el que está más lejos de 0)'],
        ['a − (−b)', 'Transformo en a + b y resuelvo', 'Según la regla de suma'],
      ],
      note: 'Aclaración pedagógica: en algunas guías impresas aparece un error de imprenta en la tabla de resta. Al restar dos negativos como (−15) − (−8), primero pasa a (−15) + 8 y el resultado es −7.',
    },
    examples: [
      {
        title: 'Suma de dos negativos',
        expression: '(−12) + (−9)',
        steps: [
          'Ambos números tienen signo negativo (signos iguales).',
          'Sumamos sus valores absolutos: 12 + 9 = 21.',
          'Conservamos el signo negativo.',
        ],
        result: '−21',
      },
      {
        title: 'Resta de un número negativo',
        expression: '(−15) − (−8)',
        steps: [
          'Eliminamos el doble signo negativo: − (−8) pasa a + 8.',
          'Nos queda (−15) + 8 (signos distintos).',
          'Restamos: 15 − 8 = 7. Como 15 > 8, se conserva el signo de −15 (SVM).',
        ],
        result: '−7',
      },
    ],
  },
  {
    id: 'm1-mult-div',
    moduleId: 'mod1',
    title: 'Multiplicación y división de enteros',
    summary:
      'Aquí sí aplica la regla clásica de signos: si ambos factores tienen igual signo, el resultado es positivo; si tienen distinto signo, es negativo.',
    keyPoints: [
      {
        label: 'Igual signo → Positivo',
        detail: '(+) × (+) = (+)  y  (−) × (−) = (+). Lo mismo vale para la división (:).',
      },
      {
        label: 'Distinto signo → Negativo',
        detail: '(+) × (−) = (−)  y  (−) × (+) = (−). Lo mismo vale para la división (:).',
      },
      {
        label: 'Divide o multiplica primero el módulo',
        detail: 'Calcula el número sin signos y luego asigna el signo según la tabla para evitar equivocaciones.',
      },
    ],
    signTable: {
      caption: 'Regla de signos para multiplicación (× o *) y división (: o ÷)',
      headers: ['Signo 1', 'Signo 2', 'Resultado', 'Ejemplo'],
      rows: [
        ['+', '+', '+ (positivo)', '6 × 4 = 24'],
        ['−', '−', '+ (positivo)', '(−72) : (−8) = 9'],
        ['+', '−', '− (negativo)', '48 : (−6) = −8'],
        ['−', '+', '− (negativo)', '(−9) × 4 = −36'],
      ],
    },
    examples: [
      {
        title: 'Multiplicación de negativos',
        expression: '(−9) × (−4)',
        steps: [
          'Signos iguales (−) y (−) → resultado positivo (+).',
          'Multiplicamos valores: 9 × 4 = 36.',
        ],
        result: '36',
      },
      {
        title: 'División con signos distintos',
        expression: '48 : (−6)',
        steps: [
          'Signos distintos (+) y (−) → resultado negativo (−).',
          'Dividimos valores: 48 : 6 = 8.',
        ],
        result: '−8',
      },
    ],
  },
  {
    id: 'm2-papomudas',
    moduleId: 'mod2',
    title: 'Orden de operaciones: PAPOMUDAS',
    summary:
      'Cuando aparecen varias operaciones en una misma expresión, debemos resolverlas en un orden estricto para obtener siempre el mismo resultado correcto.',
    keyPoints: [
      {
        label: 'PA · Paréntesis',
        detail: 'Siempre desde el más interior hacia el más exterior: primero ( ), luego [ ] y finalmente { }.',
      },
      {
        label: 'PO · Potencias',
        detail: 'Se resuelven después de los paréntesis (en esta nivelación se introducen principalmente en módulos posteriores).',
      },
      {
        label: 'MU · Multiplicación y D · División',
        detail: 'Tienen la MISMA prioridad. Se resuelven estrictamente de izquierda a derecha conforme aparecen.',
      },
      {
        label: 'A · Adición y S · Sustracción',
        detail: 'Tienen la MISMA prioridad y se resuelven al final, también de izquierda a derecha.',
      },
    ],
    signTable: {
      caption: 'Error frecuente en multiplicación y división',
      headers: ['Expresión', 'Orden correcto (izq. a der.)', 'Resultado correcto', 'Error común'],
      rows: [
        ['36 : 3 × 2', 'Primero 36 : 3 = 12, luego 12 × 2', '24', 'Hacer 3 × 2 primero y obtener 6'],
        ['8 + 5 × 3', 'Primero 5 × 3 = 15, luego 8 + 15', '23', 'Sumar 8 + 5 = 13 y luego × 3'],
      ],
    },
    examples: [
      {
        title: 'Agrupaciones anidadas con negativos',
        expression: '64 : (−8) − 3 × [4 − (−6)]',
        steps: [
          'Resolvemos el corchete [4 − (−6)] = [4 + 6] = 10.',
          'Queda 64 : (−8) − 3 × 10.',
          'Resolvemos división y multiplicación: 64 : (−8) = −8  y  3 × 10 = 30.',
          'Finalmente restamos: −8 − 30 = −38.',
        ],
        result: '−38',
      },
      {
        title: 'Con llaves, corchetes y paréntesis',
        expression: '{(−6) × [5 − 9] + 20} : (−4) + 12',
        steps: [
          'Corchete interior: [5 − 9] = −4.',
          'Multiplicación dentro de llaves: (−6) × (−4) = 24.',
          'Suma dentro de llaves: {24 + 20} = 44.',
          'División: 44 : (−4) = −11.',
          'Suma final: −11 + 12 = 1.',
        ],
        result: '1',
      },
    ],
  },
  {
    id: 'm3-estrategia',
    moduleId: 'mod3',
    title: 'Cómo traducir y responder problemas de texto',
    summary:
      'En problemas aplicados, el número aislado no basta: el signo y la redacción explican la situación real (temperatura bajo cero, deuda bancaria, profundidad o stock faltante).',
    keyPoints: [
      {
        label: 'Palabras que suman (+)',
        detail: 'Aumentó, subió, ascendió, depósito, transferencia recibida, ingreso, cajas recibidas.',
      },
      {
        label: 'Palabras que restan (−)',
        detail: 'Descendió, bajó, bajo cero, bajo el nivel del mar, compra, gasto, pago de cuenta, deuda, déficit, entregó.',
      },
      {
        label: 'Cómo responder cada pregunta',
        detail: 'Incluye el número con su signo o contexto y la unidad correspondiente. Ejemplo: "−2 °C" o "2 grados bajo cero"; "Queda con una deuda de $4.000".',
      },
      {
        label: 'Preguntas de recorrido o distancia',
        detail: 'Cuando preguntan "¿cuántos pisos subió?" o "¿cuántos metros necesita ascender?", la distancia siempre se responde como número positivo.',
      },
    ],
    examples: [
      {
        title: 'Ejemplo de temperatura encadenada',
        expression: 'Madrugada −4 °C, sube 9 °C, baja 7 °C',
        steps: [
          'Temperatura en la mañana: −4 + 9 = 5 °C (5 grados sobre cero).',
          'Temperatura al finalizar el día: 5 − 7 = −2 °C (2 grados bajo cero).',
        ],
        result: 'Mañana: 5 °C · Final del día: −2 °C',
      },
      {
        title: 'Ejemplo de saldo bancario con conclusión',
        expression: 'Inicial $35.000 − $42.000 + $18.000 − $15.000',
        steps: [
          '35.000 − 42.000 = −7.000.',
          '−7.000 + 18.000 = 11.000.',
          '11.000 − 15.000 = −4.000.',
          'Como el saldo es negativo, queda con una deuda de $4.000.',
        ],
        result: 'Saldo: −$4.000 · Conclusión: Queda con deuda de $4.000',
      },
    ],
  },
];
