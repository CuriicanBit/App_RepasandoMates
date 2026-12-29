import { ModuleId } from '../types';

export interface TheoryExample {
  title: string;
  expression: string;
  steps: string[];
  result: string;
}

export interface TheoryLesson {
  id: string;
  moduleId: ModuleId;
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
  {
    id: 'm4-razones-proporciones',
    moduleId: 'mod4',
    title: '1. Razones, regla de tres y reparto proporcional',
    summary:
      'Una razón compara dos cantidades mediante división (ejemplo: 2 mujeres por cada 3 hombres, escrito 2:3). Una proporción iguala dos razones y nos permite resolver reglas de tres y repartos justos.',
    keyPoints: [
      {
        label: 'Simplificar una razón',
        detail: 'Divide ambos números por el mismo divisor hasta que no puedan reducirse más. Ejemplo: 12:18 → dividimos por 6 → 2:3.',
      },
      {
        label: 'Regla de tres directa',
        detail: 'Si al aumentar una cantidad la otra también aumenta en la misma medida (más familias = más cajas), multiplica en cruz y divide por el número que sobra.',
      },
      {
        label: 'Método del valor de 1 parte (reparto)',
        detail: 'Suma las partes (ejemplo: 2 + 3 = 5 partes iguales). Divide el total por esas partes para hallar cuánto vale 1 parte, y luego multiplica para cada grupo.',
      },
      {
        label: 'Comprobación infalible',
        detail: 'En todo reparto proporcional, la suma de lo que recibe cada grupo debe ser exactamente igual al monto total inicial.',
      },
    ],
    signTable: {
      caption: 'Resumen rápido de fórmulas con palabras simples',
      headers: ['Concepto', 'Cómo se calcula', 'Ejemplo cotidiano'],
      rows: [
        ['Razón a:b', 'Comparar a con b y simplificar', '8 talleres y 12 socios → 8:12 = 2:3'],
        ['Regla de tres', '(dato cruzado × cantidad) : referencia', '4 cajas para 2 familias → 6 familias necesitan 12 cajas'],
        ['Reparto proporcional', 'Total : suma de partes = valor de 1 parte', '$100.000 en razón 2:3 → $20.000 por parte ($40.000 y $60.000)'],
      ],
    },
    examples: [
      {
        title: 'Reparto de fondo vecinal según familias',
        expression: '$150.000 entre 2 y 3 familias',
        steps: [
          'Sumamos las partes totales: 2 + 3 = 5 partes iguales.',
          'Calculamos el valor de 1 parte: $150.000 : 5 = $30.000.',
          'Grupo de 2 familias: 2 × $30.000 = $60.000.',
          'Grupo de 3 familias: 3 × $30.000 = $90.000.',
          'Comprobamos: $60.000 + $90.000 = $150.000.',
        ],
        result: '$60.000 y $90.000',
      },
    ],
  },
  {
    id: 'm4-porcentajes',
    moduleId: 'mod4',
    title: '2. Porcentajes, descuentos, aumentos y presupuestos',
    summary:
      'La palabra "por ciento" (%) significa simplemente "de cada 100". Así, 25% quiere decir 25 de cada 100 (un cuarto del total). Nos sirve para leer presupuestos familiares, subsidios y rebajas.',
    keyPoints: [
      {
        label: 'Calcular el p% de un total',
        detail: 'Multiplica el total por el porcentaje y divide por 100. Atajo útil: el 10% siempre se calcula quitando un cero (dividir por 10).',
      },
      {
        label: '¿Qué % representa una parte?',
        detail: 'Divide la parte por el total y multiplica por 100: (parte : total) × 100.',
      },
      {
        label: 'Descuento porcentual',
        detail: 'Primero calcula cuánto dinero es el descuento, y luego réstalo al precio original.',
      },
      {
        label: 'Aumento porcentual',
        detail: 'Primero calcula cuánto dinero es el aumento, y luego súmalo al valor original.',
      },
    ],
    signTable: {
      caption: 'Atajos mentales muy útiles en la vida diaria',
      headers: ['Porcentaje', 'Equivalencia fácil', 'Ejemplo con $80.000'],
      rows: [
        ['10%', 'Dividir por 10', '$8.000'],
        ['25%', 'Dividir por 4 (la mitad de la mitad)', '$20.000'],
        ['50%', 'Dividir por 2 (la mitad)', '$40.000'],
        ['75%', 'Tres veces el 25%', '$60.000'],
      ],
    },
    examples: [
      {
        title: 'Descuento en feria o farmacia comunitaria',
        expression: '20% de descuento en $45.000',
        steps: [
          'Calculamos el 10% de $45.000: es $4.500.',
          'Como 20% es el doble de 10%, el descuento es 2 × $4.500 = $9.000.',
          'Restamos el descuento al precio original: $45.000 − $9.000 = $36.000.',
        ],
        result: 'Descuento: $9.000 · Precio final: $36.000',
      },
    ],
  },
  {
    id: 'm4-tablas-graficos',
    moduleId: 'mod4',
    title: '3. Tablas de frecuencia e interpretación de gráficos',
    summary:
      'En Trabajo Social se hacen encuestas en barrios y juntas de vecinos. Una tabla de frecuencia ordena las respuestas para ver rápido cuántos eligieron cada opción y qué porcentaje representan.',
    keyPoints: [
      {
        label: 'Frecuencia absoluta (f)',
        detail: 'Es la cantidad exacta de personas o familias que dieron una respuesta. La suma de todas las frecuencias es el total encuestado (n).',
      },
      {
        label: 'Frecuencia relativa porcentual (%)',
        detail: 'Indica qué parte del total representa cada categoría: (f : total) × 100. Todas las filas juntas suman 100%.',
      },
      {
        label: 'Frecuencia acumulada',
        detail: 'Es la suma que va creciendo fila por fila desde arriba hasta llegar al total de encuestados.',
      },
      {
        label: 'Cómo leer un gráfico de barras',
        detail: 'Observa el título, la unidad del eje vertical y qué barra es más alta (mayor frecuencia) o más baja.',
      },
    ],
    examples: [
      {
        title: 'Encuesta en junta de vecinos (40 familias)',
        expression: '16 familias piden talleres de oficio',
        steps: [
          'Total de familias encuestadas: 40.',
          'Frecuencia de "talleres de oficio": 16 familias.',
          'Porcentaje: (16 : 40) × 100 = 0,4 × 100 = 40%.',
        ],
        result: '40% de las familias',
      },
    ],
  },
  {
    id: 'm4-medidas-centrales',
    moduleId: 'mod4',
    title: '4. Media (promedio), mediana y moda',
    summary:
      'Son tres formas de resumir un grupo de datos con un solo número representativo. Cada una responde a una pregunta distinta y es muy usada en informes sociales.',
    keyPoints: [
      {
        label: 'Media o promedio',
        detail: 'Suma todos los datos y divide por la cantidad total de datos.',
      },
      {
        label: 'Mediana (el valor del centro)',
        detail: '¡Primero SIEMPRE ordena los datos de menor a mayor! Si hay cantidad impar, es el número justo del medio. Si hay cantidad par, promedia los dos del centro.',
      },
      {
        label: 'Moda (el más repetido)',
        detail: 'Es el dato que aparece más veces. No requiere ordenar ni sumar, solo contar repeticiones.',
      },
      {
        label: 'Error frecuente',
        detail: 'Calcular la mediana sin haber ordenado los datos antes. Siempre ordénalos de menor a mayor primero.',
      },
    ],
    examples: [
      {
        title: 'Edades de 5 vecinos en un comité',
        expression: 'Datos: 56, 48, 36, 48, 42',
        steps: [
          'Ordenamos de menor a mayor: 36, 42, 48, 48, 56.',
          'Media: (36 + 42 + 48 + 48 + 56) : 5 = 230 : 5 = 46 años.',
          'Mediana (el dato justo del medio, posición 3): 48 años.',
          'Moda (el número que más se repite): 48 años.',
        ],
        result: 'Media: 46 · Mediana: 48 · Moda: 48',
      },
    ],
  },
];
