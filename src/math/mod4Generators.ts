import { Difficulty, Exercise } from '../types';
import { fmtDecimalCL, fmtIntCL, fmtMoneyCL, makeId } from './format';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function calcMean(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function calcMedian(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  if (s.length % 2 === 1) return s[mid];
  return (s[mid - 1] + s[mid]) / 2;
}

function calcModes(values: number[]): number[] {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let maxC = 0;
  for (const c of counts.values()) if (c > maxC) maxC = c;
  return [...counts.entries()]
    .filter(([, c]) => c === maxC)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

const COMMUNES = [
  'Maipú',
  'Puente Alto',
  'Valparaíso',
  'Concepción',
  'La Serena',
  'Temuco',
  'Rancagua',
  'Talca',
  'Puerto Montt',
  'Coquimbo',
  'Chillán',
  'Valdivia',
];

// ================= 1. RAZONES, PROPORCIONES, REGLA DE TRES Y REPARTO =================

function genM4RatioSimple(difficulty: Difficulty): Exercise {
  const [baseA, baseB] = pick<[number, number]>([
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
  ]);
  const factor = difficulty === 'basico' ? randInt(2, 5) : randInt(3, 8);
  const a = baseA * factor;
  const b = baseB * factor;
  const d = gcd(a, b);
  const sA = a / d;
  const sB = b / d;
  const total = a + b;
  const commune = pick(COMMUNES);

  const scenario = pick([
    {
      title: `Razón de participantes en ${commune}`,
      prompt: `En un taller comunitario de la junta de vecinos de ${commune} participan ${a} mujeres y ${b} hombres.`,
      q1: 'Escribe la razón entre mujeres y hombres en su forma más simple.',
      q2: '¿Cuántas personas participaron en total?',
    },
    {
      title: `Distribución de atenciones en ${commune}`,
      prompt: `En un centro social de ${commune} se realizaron ${a} atenciones presenciales y ${b} atenciones telefónicas durante la semana.`,
      q1: 'Escribe la razón entre atenciones presenciales y telefónicas simplificada al máximo.',
      q2: '¿Cuántas atenciones se realizaron en total?',
    },
  ]);

  return {
    id: makeId('m4'),
    signature: `m4-ratio-${a}-${b}-${scenario.title.slice(0, 12)}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Razones y simplificación',
    title: scenario.title,
    prompt: scenario.prompt,
    expectedDisplay: `Razón: ${sA}:${sB} · Total: ${total}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: scenario.q1,
        placeholder: `Ej: ${sA}:${sB} o ${sA} a ${sB}`,
        exampleHint: `${sA}:${sB} o ${sA} a ${sB}`,
        kind: 'ratio',
        expectedNumber: sA,
        expectedRatio: [sA, sB],
        canonicalAnswer: `${sA}:${sB}`,
      },
      {
        id: 'q2',
        prompt: scenario.q2,
        placeholder: `Ej: ${total}`,
        exampleHint: `${total}`,
        kind: 'count_unit',
        expectedNumber: total,
        canonicalAnswer: `${total}`,
      },
    ],
    hints: [
      `Primero escribe la comparación en el mismo orden que pide la pregunta: ${a}:${b}.`,
      `Busca el número más grande que divida exactamente tanto a ${a} como a ${b} (es ${d}).`,
    ],
    steps: [
      {
        title: 'Planteamos la razón inicial',
        expression: `${a}:${b}`,
        explanation: 'Respetamos el orden exacto en que se nombran las dos cantidades.',
      },
      {
        title: 'Simplificamos dividiendo ambos números por el mismo divisor',
        expression: `(${a} : ${d}) : (${b} : ${d}) = ${sA}:${sB}`,
        explanation: `${sA} y ${sB} ya no comparten divisores mayores que 1, por lo que está simplificada.`,
      },
      {
        title: 'Calculamos el total',
        expression: `${a} + ${b} = ${total}`,
        explanation: 'Sumamos ambas cantidades para obtener el total del grupo.',
      },
    ],
    visual: {
      type: 'proportion_bars',
      title: 'Comparación en partes iguales',
      totalLabel: `Total: ${total}`,
      segments: [
        { label: 'Primera cantidad', parts: sA, valueLabel: `${a}` },
        { label: 'Segunda cantidad', parts: sB, valueLabel: `${b}` },
      ],
    },
    templateKey: 'm4_ratio_simple',
  };
}

function genM4RuleOfThree(difficulty: Difficulty): Exercise {
  const unitRef = pick([2, 3, 4, 5]);
  const perGroup = randInt(2, 6);
  const itemsRef = unitRef * perGroup;
  const multiplier = difficulty === 'basico' ? randInt(2, 5) : randInt(3, 8);
  const target = unitRef * multiplier;
  const result = target * perGroup;
  const commune = pick(COMMUNES);

  const scenarios = [
    {
      title: `Cajas de mercadería en ${commune}`,
      prompt: `Para apoyar a ${unitRef} familias se preparan ${itemsRef} cajas de mercadería durante el mes. Si todas las familias reciben la misma cantidad, ¿cuántas cajas se necesitan para ${target} familias?`,
      q1Prompt: `¿Cuántas cajas se necesitan para ${target} familias?`,
      unitWord: 'cajas',
      extraPrompt: '¿Cuántas cajas recibe cada familia?',
      extraAnswer: perGroup,
      extraHint: `${perGroup} cajas`,
    },
    {
      title: `Raciones en olla común de ${commune}`,
      prompt: `En una olla común de ${commune}, ${unitRef} kilos de arroz alcanzan para preparar ${itemsRef} porciones. Manteniendo la misma proporción, ¿cuántas porciones se logran con ${target} kilos de arroz?`,
      q1Prompt: `¿Cuántas porciones se logran con ${target} kilos?`,
      unitWord: 'porciones',
      extraPrompt: '¿Cuántas porciones rinde 1 solo kilo de arroz?',
      extraAnswer: perGroup,
      extraHint: `${perGroup} porciones`,
    },
  ];
  const sc = pick(scenarios);

  return {
    id: makeId('m4'),
    signature: `m4-r3-${unitRef}-${perGroup}-${target}-${sc.unitWord}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Regla de tres directa',
    title: sc.title,
    prompt: sc.prompt,
    expectedDisplay: `1 unidad: ${perGroup} ${sc.unitWord} · Total: ${result} ${sc.unitWord}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: sc.extraPrompt,
        placeholder: `Ej: ${sc.extraHint}`,
        exampleHint: sc.extraHint,
        kind: 'count_unit',
        expectedNumber: sc.extraAnswer,
        canonicalAnswer: `${sc.extraAnswer} ${sc.unitWord}`,
      },
      {
        id: 'q2',
        prompt: sc.q1Prompt,
        placeholder: `Ej: ${result} ${sc.unitWord}`,
        exampleHint: `${result} ${sc.unitWord}`,
        kind: 'count_unit',
        expectedNumber: result,
        canonicalAnswer: `${result} ${sc.unitWord}`,
      },
    ],
    hints: [
      `Primero averigua cuánto corresponde a 1 sola unidad dividiendo ${itemsRef} : ${unitRef}.`,
      `Luego multiplica ese valor por ${target} para hallar el total.`,
      `También puedes usar regla de tres: (${itemsRef} × ${target}) : ${unitRef}.`,
    ],
    steps: [
      {
        title: 'Buscamos el valor unitario (para 1)',
        expression: `${itemsRef} : ${unitRef} = ${perGroup} ${sc.unitWord}`,
        explanation: `Dividiendo encontramos cuántas ${sc.unitWord} corresponden a cada unidad.`,
      },
      {
        title: `Multiplicamos por ${target}`,
        expression: `${perGroup} × ${target} = ${result} ${sc.unitWord}`,
        explanation: 'Como la relación es directa, más unidades requieren proporcionalmente más cantidad.',
      },
      {
        title: 'Comprobación con regla de tres',
        expression: `(${itemsRef} × ${target}) : ${unitRef} = ${result}`,
        explanation: 'Ambas formas entregan exactamente el mismo resultado.',
      },
    ],
    templateKey: 'm4_rule_of_three',
  };
}

function genM4ProportionalShare(difficulty: Difficulty): Exercise {
  const isThreeGroups = difficulty === 'desafio';
  const commune = pick(COMMUNES);

  if (isThreeGroups) {
    const [p1, p2, p3] = pick<[number, number, number]>([
      [1, 2, 3],
      [2, 3, 5],
      [1, 3, 4],
      [2, 2, 4],
    ]);
    const totalParts = p1 + p2 + p3;
    const partValue = randInt(3, 12) * 5000; // $15.000 to $60.000 per part
    const totalFund = partValue * totalParts;
    const a1 = p1 * partValue;
    const a2 = p2 * partValue;
    const a3 = p3 * partValue;

    return {
      id: makeId('m4'),
      signature: `m4-share3-${p1}-${p2}-${p3}-${partValue}`,
      moduleId: 'mod4',
      difficulty,
      source: 'generado',
      category: 'Reparto proporcional (3 grupos)',
      title: `Fondo vecinal en ${commune}`,
      prompt: `La municipalidad entrega un fondo de ${fmtMoneyCL(totalFund)} para repartir de forma proporcional entre tres comités vecinales según su número de socios en razón ${p1}:${p2}:${p3} (Comité Norte, Comité Centro y Comité Sur).`,
      expectedDisplay: `1 parte: ${fmtMoneyCL(partValue)} · Norte: ${fmtMoneyCL(a1)} · Centro: ${fmtMoneyCL(a2)} · Sur: ${fmtMoneyCL(a3)}`,
      subQuestions: [
        {
          id: 'q1',
          prompt: '¿Cuánto dinero recibe el Comité Norte?',
          placeholder: `Ej: ${fmtMoneyCL(a1)}`,
          exampleHint: fmtMoneyCL(a1),
          kind: 'currency_clp',
          expectedNumber: a1,
          canonicalAnswer: fmtMoneyCL(a1),
        },
        {
          id: 'q2',
          prompt: '¿Cuánto dinero recibe el Comité Centro?',
          placeholder: `Ej: ${fmtMoneyCL(a2)}`,
          exampleHint: fmtMoneyCL(a2),
          kind: 'currency_clp',
          expectedNumber: a2,
          canonicalAnswer: fmtMoneyCL(a2),
        },
        {
          id: 'q3',
          prompt: '¿Cuánto dinero recibe el Comité Sur?',
          placeholder: `Ej: ${fmtMoneyCL(a3)}`,
          exampleHint: fmtMoneyCL(a3),
          kind: 'currency_clp',
          expectedNumber: a3,
          canonicalAnswer: fmtMoneyCL(a3),
        },
      ],
      hints: [
        `Primero suma todas las partes: ${p1} + ${p2} + ${p3} = ${totalParts} partes iguales.`,
        `Divide el fondo total (${fmtMoneyCL(totalFund)}) por ${totalParts} para saber cuánto vale 1 parte.`,
        'Multiplica el valor de 1 parte por cada número de la razón.',
      ],
      steps: [
        {
          title: 'Sumamos las partes',
          expression: `${p1} + ${p2} + ${p3} = ${totalParts} partes`,
          explanation: 'El fondo completo se divide en esas partes iguales.',
        },
        {
          title: 'Valor de 1 parte',
          expression: `${fmtMoneyCL(totalFund)} : ${totalParts} = ${fmtMoneyCL(partValue)}`,
          explanation: `Cada parte equivale a ${fmtMoneyCL(partValue)}.`,
        },
        {
          title: 'Monto para cada comité',
          expression: `Norte: ${fmtMoneyCL(a1)} · Centro: ${fmtMoneyCL(a2)} · Sur: ${fmtMoneyCL(a3)}`,
          explanation: `Multiplicamos ${p1}, ${p2} y ${p3} por ${fmtMoneyCL(partValue)}. Comprobación: ${fmtMoneyCL(a1)} + ${fmtMoneyCL(a2)} + ${fmtMoneyCL(a3)} = ${fmtMoneyCL(totalFund)}.`,
        },
      ],
      visual: {
        type: 'proportion_bars',
        title: 'Reparto proporcional del fondo vecinal',
        totalLabel: `Total: ${fmtMoneyCL(totalFund)}`,
        segments: [
          { label: 'Comité Norte', parts: p1, value: a1 },
          { label: 'Comité Centro', parts: p2, value: a2 },
          { label: 'Comité Sur', parts: p3, value: a3 },
        ],
      },
      templateKey: 'm4_proportional_share',
    };
  }

  // Two-group proportional share (basico / intermedio)
  const [p1, p2] = pick<[number, number]>([
    [1, 2],
    [2, 3],
    [1, 3],
    [3, 5],
    [2, 5],
  ]);
  const totalParts = p1 + p2;
  const partValue = randInt(4, 15) * 5000;
  const totalFund = partValue * totalParts;
  const a1 = p1 * partValue;
  const a2 = p2 * partValue;

  return {
    id: makeId('m4'),
    signature: `m4-share2-${p1}-${p2}-${partValue}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Reparto proporcional',
    title: `Reparto de ayuda social en ${commune}`,
    prompt: `Una junta de vecinos en ${commune} reparte ${fmtMoneyCL(totalFund)} en vales de gas entre dos grupos de familias según su cantidad de integrantes, en razón ${p1}:${p2} (Grupo A y Grupo B).`,
    expectedDisplay: `Grupo A: ${fmtMoneyCL(a1)} · Grupo B: ${fmtMoneyCL(a2)}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuánto dinero recibe el Grupo A?',
        placeholder: `Ej: ${fmtMoneyCL(a1)}`,
        exampleHint: fmtMoneyCL(a1),
        kind: 'currency_clp',
        expectedNumber: a1,
        canonicalAnswer: fmtMoneyCL(a1),
      },
      {
        id: 'q2',
        prompt: '¿Cuánto dinero recibe el Grupo B?',
        placeholder: `Ej: ${fmtMoneyCL(a2)}`,
        exampleHint: fmtMoneyCL(a2),
        kind: 'currency_clp',
        expectedNumber: a2,
        canonicalAnswer: fmtMoneyCL(a2),
      },
    ],
    hints: [
      `Suma las partes de la razón: ${p1} + ${p2} = ${totalParts} partes iguales.`,
      `Divide ${fmtMoneyCL(totalFund)} por ${totalParts} para conocer cuánto vale 1 parte.`,
    ],
    steps: [
      {
        title: 'Total de partes iguales',
        expression: `${p1} + ${p2} = ${totalParts} partes`,
        explanation: 'Entre los dos grupos se reparten exactamente estas partes.',
      },
      {
        title: 'Valor de 1 parte',
        expression: `${fmtMoneyCL(totalFund)} : ${totalParts} = ${fmtMoneyCL(partValue)}`,
        explanation: `Cada parte corresponde a ${fmtMoneyCL(partValue)}.`,
      },
      {
        title: 'Asignación a cada grupo',
        expression: `Grupo A: ${p1} × ${fmtMoneyCL(partValue)} = ${fmtMoneyCL(a1)} · Grupo B: ${p2} × ${fmtMoneyCL(partValue)} = ${fmtMoneyCL(a2)}`,
        explanation: `Comprobamos sumando: ${fmtMoneyCL(a1)} + ${fmtMoneyCL(a2)} = ${fmtMoneyCL(totalFund)}.`,
      },
    ],
    visual: {
      type: 'proportion_bars',
      title: 'Distribución del bono en partes iguales',
      totalLabel: `Total: ${fmtMoneyCL(totalFund)}`,
      segments: [
        { label: 'Grupo A', parts: p1, value: a1 },
        { label: 'Grupo B', parts: p2, value: a2 },
      ],
    },
    templateKey: 'm4_proportional_share',
  };
}

// ================= 2. PORCENTAJES, DESCUENTOS, AUMENTOS Y PRESUPUESTOS =================

function genM4PercentOfAmount(difficulty: Difficulty): Exercise {
  const pct =
    difficulty === 'basico'
      ? pick([10, 20, 25, 50, 75])
      : pick([15, 20, 25, 30, 35, 40, 60]);
  const base = randInt(4, 24) * 10000; // $40.000 to $240.000 (always clean integer for any multiple of 5%)
  const part = (base * pct) / 100;
  const remaining = base - part;
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-pct-of-${pct}-${base}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Porcentaje y presupuesto familiar',
    title: `Presupuesto mensual en ${commune}`,
    prompt: `Una familia de ${commune} tiene un ingreso mensual de ${fmtMoneyCL(base)} y destina exactamente el ${pct}% a alimentación.`,
    expectedDisplay: `Alimentación: ${fmtMoneyCL(part)} · Queda disponible: ${fmtMoneyCL(remaining)}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuánto dinero destina a alimentación?',
        placeholder: `Ej: ${fmtMoneyCL(part)}`,
        exampleHint: fmtMoneyCL(part),
        kind: 'currency_clp',
        expectedNumber: part,
        canonicalAnswer: fmtMoneyCL(part),
      },
      {
        id: 'q2',
        prompt: '¿Cuánto dinero le queda para el resto de los gastos del mes?',
        placeholder: `Ej: ${fmtMoneyCL(remaining)}`,
        exampleHint: fmtMoneyCL(remaining),
        kind: 'currency_clp',
        expectedNumber: remaining,
        canonicalAnswer: fmtMoneyCL(remaining),
      },
    ],
    hints: [
      `Atajo: el 10% de ${fmtMoneyCL(base)} se calcula quitando un cero (${fmtMoneyCL(base / 10)}).`,
      `También puedes multiplicar (${fmtMoneyCL(base)} × ${pct}) y dividir el resultado por 100.`,
      'Para saber lo que queda, resta el gasto de alimentación al ingreso total.',
    ],
    steps: [
      {
        title: `Calculamos el ${pct}% del ingreso`,
        expression: `(${fmtMoneyCL(base)} × ${pct}) : 100 = ${fmtMoneyCL(part)}`,
        explanation: `"${pct}%" significa ${pct} de cada 100 pesos.`,
      },
      {
        title: 'Dinero disponible para otros gastos',
        expression: `${fmtMoneyCL(base)} − ${fmtMoneyCL(part)} = ${fmtMoneyCL(remaining)}`,
        explanation: `Esto equivale al ${100 - pct}% restante del presupuesto familiar.`,
      },
    ],
    visual: {
      type: 'percent_bar',
      title: 'Distribución del ingreso familiar',
      totalLabel: `Total: ${fmtMoneyCL(base)} (100%)`,
      partLabel: `Alimentación: ${fmtMoneyCL(part)} (${pct}%)`,
      secondaryLabel: `Otros gastos: ${fmtMoneyCL(remaining)} (${100 - pct}%)`,
      percent: pct,
    },
    templateKey: 'm4_percent_of',
  };
}

function genM4WhatPercent(difficulty: Difficulty): Exercise {
  const pct =
    difficulty === 'basico'
      ? pick([10, 20, 25, 50, 75])
      : pick([15, 30, 35, 40, 45, 60, 65, 80]);
  const total = pick([20, 40, 60, 80, 100, 120, 200]);
  // Ensure clean integer part
  const adjustedTotal = (total * pct) % 100 === 0 ? total : 100;
  const part = (adjustedTotal * pct) / 100;
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-whatpct-${part}-${adjustedTotal}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Qué porcentaje representa',
    title: `Cobertura de beneficio social en ${commune}`,
    prompt: `En un barrio de ${commune} postularon ${adjustedTotal} familias a un subsidio de mejora térmica y ${part} familias resultaron seleccionadas.`,
    expectedDisplay: `Seleccionadas: ${pct}% · No seleccionadas: ${100 - pct}%`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Qué porcentaje de las familias postulantes fue seleccionado?',
        placeholder: `Ej: ${pct}%`,
        exampleHint: `${pct}%`,
        kind: 'percent',
        expectedNumber: pct,
        canonicalAnswer: `${pct}%`,
      },
      {
        id: 'q2',
        prompt: '¿Qué porcentaje quedó en lista de espera (no seleccionado)?',
        placeholder: `Ej: ${100 - pct}%`,
        exampleHint: `${100 - pct}%`,
        kind: 'percent',
        expectedNumber: 100 - pct,
        canonicalAnswer: `${100 - pct}%`,
      },
    ],
    hints: [
      `Divide la parte por el total: ${part} : ${adjustedTotal}.`,
      'Luego multiplica ese decimal por 100 para expresarlo como porcentaje (%).',
      'El porcentaje restante siempre es 100% menos el porcentaje obtenido.',
    ],
    steps: [
      {
        title: 'Calculamos la parte sobre el total',
        expression: `(${part} : ${adjustedTotal}) × 100 = ${pct}%`,
        explanation: `${part} de ${adjustedTotal} familias representan el ${pct}%.`,
      },
      {
        title: 'Porcentaje restante',
        expression: `100% − ${pct}% = ${100 - pct}%`,
        explanation: `Quedaron ${adjustedTotal - part} familias en espera, que equivalen al ${100 - pct}%.`,
      },
    ],
    visual: {
      type: 'percent_bar',
      title: 'Cobertura del subsidio barrial',
      totalLabel: `${adjustedTotal} familias postulantes (100%)`,
      partLabel: `Seleccionadas: ${part} (${pct}%)`,
      secondaryLabel: `En espera: ${adjustedTotal - part} (${100 - pct}%)`,
      percent: pct,
    },
    templateKey: 'm4_what_percent',
  };
}

function genM4DiscountOrIncrease(difficulty: Difficulty): Exercise {
  const isDiscount = Math.random() < 0.55;
  const pct =
    difficulty === 'basico'
      ? pick([10, 20, 25, 50])
      : pick([10, 15, 20, 25, 30, 40]);
  const original = randInt(4, 30) * 5000; // Clean multiples of $5.000
  const change = (original * pct) / 100;
  const finalPrice = isDiscount ? original - change : original + change;
  const commune = pick(COMMUNES);

  if (isDiscount) {
    return {
      id: makeId('m4'),
      signature: `m4-disc-${pct}-${original}`,
      moduleId: 'mod4',
      difficulty,
      source: 'generado',
      category: 'Descuento porcentual',
      title: `Descuento en farmacia comunitaria de ${commune}`,
      prompt: `En la farmacia comunitaria de ${commune}, un tratamiento cuesta originalmente ${fmtMoneyCL(original)}. Para adultos mayores inscritos se aplica un descuento del ${pct}%.`,
      expectedDisplay: `Descuento: ${fmtMoneyCL(change)} · Pago final: ${fmtMoneyCL(finalPrice)}`,
      subQuestions: [
        {
          id: 'q1',
          prompt: '¿De cuánto dinero es el descuento?',
          placeholder: `Ej: ${fmtMoneyCL(change)}`,
          exampleHint: fmtMoneyCL(change),
          kind: 'currency_clp',
          expectedNumber: change,
          canonicalAnswer: fmtMoneyCL(change),
        },
        {
          id: 'q2',
          prompt: '¿Cuánto se paga finalmente por el tratamiento?',
          placeholder: `Ej: ${fmtMoneyCL(finalPrice)}`,
          exampleHint: fmtMoneyCL(finalPrice),
          kind: 'currency_clp',
          expectedNumber: finalPrice,
          canonicalAnswer: fmtMoneyCL(finalPrice),
        },
      ],
      hints: [
        `Primero calcula el ${pct}% de ${fmtMoneyCL(original)}.`,
        'Como es un DESCUENTO, debes restar ese monto al precio original.',
      ],
      steps: [
        {
          title: 'Calculamos el descuento en pesos',
          expression: `(${fmtMoneyCL(original)} × ${pct}) : 100 = ${fmtMoneyCL(change)}`,
          explanation: `La rebaja del ${pct}% corresponde a ${fmtMoneyCL(change)}.`,
        },
        {
          title: 'Restamos al precio original',
          expression: `${fmtMoneyCL(original)} − ${fmtMoneyCL(change)} = ${fmtMoneyCL(finalPrice)}`,
          explanation: `El valor final con descuento es ${fmtMoneyCL(finalPrice)}.`,
        },
      ],
      visual: {
        type: 'percent_bar',
        title: 'Aplicación del descuento',
        totalLabel: `Precio original: ${fmtMoneyCL(original)}`,
        partLabel: `Descuento ${pct}%: ${fmtMoneyCL(change)}`,
        secondaryLabel: `Paga ${100 - pct}%: ${fmtMoneyCL(finalPrice)}`,
        percent: pct,
      },
      templateKey: 'm4_discount_increase',
    };
  }

  return {
    id: makeId('m4'),
    signature: `m4-inc-${pct}-${original}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Aumento porcentual',
    title: `Reajuste de aporte social en ${commune}`,
    prompt: `Un programa de apoyo familiar en ${commune} entregaba ${fmtMoneyCL(original)} mensuales. Este año tendrá un aumento del ${pct}%.`,
    expectedDisplay: `Aumento: ${fmtMoneyCL(change)} · Nuevo monto: ${fmtMoneyCL(finalPrice)}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿De cuánto dinero es el aumento?',
        placeholder: `Ej: ${fmtMoneyCL(change)}`,
        exampleHint: fmtMoneyCL(change),
        kind: 'currency_clp',
        expectedNumber: change,
        canonicalAnswer: fmtMoneyCL(change),
      },
      {
        id: 'q2',
        prompt: '¿Cuál será el nuevo monto mensual del aporte?',
        placeholder: `Ej: ${fmtMoneyCL(finalPrice)}`,
        exampleHint: fmtMoneyCL(finalPrice),
        kind: 'currency_clp',
        expectedNumber: finalPrice,
        canonicalAnswer: fmtMoneyCL(finalPrice),
      },
    ],
    hints: [
      `Primero calcula el ${pct}% de ${fmtMoneyCL(original)}.`,
      'Como es un AUMENTO, debes sumar ese monto al valor original.',
    ],
    steps: [
      {
        title: 'Calculamos el aumento en pesos',
        expression: `(${fmtMoneyCL(original)} × ${pct}) : 100 = ${fmtMoneyCL(change)}`,
        explanation: `El reajuste del ${pct}% equivale a ${fmtMoneyCL(change)}.`,
      },
      {
        title: 'Sumamos al monto inicial',
        expression: `${fmtMoneyCL(original)} + ${fmtMoneyCL(change)} = ${fmtMoneyCL(finalPrice)}`,
        explanation: `El nuevo aporte mensual será de ${fmtMoneyCL(finalPrice)}.`,
      },
    ],
    templateKey: 'm4_discount_increase',
  };
}

function genM4BudgetChallenge(): Exercise {
  const income = pick([400000, 500000, 600000, 800000]);
  const pctRent = pick([30, 35, 40]);
  const pctFood = pick([20, 25, 30]);
  const pctBills = pick([10, 15]);
  const rent = (income * pctRent) / 100;
  const food = (income * pctFood) / 100;
  const bills = (income * pctBills) / 100;
  const totalSpent = rent + food + bills;
  const pctLeft = 100 - (pctRent + pctFood + pctBills);
  const left = income - totalSpent;

  return {
    id: makeId('m4'),
    signature: `m4-budg-${income}-${pctRent}-${pctFood}-${pctBills}`,
    moduleId: 'mod4',
    difficulty: 'desafio',
    source: 'generado',
    category: 'Presupuesto familiar integrado',
    title: 'Planificación del presupuesto mensual',
    prompt: `Una familia tiene un ingreso líquido de ${fmtMoneyCL(income)}. Destina el ${pctRent}% a arriendo, el ${pctFood}% a alimentación y el ${pctBills}% a cuentas básicas (luz, agua y gas).`,
    expectedDisplay: `Gastado: ${fmtMoneyCL(totalSpent)} · Disponible: ${fmtMoneyCL(left)} (${pctLeft}%)`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Qué porcentaje del ingreso queda disponible después de esos tres gastos?',
        placeholder: `Ej: ${pctLeft}%`,
        exampleHint: `${pctLeft}%`,
        kind: 'percent',
        expectedNumber: pctLeft,
        canonicalAnswer: `${pctLeft}%`,
      },
      {
        id: 'q2',
        prompt: '¿Cuánto dinero en pesos queda disponible para transporte, salud y ahorro?',
        placeholder: `Ej: ${fmtMoneyCL(left)}`,
        exampleHint: fmtMoneyCL(left),
        kind: 'currency_clp',
        expectedNumber: left,
        canonicalAnswer: fmtMoneyCL(left),
      },
    ],
    hints: [
      `Suma los porcentajes gastados: ${pctRent}% + ${pctFood}% + ${pctBills}%.`,
      'Resta esa suma a 100% para saber qué porcentaje queda disponible.',
      `Calcula ese porcentaje sobre el ingreso total (${fmtMoneyCL(income)}).`,
    ],
    steps: [
      {
        title: 'Porcentaje gastado y porcentaje disponible',
        expression: `100% − (${pctRent}% + ${pctFood}% + ${pctBills}%) = ${pctLeft}%`,
        explanation: `Los tres gastos suman ${pctRent + pctFood + pctBills}% del ingreso.`,
      },
      {
        title: 'Montos por ítem',
        expression: `Arriendo ${fmtMoneyCL(rent)} + Alimentación ${fmtMoneyCL(food)} + Cuentas ${fmtMoneyCL(bills)} = ${fmtMoneyCL(totalSpent)}`,
        explanation: 'Cada porcentaje se calcula sobre el ingreso total.',
      },
      {
        title: 'Dinero disponible final',
        expression: `${fmtMoneyCL(income)} − ${fmtMoneyCL(totalSpent)} = ${fmtMoneyCL(left)}`,
        explanation: `También se comprueba directo: (${fmtMoneyCL(income)} × ${pctLeft}) : 100 = ${fmtMoneyCL(left)}.`,
      },
    ],
    visual: {
      type: 'bar_chart',
      title: 'Distribución del presupuesto familiar',
      unit: '$',
      bars: [
        { label: `Arriendo (${pctRent}%)`, value: rent },
        { label: `Alim. (${pctFood}%)`, value: food },
        { label: `Cuentas (${pctBills}%)`, value: bills },
        { label: `Disp. (${pctLeft}%)`, value: left, highlight: true },
      ],
    },
    templateKey: 'm4_budget_challenge',
  };
}

// ================= 3. TABLAS DE FRECUENCIA E INTERPRETACIÓN DE GRÁFICOS =================

function genM4BarChartRead(difficulty: Difficulty): Exercise {
  const categories = pick([
    ['Talleres', 'Salud', 'Seguridad', 'Plazas'],
    ['Alimentación', 'Gas', 'Medicamentos', 'Útiles'],
    ['Lunes', 'Martes', 'Miércoles', 'Jueves'],
  ]);
  // Use totals where every multiple of 5% yields an exact integer count and exact integer %
  const targetTotal = pick([40, 60, 80, 100, 200]);
  const pctList = pick([
    [40, 30, 20, 10],
    [45, 25, 20, 10],
    [35, 30, 20, 15],
    [50, 25, 15, 10],
  ]);
  const values = pctList.map((p) => (targetTotal * p) / 100);
  const sum = targetTotal;
  // Shuffle order so max isn't always first
  const pairs = categories.map((label, i) => ({ label, value: values[i], pct: pctList[i] }));
  pairs.sort(() => Math.random() - 0.5);
  const maxItem = [...pairs].sort((a, b) => b.value - a.value)[0];
  const minItem = [...pairs].sort((a, b) => a.value - b.value)[0];
  const maxPct = maxItem.pct;
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-chart-${pairs.map((p) => `${p.label[0]}${p.value}`).join('-')}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Interpretación de gráficos',
    title: `Encuesta en junta de vecinos de ${commune}`,
    prompt: `El siguiente gráfico resume la principal prioridad elegida por los vecinos encuestados en ${commune}. Observa las barras y responde:`,
    promptVisual: {
      type: 'bar_chart',
      title: 'Prioridades vecinales (cantidad de respuestas)',
      unit: 'vecinos',
      bars: pairs.map((p) => ({ label: p.label, value: p.value })),
    },
    expectedDisplay: `Mayor: ${maxItem.label} (${maxItem.value}) · Total: ${sum}${difficulty !== 'basico' ? ` · ${maxPct}%` : ''}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Qué opción fue la más votada (mayor frecuencia)?',
        placeholder: `Ej: ${maxItem.label}`,
        exampleHint: maxItem.label,
        kind: 'text_choice_category',
        expectedNumber: maxItem.value,
        expectedText: maxItem.label,
        choiceOptions: pairs.map((p) => ({ value: p.label, label: p.label })),
        canonicalAnswer: maxItem.label,
      },
      {
        id: 'q2',
        prompt: '¿Cuántos vecinos respondieron la encuesta en total?',
        placeholder: `Ej: ${sum} vecinos`,
        exampleHint: `${sum}`,
        kind: 'count_unit',
        expectedNumber: sum,
        canonicalAnswer: `${sum} vecinos`,
      },
      ...(difficulty !== 'basico'
        ? [
            {
              id: 'q3',
              prompt: `¿Qué porcentaje del total representa la opción más votada ("${maxItem.label}")?`,
              placeholder: `Ej: ${maxPct}%`,
              exampleHint: `${maxPct}%`,
              kind: 'percent' as const,
              expectedNumber: maxPct,
              canonicalAnswer: `${maxPct}%`,
            },
          ]
        : []),
    ],
    hints: [
      'La opción más votada corresponde a la barra más alta del gráfico.',
      'Para obtener el total, suma el número que aparece sobre cada barra.',
      ...(difficulty !== 'basico'
        ? [`Para el porcentaje: (${maxItem.value} : ${sum}) × 100.`]
        : []),
    ],
    steps: [
      {
        title: 'Identificamos la barra más alta (moda)',
        expression: `${maxItem.label}: ${maxItem.value} vecinos`,
        explanation: `La menor fue "${minItem.label}" con ${minItem.value} vecinos.`,
      },
      {
        title: 'Sumamos todas las barras',
        expression: `${pairs.map((p) => p.value).join(' + ')} = ${sum} vecinos`,
        explanation: `En total participaron ${sum} vecinos en la encuesta.`,
      },
      ...(difficulty !== 'basico'
        ? [
            {
              title: 'Porcentaje de la opción más votada',
              expression: `(${maxItem.value} : ${sum}) × 100 = ${maxPct}%`,
              explanation: `"${maxItem.label}" concentra el ${maxPct}% de las respuestas.`,
            },
          ]
        : []),
    ],
    visual: {
      type: 'bar_chart',
      title: 'Opción más votada destacada',
      unit: 'vecinos',
      bars: pairs.map((p) => ({
        label: p.label,
        value: p.value,
        highlight: p.label === maxItem.label,
      })),
    },
    templateKey: 'm4_bar_chart',
  };
}

function genM4FrequencyTable(difficulty: Difficulty): Exercise {
  const options = ['Arriendo', 'Alimentación', 'Salud', 'Transporte'];
  const total = pick([40, 60, 80, 100, 200]);
  const pctList = pick([
    [35, 30, 20, 15],
    [40, 25, 20, 15],
    [30, 35, 25, 10],
    [45, 25, 20, 10],
  ]);
  const freqs = pctList.map((p) => (total * p) / 100);
  const maxIdx = pctList.indexOf(Math.max(...pctList));
  // Hide percent column in promptVisual so user calculates it!
  const targetIdx = randInt(0, options.length - 1);
  const topTwoSum = freqs[0] + freqs[1];
  const topTwoPct = pctList[0] + pctList[1];
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-ftab-${total}-${freqs.join('-')}-${targetIdx}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: 'Tablas de frecuencia',
    title: `Encuesta de gasto prioritario en ${commune}`,
    prompt: `La tabla muestra las respuestas de ${total} familias de ${commune} ante la pregunta "¿Cuál es su principal preocupación económica del mes?".`,
    promptVisual: {
      type: 'frequency_table',
      title: 'Frecuencia absoluta de respuestas',
      headers: ['Categoría', 'Cantidad de familias (f)'],
      rows: options.map((opt, i) => [opt, freqs[i]]),
      totalRow: ['Total', total],
    },
    expectedDisplay: `${options[targetIdx]}: ${pctList[targetIdx]}%${difficulty === 'desafio' ? ` · Suma primeras 2: ${topTwoSum} (${topTwoPct}%)` : ''}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: `¿Qué porcentaje del total representa la categoría "${options[targetIdx]}"?`,
        placeholder: `Ej: ${pctList[targetIdx]}%`,
        exampleHint: `${pctList[targetIdx]}%`,
        kind: 'percent',
        expectedNumber: pctList[targetIdx],
        canonicalAnswer: `${pctList[targetIdx]}%`,
      },
      ...(difficulty === 'desafio'
        ? [
            {
              id: 'q2',
              prompt: `¿Cuál es la frecuencia acumulada hasta "${options[1]}" (sumando ${options[0]} y ${options[1]})?`,
              placeholder: `Ej: ${topTwoSum} familias`,
              exampleHint: `${topTwoSum} familias`,
              kind: 'count_unit' as const,
              expectedNumber: topTwoSum,
              canonicalAnswer: `${topTwoSum} familias`,
            },
            {
              id: 'q3',
              prompt: `¿Qué porcentaje suman juntas "${options[0]}" y "${options[1]}"?`,
              placeholder: `Ej: ${topTwoPct}%`,
              exampleHint: `${topTwoPct}%`,
              kind: 'percent' as const,
              expectedNumber: topTwoPct,
              canonicalAnswer: `${topTwoPct}%`,
            },
          ]
        : [
            {
              id: 'q2',
              prompt: '¿Qué categoría tiene mayor frecuencia (la moda)?',
              placeholder: `Ej: ${options[pctList.indexOf(Math.max(...pctList))]}`,
              exampleHint: options[pctList.indexOf(Math.max(...pctList))],
              kind: 'text_choice_category' as const,
              expectedNumber: Math.max(...freqs),
              expectedText: options[pctList.indexOf(Math.max(...pctList))],
              choiceOptions: options.map((o) => ({ value: o, label: o })),
              canonicalAnswer: options[pctList.indexOf(Math.max(...pctList))],
            },
          ]),
    ],
    hints: [
      `La frecuencia relativa porcentual se calcula: (frecuencia : total) × 100.`,
      `Para "${options[targetIdx]}", divide ${freqs[targetIdx]} por ${total} y multiplica por 100.`,
      ...(difficulty === 'desafio'
        ? [`La frecuencia acumulada suma las filas desde arriba: ${freqs[0]} + ${freqs[1]}.`]
        : []),
    ],
    steps: [
      {
        title: `Porcentaje de "${options[targetIdx]}"`,
        expression: `(${freqs[targetIdx]} : ${total}) × 100 = ${pctList[targetIdx]}%`,
        explanation: `Así completamos la columna de frecuencia relativa porcentual.`,
      },
      ...(difficulty === 'desafio'
        ? [
            {
              title: 'Frecuencia acumulada',
              expression: `${freqs[0]} + ${freqs[1]} = ${topTwoSum} familias (${topTwoPct}%)`,
              explanation: `Las dos primeras categorías concentran ${topTwoPct}% del total encuestado.`,
            },
          ]
        : [
            {
              title: 'Categoría con mayor frecuencia (moda)',
              expression: `${options[maxIdx]}: ${freqs[maxIdx]} familias (${pctList[maxIdx]}%)`,
              explanation: 'La moda corresponde a la fila con el número de familias más alto.',
            },
          ]),
    ],
    visual: {
      type: 'frequency_table',
      title: 'Tabla completa con porcentajes y acumulada',
      headers: ['Categoría', 'f', '% del total', 'F. acumulada'],
      rows: options.map((opt, i) => {
        const cum = freqs.slice(0, i + 1).reduce((a, b) => a + b, 0);
        return [opt, freqs[i], `${pctList[i]}%`, cum];
      }),
      totalRow: ['Total', total, '100%', total],
    },
    templateKey: 'm4_frequency_table',
  };
}

// ================= 4. MEDIA, MEDIANA Y MODA =================

function genM4MeanSimple(): Exercise {
  // 5 clean attendance numbers whose sum is divisible by 5
  const baseMean = randInt(12, 24);
  const offsets = pick([
    [-4, -2, 0, 2, 4],
    [-6, -2, 0, 3, 5],
    [-5, -1, 1, 2, 3],
    [-3, -2, 0, 1, 4],
  ]);
  const values = offsets.map((o) => baseMean + o).sort(() => Math.random() - 0.5);
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / values.length;
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-mean-${values.join('-')}`,
    moduleId: 'mod4',
    difficulty: 'basico',
    source: 'generado',
    category: 'Media (promedio)',
    title: `Asistencia semanal en taller de ${commune}`,
    prompt: `Durante 5 sesiones del taller comunitario de ${commune} asistieron las siguientes cantidades de vecinas: ${values.join(', ')}.`,
    expectedDisplay: `Total: ${sum} · Promedio (media): ${mean}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuántas asistencias hubo en total durante las 5 sesiones?',
        placeholder: `Ej: ${sum}`,
        exampleHint: `${sum}`,
        kind: 'count_unit',
        expectedNumber: sum,
        canonicalAnswer: `${sum} asistencias`,
      },
      {
        id: 'q2',
        prompt: '¿Cuál es el promedio (media) de asistencia por sesión?',
        placeholder: `Ej: ${mean} vecinas`,
        exampleHint: `${mean}`,
        kind: 'stat_value',
        expectedNumber: mean,
        canonicalAnswer: `${mean} vecinas por sesión`,
      },
    ],
    hints: [
      'Primero suma los 5 números para obtener el total de asistencias.',
      `Luego divide ese total por 5 (porque fueron 5 sesiones).`,
    ],
    steps: [
      {
        title: 'Sumamos todos los datos',
        expression: `${values.join(' + ')} = ${sum}`,
        explanation: 'Total acumulado en las 5 sesiones.',
      },
      {
        title: 'Dividimos por la cantidad de sesiones',
        expression: `${sum} : 5 = ${mean}`,
        explanation: `El promedio (media) es ${mean} vecinas por sesión.`,
      },
    ],
    visual: {
      type: 'data_strip',
      title: 'Asistencias ordenadas de menor a mayor',
      unit: '',
      values,
      mean,
      showStats: true,
    },
    templateKey: 'm4_mean_simple',
  };
}

function genM4CentralMeasures(difficulty: Difficulty): Exercise {
  const isEven = difficulty === 'desafio';
  const modeVal = randInt(10, 22);
  let values: number[];

  if (isEven) {
    // 6 values with clean unique mode and clean median (integer or .5)
    const lower1 = modeVal - randInt(4, 7);
    const lower2 = modeVal - randInt(1, 3);
    const upper1 = modeVal + randInt(2, 4);
    const upper2 = modeVal + randInt(5, 8);
    values = [lower1, lower2, modeVal, modeVal, upper1, upper2];
    // Adjust upper2 slightly so sum is divisible by 6 for a spotless integer mean!
    const rem = values.reduce((a, b) => a + b, 0) % 6;
    if (rem !== 0) {
      values[5] = values[5] + (6 - rem);
    }
  } else {
    // 5 values with clean unique mode and exact integer mean
    const lower = modeVal - randInt(3, 6);
    const midLow = modeVal - randInt(1, 2);
    const upper = modeVal + randInt(2, 6);
    values = [lower, midLow, modeVal, modeVal, upper];
    const rem = values.reduce((a, b) => a + b, 0) % 5;
    if (rem !== 0) {
      values[4] = values[4] + (5 - rem);
    }
  }

  // Shuffle display order so user actually sorts for the median!
  const shuffled = [...values].sort(() => Math.random() - 0.5);
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = calcMean(values);
  const median = calcMedian(values);
  const modes = calcModes(values);
  const mainMode = modes[0];
  const commune = pick(COMMUNES);

  return {
    id: makeId('m4'),
    signature: `m4-stats-${sorted.join('-')}`,
    moduleId: 'mod4',
    difficulty,
    source: 'generado',
    category: isEven ? 'Media, mediana y moda (datos pares)' : 'Media, mediana y moda',
    title: `Análisis de datos en comité de ${commune}`,
    prompt: `Se registró la cantidad de horas semanales que dedican al voluntariado ${values.length} integrantes de un comité en ${commune}: ${shuffled.join(', ')}.`,
    expectedDisplay: `Media: ${fmtDecimalCL(mean)} · Mediana: ${fmtDecimalCL(median)} · Moda: ${mainMode}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuál es la media (promedio) de horas?',
        placeholder: `Ej: ${fmtDecimalCL(mean)}`,
        exampleHint: fmtDecimalCL(mean),
        kind: 'stat_value',
        expectedNumber: mean,
        canonicalAnswer: `${fmtDecimalCL(mean)} horas`,
      },
      {
        id: 'q2',
        prompt: isEven
          ? '¿Cuál es la mediana? (Recuerda ordenar y promediar los 2 datos del centro).'
          : '¿Cuál es la mediana? (Recuerda ordenar los datos de menor a mayor primero).',
        placeholder: `Ej: ${fmtDecimalCL(median)}`,
        exampleHint: fmtDecimalCL(median),
        kind: 'stat_value',
        expectedNumber: median,
        canonicalAnswer: `${fmtDecimalCL(median)} horas`,
      },
      {
        id: 'q3',
        prompt: '¿Cuál es la moda (el valor que más se repite)?',
        placeholder: `Ej: ${mainMode}`,
        exampleHint: `${mainMode}`,
        kind: 'stat_value',
        expectedNumber: mainMode,
        canonicalAnswer: `${mainMode} horas`,
      },
    ],
    hints: [
      `Primero ordena los ${values.length} datos de menor a mayor antes de buscar la mediana.`,
      `Para la media, suma todos los datos y divide por ${values.length}.`,
      isEven
        ? 'Como hay 6 datos (cantidad par), la mediana es el promedio entre el 3° y el 4° dato ordenado.'
        : 'La moda es simplemente el número que aparece repetido más veces.',
    ],
    steps: [
      {
        title: 'Ordenamos los datos de menor a mayor',
        expression: sorted.join(', '),
        explanation: 'Este paso es indispensable para encontrar la mediana sin equivocarse.',
      },
      {
        title: 'Calculamos la media (promedio)',
        expression: `(${sorted.join(' + ')}) : ${values.length} = ${sum} : ${values.length} = ${fmtDecimalCL(mean)}`,
        explanation: `El promedio es ${fmtDecimalCL(mean)} horas.`,
      },
      {
        title: 'Identificamos la mediana',
        expression: isEven
          ? `(${sorted[2]} + ${sorted[3]}) : 2 = ${fmtDecimalCL(median)}`
          : `Posición central (3° dato) = ${fmtDecimalCL(median)}`,
        explanation: isEven
          ? 'Con 6 datos promediamos los dos valores centrales.'
          : 'Con 5 datos tomamos justo el del medio.',
      },
      {
        title: 'Identificamos la moda',
        expression: `Moda = ${mainMode}`,
        explanation: `Es el valor que se repite más veces en la lista.`,
      },
    ],
    visual: {
      type: 'data_strip',
      title: 'Datos ordenados destacando centro y repetición',
      unit: '',
      values,
      mean,
      median,
      mode: [mainMode],
      showStats: true,
    },
    templateKey: 'm4_central_measures',
  };
}

// ================= PUBLIC DISPATCHERS FOR MÓDULO 4 =================

export function generateMod4Exercise(
  difficulty: Difficulty,
  templateKey?: string
): Exercise {
  if (templateKey === 'm4_ratio_simple') return genM4RatioSimple(difficulty);
  if (templateKey === 'm4_rule_of_three') return genM4RuleOfThree(difficulty);
  if (templateKey === 'm4_proportional_share') return genM4ProportionalShare(difficulty);
  if (templateKey === 'm4_percent_of') return genM4PercentOfAmount(difficulty);
  if (templateKey === 'm4_what_percent') return genM4WhatPercent(difficulty);
  if (templateKey === 'm4_discount_increase') return genM4DiscountOrIncrease(difficulty);
  if (templateKey === 'm4_budget_challenge') return genM4BudgetChallenge();
  if (templateKey === 'm4_bar_chart') return genM4BarChartRead(difficulty);
  if (templateKey === 'm4_frequency_table') return genM4FrequencyTable(difficulty);
  if (templateKey === 'm4_mean_simple') return genM4MeanSimple();
  if (templateKey === 'm4_central_measures') return genM4CentralMeasures(difficulty);

  if (difficulty === 'basico') {
    return pick([
      () => genM4RatioSimple('basico'),
      () => genM4RuleOfThree('basico'),
      () => genM4PercentOfAmount('basico'),
      () => genM4BarChartRead('basico'),
      () => genM4MeanSimple(),
    ])();
  }

  if (difficulty === 'intermedio') {
    return pick([
      () => genM4ProportionalShare('intermedio'),
      () => genM4WhatPercent('intermedio'),
      () => genM4DiscountOrIncrease('intermedio'),
      () => genM4FrequencyTable('intermedio'),
      () => genM4CentralMeasures('intermedio'),
    ])();
  }

  return pick([
    () => genM4ProportionalShare('desafio'),
    () => genM4BudgetChallenge(),
    () => genM4FrequencyTable('desafio'),
    () => genM4BarChartRead('desafio'),
    () => genM4CentralMeasures('desafio'),
  ])();
}

/** Ordered progression of 5 exercises per difficulty (from easiest to hardest) */
export function getMod4SeriesTemplates(difficulty: Difficulty): string[] {
  if (difficulty === 'basico') {
    return [
      'm4_ratio_simple',
      'm4_rule_of_three',
      'm4_percent_of',
      'm4_bar_chart',
      'm4_mean_simple',
    ];
  }
  if (difficulty === 'intermedio') {
    return [
      'm4_proportional_share',
      'm4_what_percent',
      'm4_discount_increase',
      'm4_frequency_table',
      'm4_central_measures',
    ];
  }
  return [
    'm4_proportional_share',
    'm4_budget_challenge',
    'm4_bar_chart',
    'm4_frequency_table',
    'm4_central_measures',
  ];
}
