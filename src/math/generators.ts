import { Difficulty, Exercise, ExerciseSource, ModuleId } from '../types';
import {
  fmtIntCL,
  fmtMoneyCL,
  fmtSignedNum,
  fmtSignedWrap,
  makeId,
} from './format';
import { PDF_BANK } from './pdfBank';
import { generateMod4Exercise, getMod4SeriesTemplates } from './mod4Generators';

const ORIGINAL_PDF_KEYS = new Set<string>(
  PDF_BANK.map((e) => (e.expression ? e.expression.replace(/\s+/g, '') : e.prompt.replace(/\s+/g, '')))
);
const ORIGINAL_PDF_SIGNATURES = new Set<string>(PDF_BANK.map((e) => e.signature));

function getExerciseDedupKey(e: Exercise): string {
  return e.expression ? e.expression.replace(/\s+/g, '') : e.prompt.replace(/\s+/g, '');
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ---------- MÓDULO 1 GENERATORS ----------

function genM1NaturalOp(templateKey?: string): Exercise {
  const op =
    templateKey === 'm1_nat_add'
      ? 'add'
      : templateKey === 'm1_nat_sub'
      ? 'sub'
      : templateKey === 'm1_nat_mul'
      ? 'mul'
      : templateKey === 'm1_nat_div'
      ? 'div'
      : pick(['add', 'sub', 'mul', 'div'] as const);

  if (op === 'add') {
    const a = randInt(210, 8950);
    const b = randInt(135, 4890);
    const res = a + b;
    return {
      id: makeId('gen'),
      signature: `m1-nat-add-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'basico',
      source: 'generado',
      category: 'Adición de naturales',
      title: 'Suma de números naturales',
      prompt: 'Resuelve la siguiente adición:',
      expression: `${fmtIntCL(a)} + ${fmtIntCL(b)}`,
      expectedValue: res,
      expectedDisplay: fmtIntCL(res),
      hints: [
        'Ordena mentalmente por unidades, decenas, centenas y miles.',
        `Puedes aproximar ${fmtIntCL(a)} + ${Math.round(b / 100) * 100} y luego ajustar.`,
      ],
      steps: [
        {
          title: 'Suma por posición',
          expression: `${fmtIntCL(a)} + ${fmtIntCL(b)} = ${fmtIntCL(res)}`,
          explanation: `Descomponiendo unidades y reservas obtenemos ${fmtIntCL(res)}.`,
        },
        {
          title: 'Comprobación rápida',
          expression: `${fmtIntCL(res)} − ${fmtIntCL(b)} = ${fmtIntCL(a)}`,
          explanation: 'La resta inversa verifica que la suma es correcta.',
        },
      ],
      templateKey: 'm1_nat_add',
    };
  }

  if (op === 'sub') {
    const a = randInt(1500, 12500);
    const b = randInt(450, a - 120);
    const res = a - b;
    return {
      id: makeId('gen'),
      signature: `m1-nat-sub-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'basico',
      source: 'generado',
      category: 'Sustracción de naturales',
      title: 'Resta de números naturales',
      prompt: 'Resuelve la siguiente sustracción:',
      expression: `${fmtIntCL(a)} − ${fmtIntCL(b)}`,
      expectedValue: res,
      expectedDisplay: fmtIntCL(res),
      hints: [
        `Piensa cuánto le falta a ${fmtIntCL(b)} para llegar a ${fmtIntCL(a)}.`,
        'Resta primero los miles, luego centenas y finalmente decenas y unidades.',
      ],
      steps: [
        {
          title: 'Cálculo de la diferencia',
          expression: `${fmtIntCL(a)} − ${fmtIntCL(b)} = ${fmtIntCL(res)}`,
          explanation: 'Al sustraer cuidando los canjes entre posiciones obtenemos el resultado.',
        },
        {
          title: 'Comprobación',
          expression: `${fmtIntCL(res)} + ${fmtIntCL(b)} = ${fmtIntCL(a)}`,
          explanation: 'Sumar el resultado con el sustraendo devuelve el minuendo.',
        },
      ],
      templateKey: 'm1_nat_sub',
    };
  }

  if (op === 'mul') {
    const a = randInt(24, 340);
    const b = randInt(4, 19);
    const res = a * b;
    const tens = Math.floor(b / 10) * 10;
    const units = b % 10;
    return {
      id: makeId('gen'),
      signature: `m1-nat-mul-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'basico',
      source: 'generado',
      category: 'Multiplicación de naturales',
      title: 'Multiplicación paso a paso',
      prompt: 'Resuelve la siguiente multiplicación:',
      expression: `${fmtIntCL(a)} × ${b}`,
      expectedValue: res,
      expectedDisplay: fmtIntCL(res),
      hints: [
        tens > 0
          ? `Descompón ${b} en ${tens} + ${units} y suma ambos productos.`
          : `Descompón ${a} en centenas, decenas y unidades y multiplica por ${b}.`,
      ],
      steps:
        tens > 0
          ? [
              { title: 'Descomponemos el segundo factor', expression: `${a} × (${tens} + ${units})`, explanation: 'Separamos en decenas y unidades.' },
              { title: 'Productos parciales', expression: `${fmtIntCL(a * tens)} + ${fmtIntCL(a * units)}`, explanation: `Calculamos ${a} × ${tens} y ${a} × ${units}.` },
              { title: 'Total', expression: fmtIntCL(res), explanation: 'Sumamos ambos productos parciales.' },
            ]
          : [
              { title: 'Multiplicación directa', expression: `${a} × ${b} = ${fmtIntCL(res)}`, explanation: `El resultado exacto es ${fmtIntCL(res)}.` },
            ],
      templateKey: 'm1_nat_mul',
    };
  }

  // Exact division
  const divisor = pick([4, 5, 6, 7, 8, 9, 12, 15, 16, 25]);
  const quotient = randInt(24, 240);
  const dividend = divisor * quotient;
  return {
    id: makeId('gen'),
    signature: `m1-nat-div-${dividend}-${divisor}`,
    moduleId: 'mod1',
    difficulty: 'basico',
    source: 'generado',
    category: 'División de naturales',
    title: 'División exacta',
    prompt: 'Resuelve la siguiente división:',
    expression: `${fmtIntCL(dividend)} : ${divisor}`,
    expectedValue: quotient,
    expectedDisplay: fmtIntCL(quotient),
    hints: [
      `Busca qué número multiplicado por ${divisor} entrega ${fmtIntCL(dividend)}.`,
      'Divide por centenas, decenas y unidades en orden.',
    ],
    steps: [
      {
        title: 'División exacta',
        expression: `${fmtIntCL(dividend)} : ${divisor} = ${fmtIntCL(quotient)}`,
        explanation: 'El resto es 0.',
      },
      {
        title: 'Comprobación',
        expression: `${fmtIntCL(quotient)} × ${divisor} = ${fmtIntCL(dividend)}`,
        explanation: 'Multiplicando el cociente por el divisor recuperamos el dividendo.',
      },
    ],
    templateKey: 'm1_nat_div',
  };
}

function genM1IntegerSigns(templateKey?: string): Exercise {
  const mode =
    templateKey === 'm1_int_add_same'
      ? 'add_same'
      : templateKey === 'm1_int_add_diff'
      ? 'add_diff'
      : templateKey === 'm1_int_sub_neg'
      ? 'sub_neg'
      : templateKey === 'm1_int_mul'
      ? 'mul'
      : templateKey === 'm1_int_div'
      ? 'div'
      : pick(['add_same', 'add_diff', 'sub_neg', 'mul', 'div'] as const);

  if (mode === 'add_same') {
    const a = -randInt(6, 28);
    const b = -randInt(4, 22);
    const res = a + b;
    return {
      id: makeId('gen'),
      signature: `m1-addsame-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'intermedio',
      source: 'generado',
      category: 'Adición de enteros',
      title: 'Suma de dos enteros negativos',
      prompt: 'Resuelve aplicando la regla de signos de la suma:',
      expression: `${fmtSignedWrap(a)} + ${fmtSignedWrap(b)}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        'Al sumar dos números con el mismo signo, se suman sus valores absolutos.',
        'El resultado mantiene el signo negativo.',
      ],
      steps: [
        { title: 'Signos iguales', expression: '(−) + (−)', explanation: 'Sumamos los módulos sin cambiar el signo.', ruleTag: 'Mismo signo' },
        { title: 'Resultado', expression: `−(${Math.abs(a)} + ${Math.abs(b)}) = ${fmtSignedNum(res)}`, explanation: 'Conservamos el signo negativo.' },
      ],
      visual: {
        type: 'number_line',
        unit: '',
        min: res - 3,
        max: 2,
        points: [
          { label: 'Inicio', value: a },
          { label: `${b}`, value: res },
        ],
      },
      templateKey: 'm1_int_add_same',
    };
  }

  if (mode === 'add_diff') {
    const aAbs = randInt(5, 32);
    const bAbs = randInt(5, 32);
    const aNeg = Math.random() < 0.5;
    const a = aNeg ? -aAbs : aAbs;
    const b = aNeg ? bAbs : -bAbs;
    const res = a + b;
    const larger = Math.abs(a) >= Math.abs(b) ? a : b;
    return {
      id: makeId('gen'),
      signature: `m1-adddiff-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'intermedio',
      source: 'generado',
      category: 'Adición de enteros',
      title: 'Suma de enteros con distinto signo',
      prompt: 'Resuelve aplicando la regla del mayor valor absoluto (SVM):',
      expression: `${fmtSignedWrap(a)} + ${fmtSignedWrap(b)}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        'Como los signos son distintos, resta el valor absoluto mayor menos el menor.',
        'Conserva el signo del número que está más lejos del 0.',
      ],
      steps: [
        {
          title: 'Restamos valores absolutos',
          expression: `${Math.max(aAbs, bAbs)} − ${Math.min(aAbs, bAbs)} = ${Math.abs(res)}`,
          explanation: 'Signos distintos en suma siempre se restan.',
          ruleTag: 'SVM',
        },
        {
          title: 'Aplicamos signo del mayor módulo',
          expression: fmtSignedNum(res),
          explanation:
            res === 0
              ? 'Como ambos tienen el mismo valor absoluto, el resultado es 0.'
              : `Como |${fmtSignedNum(larger)}| es mayor, se conserva su signo.`,
        },
      ],
      templateKey: 'm1_int_add_diff',
    };
  }

  if (mode === 'sub_neg') {
    const a = randInt(-25, 22);
    const b = -randInt(4, 20);
    const res = a - b;
    return {
      id: makeId('gen'),
      signature: `m1-subneg-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'intermedio',
      source: 'generado',
      category: 'Sustracción de enteros',
      title: 'Resta de un entero negativo',
      prompt: 'Resuelve transformando el doble signo negativo:',
      expression: `${fmtSignedWrap(a)} − ${fmtSignedWrap(b)}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        `Transforma − ${fmtSignedWrap(b)} en + ${Math.abs(b)}.`,
        'Luego aplica la regla de suma (mismo signo o SVM).',
      ],
      steps: [
        {
          title: 'Doble signo negativo',
          expression: `${fmtSignedWrap(a)} + ${Math.abs(b)}`,
          explanation: 'Restar un número negativo equivale a sumar su opuesto.',
          ruleTag: 'a − (−b) = a + b',
        },
        {
          title: 'Resultado final',
          expression: fmtSignedNum(res),
          explanation:
            a < 0
              ? `Signos distintos: restamos módulos y gana el signo de ${Math.abs(a) >= Math.abs(b) ? fmtSignedNum(a) : `+${Math.abs(b)}`}.`
              : 'Ambos son positivos, por lo que se suman.',
        },
      ],
      templateKey: 'm1_int_sub_neg',
    };
  }

  if (mode === 'mul') {
    const a = randInt(3, 12) * (Math.random() < 0.7 ? -1 : 1);
    const b = randInt(3, 12) * (a > 0 ? -1 : Math.random() < 0.55 ? -1 : 1);
    const res = a * b;
    const same = a * b > 0;
    return {
      id: makeId('gen'),
      signature: `m1-mul-${a}-${b}`,
      moduleId: 'mod1',
      difficulty: 'intermedio',
      source: 'generado',
      category: 'Multiplicación de enteros',
      title: 'Producto con regla de signos',
      prompt: 'Resuelve aplicando la regla de signos de la multiplicación:',
      expression: `${fmtSignedWrap(a)} × ${fmtSignedWrap(b)}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        same ? 'Ambos factores tienen igual signo.' : 'Los factores tienen distinto signo.',
        `Multiplica primero ${Math.abs(a)} × ${Math.abs(b)}.`,
      ],
      steps: [
        {
          title: 'Regla de signos',
          expression: same ? '(−) × (−) = (+)' : `(${a < 0 ? '−' : '+'}) × (${b < 0 ? '−' : '+'}) = (−)`,
          explanation: same ? 'Igual signo → positivo.' : 'Distinto signo → negativo.',
          ruleTag: same ? 'Igual signo' : 'Distinto signo',
        },
        {
          title: 'Producto',
          expression: `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(res)} → ${fmtSignedNum(res)}`,
          explanation: `El resultado es ${fmtSignedNum(res)}.`,
        },
      ],
      templateKey: 'm1_int_mul',
    };
  }

  // Exact integer division
  const divisorAbs = randInt(3, 12);
  const quotientAbs = randInt(3, 14);
  const divisor = divisorAbs * (Math.random() < 0.7 ? -1 : 1);
  const dividendAbs = divisorAbs * quotientAbs;
  const dividend = dividendAbs * (divisor > 0 ? -1 : Math.random() < 0.55 ? -1 : 1);
  const res = dividend / divisor;
  const same = res > 0;
  return {
    id: makeId('gen'),
    signature: `m1-div-${dividend}-${divisor}`,
    moduleId: 'mod1',
    difficulty: 'intermedio',
    source: 'generado',
    category: 'División de enteros',
    title: 'División con regla de signos',
    prompt: 'Resuelve aplicando la regla de signos de la división:',
    expression: `${fmtSignedWrap(dividend)} : ${fmtSignedWrap(divisor)}`,
    expectedValue: res,
    expectedDisplay: fmtSignedNum(res),
    hints: [
      `Divide primero ${dividendAbs} : ${divisorAbs}.`,
      same ? 'Signos iguales dan cociente positivo.' : 'Signos distintos dan cociente negativo.',
    ],
    steps: [
      {
        title: 'Regla de signos',
        expression: same ? '(−) : (−) = (+)' : `(${dividend < 0 ? '−' : '+'}) : (${divisor < 0 ? '−' : '+'}) = (−)`,
        explanation: same ? 'Igual signo → positivo.' : 'Distinto signo → negativo.',
        ruleTag: same ? 'Igual signo' : 'Distinto signo',
      },
      {
        title: 'Cociente',
        expression: `${dividendAbs} : ${divisorAbs} = ${quotientAbs} → ${fmtSignedNum(res)}`,
        explanation: `Resultado final: ${fmtSignedNum(res)}.`,
      },
    ],
    templateKey: 'm1_int_div',
  };
}

function genM1Challenge(): Exercise {
  const variant = pick(['mul_add', 'div_sub', 'double_sign'] as const);
  if (variant === 'mul_add') {
    const a = randInt(3, 9) * (Math.random() < 0.6 ? -1 : 1);
    const b = randInt(2, 8) * -1;
    const c = randInt(4, 18) * (Math.random() < 0.5 ? 1 : -1);
    const p1 = a * b;
    const res = p1 + c;
    return {
      id: makeId('gen'),
      signature: `m1-ch-ma-${a}-${b}-${c}`,
      moduleId: 'mod1',
      difficulty: 'desafio',
      source: 'generado',
      category: 'Combinada corta con signos',
      title: 'Multiplicación y suma con enteros',
      prompt: 'Resuelve respetando jerarquía y regla de signos:',
      expression: `${fmtSignedWrap(a)} × ${fmtSignedWrap(b)} ${c >= 0 ? `+ ${c}` : `− ${Math.abs(c)}`}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        `Calcula primero la multiplicación: ${fmtSignedWrap(a)} × ${fmtSignedWrap(b)}.`,
        'Luego resuelve la suma o resta final usando SVM.',
      ],
      steps: [
        { title: 'Multiplicación', expression: `${fmtSignedWrap(a)} × ${fmtSignedWrap(b)} = ${fmtSignedNum(p1)}`, explanation: 'Aplicamos regla de signos para producto.' },
        { title: 'Operación final', expression: `${fmtSignedNum(p1)} ${c >= 0 ? `+ ${c}` : `− ${Math.abs(c)}`} = ${fmtSignedNum(res)}`, explanation: 'Aplicamos regla de signos para suma/resta.' },
      ],
      templateKey: 'm1_chain',
    };
  }

  if (variant === 'div_sub') {
    const d = randInt(2, 9) * (Math.random() < 0.5 ? -1 : 1);
    const q = randInt(3, 9) * -1;
    const a = d * q;
    const c = randInt(3, 12);
    const res = q - c;
    return {
      id: makeId('gen'),
      signature: `m1-ch-ds-${a}-${d}-${c}`,
      moduleId: 'mod1',
      difficulty: 'desafio',
      source: 'generado',
      category: 'Combinada corta con signos',
      title: 'División con signos y sustracción',
      prompt: 'Resuelve paso a paso:',
      expression: `${fmtSignedWrap(a)} : ${fmtSignedWrap(d)} − ${c}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        `Primero resuelve la división ${fmtSignedWrap(a)} : ${fmtSignedWrap(d)}.`,
        'Después resta el último número.',
      ],
      steps: [
        { title: 'División', expression: `${fmtSignedWrap(a)} : ${fmtSignedWrap(d)} = ${fmtSignedNum(q)}`, explanation: 'Aplicamos regla de signos para división.' },
        { title: 'Sustracción', expression: `${fmtSignedNum(q)} − ${c} = ${fmtSignedNum(res)}`, explanation: 'Dos negativos en resta/suma se suman y mantienen el signo negativo.' },
      ],
      templateKey: 'm1_chain',
    };
  }

  const a = randInt(8, 25);
  const b = -randInt(4, 15);
  const c = -randInt(5, 18);
  const res = a - b + c;
  return {
    id: makeId('gen'),
    signature: `m1-ch-dbl-${a}-${b}-${c}`,
    moduleId: 'mod1',
    difficulty: 'desafio',
    source: 'generado',
    category: 'Cadena con doble signo',
    title: 'Transformación de paréntesis con signos',
    prompt: 'Elimina los paréntesis aplicando regla de signos y resuelve:',
    expression: `${a} − ${fmtSignedWrap(b)} + ${fmtSignedWrap(c)}`,
    expectedValue: res,
    expectedDisplay: fmtSignedNum(res),
    hints: [
      `− ${fmtSignedWrap(b)} pasa a + ${Math.abs(b)}, y + ${fmtSignedWrap(c)} pasa a − ${Math.abs(c)}.`,
    ],
    steps: [
      { title: 'Eliminamos paréntesis', expression: `${a} + ${Math.abs(b)} − ${Math.abs(c)}`, explanation: 'Doble menos es más; más seguido de menos es menos.' },
      { title: 'Sumamos y restamos', expression: `${a + Math.abs(b)} − ${Math.abs(c)} = ${fmtSignedNum(res)}`, explanation: 'Resolvemos de izquierda a derecha.' },
    ],
    templateKey: 'm1_chain',
  };
}

// ---------- MÓDULO 2 GENERATORS ----------

function genM2Basic(templateKey?: string): Exercise {
  if (templateKey === 'm2_same_priority' || Math.random() < 0.35) {
    const d = randInt(2, 8);
    const q = randInt(4, 15);
    const a = d * q;
    const m = randInt(2, 6);
    const res = q * m;
    return {
      id: makeId('gen'),
      signature: `m2-sp-${a}-${d}-${m}`,
      moduleId: 'mod2',
      difficulty: 'basico',
      source: 'generado',
      category: 'Misma prioridad',
      title: 'División y multiplicación seguidas',
      prompt: 'Resuelve respetando el orden de izquierda a derecha:',
      expression: `${a} : ${d} × ${m}`,
      expectedValue: res,
      expectedDisplay: fmtIntCL(res),
      hints: [
        'División y multiplicación tienen igual prioridad.',
        `Calcula primero ${a} : ${d}.`,
      ],
      steps: [
        { title: 'Izquierda a derecha', expression: `${a} : ${d} = ${q}`, explanation: 'Resolvemos primero la división por estar a la izquierda.', ruleTag: 'Izquierda → derecha' },
        { title: 'Multiplicación', expression: `${q} × ${m} = ${res}`, explanation: `Resultado final: ${res}.` },
      ],
      templateKey: 'm2_same_priority',
    };
  }

  const a = randInt(10, 45);
  const b = randInt(2, 9);
  const c = randInt(2, 8);
  const add = Math.random() < 0.5;
  const prod = b * c;
  const res = add ? a + prod : a - prod;
  return {
    id: makeId('gen'),
    signature: `m2-bo-${a}-${add ? 'p' : 'm'}-${b}-${c}`,
    moduleId: 'mod2',
    difficulty: 'basico',
    source: 'generado',
    category: 'PAPOMUDAS básico',
    title: 'Prioridad de multiplicación',
    prompt: 'Resuelve respetando PAPOMUDAS:',
    expression: `${a} ${add ? '+' : '−'} ${b} × ${c}`,
    expectedValue: res,
    expectedDisplay: fmtSignedNum(res),
    hints: [
      `Primero multiplica ${b} × ${c}.`,
      add ? `Luego suma ese resultado a ${a}.` : `Luego réstalo a ${a}.`,
    ],
    steps: [
      { title: 'Multiplicación', expression: `${b} × ${c} = ${prod}`, explanation: 'MU se resuelve antes que A y S.', ruleTag: 'PAPOMUDAS' },
      { title: add ? 'Adición' : 'Sustracción', expression: `${a} ${add ? '+' : '−'} ${prod} = ${fmtSignedNum(res)}`, explanation: `Resultado final: ${fmtSignedNum(res)}.` },
    ],
    templateKey: 'm2_basic_order',
  };
}

function genM2Intermediate(): Exercise {
  // a * (b - c) + d : e
  const e = randInt(2, 7) * (Math.random() < 0.5 ? -1 : 1);
  const q = randInt(2, 9) * (Math.random() < 0.5 ? -1 : 1);
  const d = e * q;
  const a = randInt(2, 7) * (Math.random() < 0.6 ? -1 : 1);
  const b = randInt(2, 12);
  const c = randInt(4, 15);
  const paren = b - c;
  const prod = a * paren;
  const res = prod + q;

  return {
    id: makeId('gen'),
    signature: `m2-int-${a}-${b}-${c}-${d}-${e}`,
    moduleId: 'mod2',
    difficulty: 'intermedio',
    source: 'generado',
    category: 'Paréntesis y negativos',
    title: 'Operación combinada con paréntesis',
    prompt: 'Resuelve aplicando PAPOMUDAS y regla de signos:',
    expression: `${fmtSignedWrap(a)} × (${b} − ${c}) ${d >= 0 ? `+ ${d}` : `− ${Math.abs(d)}`} : ${fmtSignedWrap(e)}`,
    expectedValue: res,
    expectedDisplay: fmtSignedNum(res),
    hints: [
      `Primero resuelve el paréntesis (${b} − ${c}).`,
      `Después realiza la multiplicación y la división (${fmtSignedWrap(d)} : ${fmtSignedWrap(e)}).`,
    ],
    steps: [
      { title: 'Paréntesis', expression: `(${b} − ${c}) = ${fmtSignedNum(paren)}`, explanation: 'Resolvemos primero lo agrupado en paréntesis.' },
      { title: 'Multiplicación', expression: `${fmtSignedWrap(a)} × ${fmtSignedWrap(paren)} = ${fmtSignedNum(prod)}`, explanation: 'Aplicamos regla de signos.' },
      { title: 'División', expression: `${fmtSignedWrap(d)} : ${fmtSignedWrap(e)} = ${fmtSignedNum(q)}`, explanation: 'Calculamos el segundo término.' },
      { title: 'Suma final', expression: `${fmtSignedNum(prod)} + ${fmtSignedWrap(q)} = ${fmtSignedNum(res)}`, explanation: `Resultado final: ${fmtSignedNum(res)}.` },
    ],
    templateKey: 'm2_paren_single',
  };
}

function genM2Challenge(templateKey?: string): Exercise {
  if (templateKey === 'm2_nested_braces' || Math.random() < 0.45) {
    // {(a) * [b - c] + k} : (d) + e  ensuring exact division by d
    const d = pick([-6, -5, -4, -3, -2, 3, 4, 5]);
    const a = randInt(2, 6) * -1;
    const diff = randInt(2, 7) * -1; // b - c = diff
    const b = randInt(2, 9);
    const c = b - diff;
    const prod = a * diff; // positive
    // Pick k so (prod + k) is a multiple of d
    const targetQ = randInt(-12, 12);
    const k = targetQ * d - prod;
    const e = randInt(-12, 18);
    const res = targetQ + e;
    const braceVal = prod + k;

    return {
      id: makeId('gen'),
      signature: `m2-braces-${a}-${b}-${c}-${k}-${d}-${e}`,
      moduleId: 'mod2',
      difficulty: 'desafio',
      source: 'generado',
      category: 'Llaves, corchetes y paréntesis',
      title: 'Agrupación con tres niveles',
      prompt: 'Resuelve desde el interior hacia afuera: [ ], luego { }, división y suma final:',
      expression: `{${fmtSignedWrap(a)} × [${b} − ${c}] ${k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`}} : ${fmtSignedWrap(d)} ${e >= 0 ? `+ ${e}` : `− ${Math.abs(e)}`}`,
      expectedValue: res,
      expectedDisplay: fmtSignedNum(res),
      hints: [
        `Comienza resolviendo el corchete [${b} − ${c}].`,
        `Luego multiplica por ${fmtSignedWrap(a)} y opera con ${k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`} dentro de las llaves.`,
      ],
      steps: [
        { title: 'Corchete interior', expression: `[${b} − ${c}] = ${fmtSignedNum(diff)}`, explanation: 'Resolvemos primero el nivel más interno.' },
        { title: 'Multiplicación dentro de llaves', expression: `${fmtSignedWrap(a)} × ${fmtSignedWrap(diff)} = ${fmtSignedNum(prod)}`, explanation: 'La multiplicación va antes de la suma/resta dentro de las llaves.' },
        { title: 'Total dentro de llaves', expression: `{${fmtSignedNum(prod)} ${k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`}} = ${fmtSignedNum(braceVal)}`, explanation: 'Cerramos las llaves.' },
        { title: 'División', expression: `${fmtSignedNum(braceVal)} : ${fmtSignedWrap(d)} = ${fmtSignedNum(targetQ)}`, explanation: 'Dividimos antes de sumar/restar el último término.' },
        { title: 'Operación final', expression: `${fmtSignedNum(targetQ)} ${e >= 0 ? `+ ${e}` : `− ${Math.abs(e)}`} = ${fmtSignedNum(res)}`, explanation: `Resultado final: ${fmtSignedNum(res)}.` },
      ],
      templateKey: 'm2_nested_braces',
    };
  }

  // (a) * [b - c * (d + e)] + m : n
  const a = randInt(2, 6) * -1;
  const d = randInt(2, 6);
  const e = randInt(2, 5);
  const sumDE = d + e;
  const c = randInt(2, 3);
  const b = randInt(3, 12);
  const bracket = b - c * sumDE;
  const n = pick([-4, -3, -2, 3, 4]);
  const q = randInt(-8, 8);
  const m = n * q;
  const prod = a * bracket;
  const res = prod + q;

  return {
    id: makeId('gen'),
    signature: `m2-brk-${a}-${b}-${c}-${d}-${e}-${m}-${n}`,
    moduleId: 'mod2',
    difficulty: 'desafio',
    source: 'generado',
    category: 'Corchetes y negativos',
    title: 'Paréntesis dentro de corchetes',
    prompt: 'Resuelve cuidadosamente respetando cada signo de agrupación:',
    expression: `${fmtSignedWrap(a)} × [${b} − ${c} × (${d} + ${e})] ${m >= 0 ? `+ ${m}` : `− ${Math.abs(m)}`} : ${fmtSignedWrap(n)}`,
    expectedValue: res,
    expectedDisplay: fmtSignedNum(res),
    hints: [
      `Primero suma (${d} + ${e}) dentro del paréntesis redondo.`,
      `Luego multiplica por ${c} y réstalo de ${b} dentro del corchete.`,
    ],
    steps: [
      { title: 'Paréntesis interior', expression: `(${d} + ${e}) = ${sumDE}`, explanation: 'Empezamos por ( ).' },
      { title: 'Interior del corchete', expression: `[${b} − ${c * sumDE}] = ${fmtSignedNum(bracket)}`, explanation: `Primero ${c} × ${sumDE} = ${c * sumDE}, luego restamos desde ${b}.` },
      { title: 'Multiplicación y división', expression: `${fmtSignedNum(prod)} + ${fmtSignedWrap(q)}`, explanation: `${fmtSignedWrap(a)} × ${fmtSignedWrap(bracket)} = ${fmtSignedNum(prod)} y ${fmtSignedWrap(m)} : ${fmtSignedWrap(n)} = ${fmtSignedNum(q)}.` },
      { title: 'Resultado final', expression: fmtSignedNum(res), explanation: 'Resolvemos la suma final con regla de signos.' },
    ],
    templateKey: 'm2_nested_brackets',
  };
}

// ---------- MÓDULO 3 GENERATORS (Multi-part written problems) ----------

function genM3Temperature(difficulty: Difficulty): Exercise {
  const city = pick(['Temuco', 'Valdivia', 'Osorno', 'Puerto Montt', 'Coyhaique', 'Punta Arenas']);
  const start = -randInt(2, 9);
  const rise = randInt(Math.abs(start) + 2, Math.abs(start) + 10);
  const morning = start + rise;
  const drop = randInt(morning + 1, morning + 8);
  const night = morning - drop;

  if (difficulty === 'desafio') {
    const tTue = start + rise;
    const dWed = randInt(4, 11);
    const tWed = tTue - dWed;
    const rThu = randInt(3, 9);
    const tThu = tWed + rThu;
    const dFri = randInt(3, 9);
    const tFri = tThu - dFri;
    return {
      id: makeId('gen'),
      signature: `m3-temp-w-${start}-${rise}-${dWed}-${rThu}-${dFri}`,
      moduleId: 'mod3',
      difficulty: 'desafio',
      source: 'generado',
      category: 'Variaciones de temperatura',
      title: `Registro térmico de 5 días en ${city}`,
      prompt: `En ${city}, el lunes la temperatura comienza en ${fmtSignedNum(start)} °C. El martes aumenta ${rise} °C, el miércoles disminuye ${dWed} °C, el jueves aumenta ${rThu} °C y el viernes disminuye ${dFri} °C.`,
      expectedDisplay: `Miércoles: ${fmtSignedNum(tWed)} °C · Viernes: ${fmtSignedNum(tFri)} °C`,
      subQuestions: [
        {
          id: 'q1',
          prompt: '¿Qué temperatura se registró el miércoles?',
          placeholder: 'Ej: -5°C o 5 grados bajo cero',
          exampleHint: tWed < 0 ? `${fmtSignedNum(tWed)}°C o ${Math.abs(tWed)} bajo cero` : `${tWed}°C`,
          kind: 'temperature',
          expectedNumber: tWed,
          canonicalAnswer: `${fmtSignedNum(tWed)} °C`,
        },
        {
          id: 'q2',
          prompt: '¿Cuál fue la temperatura al finalizar el viernes?',
          placeholder: 'Ej: -2°C o 2 grados bajo cero',
          exampleHint: tFri < 0 ? `${fmtSignedNum(tFri)}°C o ${Math.abs(tFri)} bajo cero` : `${tFri}°C`,
          kind: 'temperature',
          expectedNumber: tFri,
          canonicalAnswer: `${fmtSignedNum(tFri)} °C`,
        },
      ],
      hints: [
        'Anota cada día por separado: lunes → martes → miércoles → jueves → viernes.',
        '"Aumenta" suma (+) y "disminuye" resta (−).',
      ],
      steps: [
        { title: 'Martes', expression: `${fmtSignedNum(start)} + ${rise} = ${fmtSignedNum(tTue)} °C`, explanation: 'Aumento de temperatura.' },
        { title: 'Miércoles', expression: `${fmtSignedNum(tTue)} − ${dWed} = ${fmtSignedNum(tWed)} °C`, explanation: 'Descenso del miércoles.' },
        { title: 'Jueves', expression: `${fmtSignedNum(tWed)} + ${rThu} = ${fmtSignedNum(tThu)} °C`, explanation: 'Aumento del jueves.' },
        { title: 'Viernes', expression: `${fmtSignedNum(tThu)} − ${dFri} = ${fmtSignedNum(tFri)} °C`, explanation: 'Temperatura final al cierre del viernes.' },
      ],
      visual: {
        type: 'thermometer',
        unit: '°C',
        min: Math.min(start, tTue, tWed, tThu, tFri) - 2,
        max: Math.max(start, tTue, tWed, tThu, tFri) + 2,
        points: [
          { label: 'Lun', value: start },
          { label: 'Mar', value: tTue },
          { label: 'Mié', value: tWed },
          { label: 'Jue', value: tThu },
          { label: 'Vie', value: tFri },
        ],
      },
      templateKey: 'm3_temp_week',
    };
  }

  return {
    id: makeId('gen'),
    signature: `m3-temp-d-${start}-${rise}-${drop}`,
    moduleId: 'mod3',
    difficulty,
    source: 'generado',
    category: 'Temperaturas bajo cero',
    title: `Temperatura diaria en ${city}`,
    prompt: `En ${city}, durante la madrugada la temperatura era de ${fmtSignedNum(start)} °C. Durante la mañana aumentó ${rise} °C y, durante la noche, descendió ${drop} °C.`,
    expectedDisplay: `Mañana: ${fmtSignedNum(morning)} °C · Final: ${fmtSignedNum(night)} °C`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuál fue la temperatura durante la mañana?',
        placeholder: 'Ej: 5°C o 5 grados',
        exampleHint: `${morning}°C o ${morning} grados`,
        kind: 'temperature',
        expectedNumber: morning,
        canonicalAnswer: `${fmtSignedNum(morning)} °C`,
      },
      {
        id: 'q2',
        prompt: '¿Cuál fue la temperatura al finalizar el día?',
        placeholder: 'Ej: -2°C o 2 grados bajo cero',
        exampleHint: night < 0 ? `${fmtSignedNum(night)}°C o ${Math.abs(night)} grados bajo cero` : `${night}°C`,
        kind: 'temperature',
        expectedNumber: night,
        canonicalAnswer: `${fmtSignedNum(night)} °C`,
      },
    ],
    hints: [
      `Suma ${rise} a ${fmtSignedNum(start)} para obtener la temperatura de la mañana.`,
      `Luego resta ${drop} para encontrar la temperatura al finalizar el día.`,
    ],
    steps: [
      {
        title: 'Mañana',
        expression: `${fmtSignedNum(start)} + ${rise} = ${fmtSignedNum(morning)} °C`,
        explanation: 'Al subir por sobre cero queda positiva.',
      },
      {
        title: 'Final del día',
        expression: `${fmtSignedNum(morning)} − ${drop} = ${fmtSignedNum(night)} °C`,
        explanation:
          night < 0
            ? `Termina ${Math.abs(night)} grado(s) bajo cero.`
            : `Termina en ${night} °C.`,
      },
    ],
    visual: {
      type: 'thermometer',
      unit: '°C',
      min: Math.min(start, morning, night) - 2,
      max: Math.max(start, morning, night) + 2,
      points: [
        { label: 'Madrug.', value: start },
        { label: 'Mañana', value: morning },
        { label: 'Noche', value: night },
      ],
    },
    templateKey: 'm3_temp_day',
  };
}

function genM3Bank(difficulty: Difficulty): Exercise {
  if (difficulty === 'desafio') {
    const start = -randInt(20, 60) * 1000;
    const depCount = 2;
    const depEach = randInt(20, 35) * 1000;
    const buyCount = 3;
    const buyEach = randInt(10, 18) * 1000;
    const dep2 = randInt(15, 30) * 1000;
    const bill = randInt(25, 45) * 1000;
    const w1 = start + depCount * depEach - buyCount * buyEach;
    const finalBal = w1 + dep2 - bill;
    const cat = finalBal < 0 ? 'deuda' : finalBal > 0 ? 'disponible' : 'cero';
    const qualText =
      cat === 'deuda'
        ? `Queda con una deuda de ${fmtMoneyCL(Math.abs(finalBal))}`
        : cat === 'disponible'
        ? `Queda con ${fmtMoneyCL(finalBal)} disponibles`
        : 'Queda con saldo en $0';

    return {
      id: makeId('gen'),
      signature: `m3-bank-m-${start}-${depEach}-${buyEach}-${dep2}-${bill}`,
      moduleId: 'mod3',
      difficulty: 'desafio',
      source: 'generado',
      category: 'Saldos bancarios con multiplicación',
      title: 'Balance mensual de una cuenta',
      prompt: `Una persona comienza el mes con un saldo negativo de ${fmtMoneyCL(Math.abs(start))}. En la primera semana recibe ${depCount} depósitos de ${fmtMoneyCL(depEach)} cada uno y realiza ${buyCount} compras de ${fmtMoneyCL(buyEach)} cada una. En la segunda semana recibe un depósito adicional de ${fmtMoneyCL(dep2)} y paga una cuenta de ${fmtMoneyCL(bill)}.`,
      expectedDisplay: `Saldo: ${fmtMoneyCL(finalBal)} · ${qualText}`,
      subQuestions: [
        {
          id: 'q1',
          prompt: '¿Cuál es el saldo final de su cuenta?',
          placeholder: 'Ej: -$18.000 o $12.000',
          exampleHint: fmtMoneyCL(finalBal),
          kind: 'money_balance',
          expectedNumber: finalBal,
          canonicalAnswer: fmtMoneyCL(finalBal),
        },
        {
          id: 'q2',
          prompt: '¿Queda con dinero disponible o con deuda? Explica brevemente con el monto.',
          placeholder: 'Ej: Queda con una deuda de $18.000',
          exampleHint: qualText,
          kind: 'qualitative_money',
          expectedNumber: finalBal,
          expectedCategory: cat,
          canonicalAnswer: qualText,
        },
      ],
      hints: [
        `Multiplica primero los movimientos repetidos: ${depCount} × ${fmtMoneyCL(depEach)} y ${buyCount} × ${fmtMoneyCL(buyEach)}.`,
        'Parte del saldo inicial negativo y suma depósitos / resta compras.',
      ],
      steps: [
        { title: 'Depósitos y compras semana 1', expression: `${depCount} × ${fmtMoneyCL(depEach)} = ${fmtMoneyCL(depCount * depEach)} · ${buyCount} × ${fmtMoneyCL(buyEach)} = ${fmtMoneyCL(buyCount * buyEach)}`, explanation: 'Agrupamos los movimientos repetidos.' },
        { title: 'Saldo fin semana 1', expression: `${fmtMoneyCL(start)} + ${fmtMoneyCL(depCount * depEach)} − ${fmtMoneyCL(buyCount * buyEach)} = ${fmtMoneyCL(w1)}`, explanation: 'Sumamos y restamos de izquierda a derecha.' },
        { title: 'Saldo final', expression: `${fmtMoneyCL(w1)} + ${fmtMoneyCL(dep2)} − ${fmtMoneyCL(bill)} = ${fmtMoneyCL(finalBal)}`, explanation: qualText + '.' },
      ],
      visual: {
        type: 'money',
        unit: '$',
        min: Math.min(start, w1, finalBal, 0) - 5000,
        max: Math.max(start, w1, finalBal, 0) + 10000,
        points: [
          { label: 'Inicio', value: start },
          { label: 'Sem. 1', value: w1 },
          { label: 'Dep.', value: w1 + dep2 },
          { label: 'Final', value: finalBal },
        ],
      },
      templateKey: 'm3_bank_month',
    };
  }

  const start = randInt(20, 48) * 1000;
  const purchase = start + randInt(5, 16) * 1000;
  const transfer = randInt(12, 26) * 1000;
  const bill = randInt(15, 32) * 1000;
  const afterBuy = start - purchase;
  const afterTransfer = afterBuy + transfer;
  const finalBal = afterTransfer - bill;
  const cat = finalBal < 0 ? 'deuda' : finalBal > 0 ? 'disponible' : 'cero';
  const qualText =
    cat === 'deuda'
      ? `Queda con una deuda de ${fmtMoneyCL(Math.abs(finalBal))}`
      : cat === 'disponible'
      ? `Queda con ${fmtMoneyCL(finalBal)} disponibles`
      : 'Queda con saldo en $0';

  return {
    id: makeId('gen'),
    signature: `m3-bank-d-${start}-${purchase}-${transfer}-${bill}`,
    moduleId: 'mod3',
    difficulty,
    source: 'generado',
    category: 'Saldos bancarios y deuda',
    title: 'Movimientos diarios en cuenta',
    prompt: `Una persona tiene un saldo inicial de ${fmtMoneyCL(start)} en su cuenta bancaria. Durante el día realiza una compra de ${fmtMoneyCL(purchase)}, luego recibe una transferencia de ${fmtMoneyCL(transfer)} y finalmente paga una cuenta de ${fmtMoneyCL(bill)}.`,
    expectedDisplay: `Saldo: ${fmtMoneyCL(finalBal)} · ${qualText}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuál es el saldo después de todas las transacciones?',
        placeholder: 'Ej: -$4.000 o $6.000',
        exampleHint: fmtMoneyCL(finalBal),
        kind: 'money_balance',
        expectedNumber: finalBal,
        canonicalAnswer: fmtMoneyCL(finalBal),
      },
      {
        id: 'q2',
        prompt: '¿Queda con dinero disponible o con una deuda? Explica brevemente con el monto.',
        placeholder: 'Ej: Queda con una deuda de $4.000',
        exampleHint: qualText,
        kind: 'qualitative_money',
        expectedNumber: finalBal,
        expectedCategory: cat,
        canonicalAnswer: qualText,
      },
    ],
    hints: [
      'Las compras y pagos restan (−); las transferencias recibidas suman (+).',
      `Paso 1: ${fmtMoneyCL(start)} − ${fmtMoneyCL(purchase)} = ${fmtMoneyCL(afterBuy)}.`,
    ],
    steps: [
      { title: 'Después de la compra', expression: `${fmtMoneyCL(start)} − ${fmtMoneyCL(purchase)} = ${fmtMoneyCL(afterBuy)}`, explanation: 'La compra excede el saldo inicial.' },
      { title: 'Después de la transferencia', expression: `${fmtMoneyCL(afterBuy)} + ${fmtMoneyCL(transfer)} = ${fmtMoneyCL(afterTransfer)}`, explanation: 'Se abona la transferencia recibida.' },
      { title: 'Después del pago de cuenta', expression: `${fmtMoneyCL(afterTransfer)} − ${fmtMoneyCL(bill)} = ${fmtMoneyCL(finalBal)}`, explanation: qualText + '.' },
    ],
    visual: {
      type: 'money',
      unit: '$',
      min: Math.min(start, afterBuy, afterTransfer, finalBal, 0) - 4000,
      max: Math.max(start, afterBuy, afterTransfer, finalBal, 0) + 6000,
      points: [
        { label: 'Inicio', value: start },
        { label: 'Compra', value: afterBuy },
        { label: 'Transf.', value: afterTransfer },
        { label: 'Final', value: finalBal },
      ],
    },
    templateKey: 'm3_bank_day',
  };
}

function genM3Elevator(difficulty: Difficulty): Exercise {
  const start = randInt(2, 6);
  const down1 = start + randInt(2, 5);
  const p1 = start - down1;
  const up1 = randInt(3, 7);
  const p2 = p1 + up1;
  const down2 = randInt(2, 6);
  const finalFloor = p2 - down2;
  const lowest = Math.min(start, p1, p2, finalFloor);
  const climbFromLowest = finalFloor - lowest;

  return {
    id: makeId('gen'),
    signature: `m3-elev-${start}-${down1}-${up1}-${down2}`,
    moduleId: 'mod3',
    difficulty,
    source: 'generado',
    category: 'Ascensor y subterráneos',
    title: 'Recorrido vertical en edificio',
    prompt: `Un ascensor se encuentra inicialmente en el piso ${start}. Primero desciende ${down1} pisos, luego sube ${up1} pisos y finalmente vuelve a descender ${down2} pisos.`,
    expectedDisplay: `Piso final: ${fmtSignedNum(finalFloor)} · Subió desde lo más bajo: ${climbFromLowest} pisos`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿En qué piso termina el ascensor?',
        placeholder: finalFloor < 0 ? 'Ej: piso -3 o subterráneo 3' : 'Ej: piso 2',
        exampleHint: finalFloor < 0 ? `piso ${fmtSignedNum(finalFloor)} o subterráneo ${Math.abs(finalFloor)}` : `piso ${finalFloor}`,
        kind: 'floor',
        expectedNumber: finalFloor,
        canonicalAnswer: finalFloor < 0 ? `Piso ${fmtSignedNum(finalFloor)} (subterráneo ${Math.abs(finalFloor)})` : `Piso ${finalFloor}`,
      },
      {
        id: 'q2',
        prompt: '¿Cuántos pisos tuvo que subir desde su posición más baja para llegar a su posición final?',
        placeholder: 'Ej: 2 pisos',
        exampleHint: `${climbFromLowest} ${climbFromLowest === 1 ? 'piso' : 'pisos'}`,
        kind: 'distance_positive',
        expectedNumber: climbFromLowest,
        canonicalAnswer: `${climbFromLowest} ${climbFromLowest === 1 ? 'piso' : 'pisos'}`,
      },
    ],
    hints: [
      'Anota cada parada del ascensor para encontrar tanto el piso final como el mínimo.',
      'La distancia entre dos pisos se expresa siempre como número positivo.',
    ],
    steps: [
      { title: 'Primer descenso', expression: `${start} − ${down1} = ${fmtSignedNum(p1)}`, explanation: 'Pasa por la planta baja hacia el subterráneo.' },
      { title: 'Subida', expression: `${fmtSignedNum(p1)} + ${up1} = ${fmtSignedNum(p2)}`, explanation: 'Posición intermedia.' },
      { title: 'Segundo descenso', expression: `${fmtSignedNum(p2)} − ${down2} = ${fmtSignedNum(finalFloor)}`, explanation: `Posición final: piso ${fmtSignedNum(finalFloor)}.` },
      { title: 'Desde la posición más baja', expression: `${fmtSignedNum(finalFloor)} − (${fmtSignedNum(lowest)}) = ${climbFromLowest}`, explanation: `La posición más baja fue ${fmtSignedNum(lowest)}.` },
    ],
    visual: {
      type: 'elevator',
      unit: 'piso',
      min: lowest - 1,
      max: Math.max(start, p2, 2) + 1,
      points: [
        { label: 'Inicio', value: start },
        { label: 'Baja', value: p1 },
        { label: 'Sube', value: p2 },
        { label: 'Final', value: finalFloor },
      ],
    },
    templateKey: 'm3_elevator',
  };
}

function genM3Diver(difficulty: Difficulty): Exercise {
  const startDepth = randInt(8, 18);
  const down = randInt(5, 12);
  const afterDown = -(startDepth + down);
  const up = randInt(6, Math.abs(afterDown) - 3);
  const finalDepth = afterDown + up;
  const toSurface = Math.abs(finalDepth);

  return {
    id: makeId('gen'),
    signature: `m3-diver-${startDepth}-${down}-${up}`,
    moduleId: 'mod3',
    difficulty,
    source: 'generado',
    category: 'Buceo y profundidad',
    title: 'Profundidad de un buzo',
    prompt: `Un buzo se encuentra inicialmente a ${startDepth} metros bajo el nivel del mar. Luego desciende otros ${down} metros y posteriormente asciende ${up} metros.`,
    expectedDisplay: `Tras descender: ${fmtSignedNum(afterDown)} m · Termina: ${fmtSignedNum(finalDepth)} m · Para subir: ${toSurface} m`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿A qué profundidad se encuentra después de descender?',
        placeholder: 'Ej: -20 m o 20 m bajo el nivel del mar',
        exampleHint: `${fmtSignedNum(afterDown)} m o ${Math.abs(afterDown)} metros de profundidad`,
        kind: 'depth',
        expectedNumber: afterDown,
        canonicalAnswer: `${Math.abs(afterDown)} m bajo el nivel del mar (${fmtSignedNum(afterDown)} m)`,
      },
      {
        id: 'q2',
        prompt: '¿A qué profundidad termina?',
        placeholder: 'Ej: -5 m o 5 m bajo el nivel del mar',
        exampleHint: `${fmtSignedNum(finalDepth)} m o ${toSurface} m de profundidad`,
        kind: 'depth',
        expectedNumber: finalDepth,
        canonicalAnswer: `${toSurface} m bajo el nivel del mar (${fmtSignedNum(finalDepth)} m)`,
      },
      {
        id: 'q3',
        prompt: '¿Cuántos metros necesita ascender para llegar a la superficie?',
        placeholder: 'Ej: 5 metros',
        exampleHint: `${toSurface} metros`,
        kind: 'distance_positive',
        expectedNumber: toSurface,
        canonicalAnswer: `${toSurface} metros`,
      },
    ],
    hints: [
      `La posición inicial es −${startDepth} m.`,
      'Ascender significa sumar (+) y llegar a la superficie significa alcanzar 0 m.',
    ],
    steps: [
      { title: 'Después de descender', expression: `−${startDepth} − ${down} = ${fmtSignedNum(afterDown)} m`, explanation: 'Dos descensos bajo el mar se suman en valor absoluto.' },
      { title: 'Posición final', expression: `${fmtSignedNum(afterDown)} + ${up} = ${fmtSignedNum(finalDepth)} m`, explanation: `Queda a ${toSurface} m bajo el nivel del mar.` },
      { title: 'Ascenso a superficie', expression: `0 − (${fmtSignedNum(finalDepth)}) = ${toSurface} m`, explanation: `Debe subir ${toSurface} metros.` },
    ],
    visual: {
      type: 'diver',
      unit: 'm',
      min: afterDown - 3,
      max: 2,
      points: [
        { label: 'Superf.', value: 0 },
        { label: 'Inicio', value: -startDepth },
        { label: 'Fondo', value: afterDown },
        { label: 'Final', value: finalDepth },
      ],
    },
    templateKey: 'm3_diver',
  };
}

function genM3Stock(difficulty: Difficulty): Exercise {
  const deficit = randInt(10, 28);
  const boxes1 = randInt(3, 5);
  const perBox1 = randInt(8, 14);
  const delivered = randInt(22, 42);
  const boxes2 = randInt(1, 3);
  const perBox2 = randInt(10, 20);
  const in1 = boxes1 * perBox1;
  const in2 = boxes2 * perBox2;
  const afterMorn = -deficit + in1;
  const afterDeliv = afterMorn - delivered;
  const finalStock = afterDeliv + in2;
  const cat = finalStock > 0 ? 'si_sobran' : finalStock < 0 ? 'no_faltan' : 'exacto';
  const qualText =
    cat === 'si_sobran'
      ? `Sí, logró cubrir el déficit y sobran ${finalStock} unidades`
      : cat === 'no_faltan'
      ? `No, aún faltan ${Math.abs(finalStock)} unidades`
      : 'Sí, cubrió el déficit justo (no sobran ni faltan)';
  const place = pick(['una farmacia', 'una bodega municipal', 'un centro de salud']);

  return {
    id: makeId('gen'),
    signature: `m3-stock-${deficit}-${boxes1}-${perBox1}-${delivered}-${boxes2}-${perBox2}`,
    moduleId: 'mod3',
    difficulty,
    source: 'generado',
    category: 'Reposición de stock',
    title: 'Control de stock e inventario',
    prompt: `En ${place} se inicia el día con un déficit de ${deficit} unidades respecto del stock requerido. Durante la mañana se reciben ${boxes1} cajas con ${perBox1} unidades cada una. Luego se entregan ${delivered} unidades y por la tarde llegan ${boxes2} cajas adicionales con ${perBox2} unidades cada una.`,
    expectedDisplay: `Saldo final: ${finalStock > 0 ? `+${finalStock}` : fmtSignedNum(finalStock)} u · ${qualText}`,
    subQuestions: [
      {
        id: 'q1',
        prompt: '¿Cuál es el saldo final de unidades respecto del stock requerido?',
        placeholder: finalStock >= 0 ? 'Ej: +18 unidades' : 'Ej: -6 unidades o faltan 6 unidades',
        exampleHint: finalStock > 0 ? `+${finalStock} unidades` : `${fmtSignedNum(finalStock)} unidades`,
        kind: 'stock_balance',
        expectedNumber: finalStock,
        canonicalAnswer: `${finalStock > 0 ? `+${finalStock}` : fmtSignedNum(finalStock)} unidades`,
      },
      {
        id: 'q2',
        prompt: '¿Se logró cubrir el déficit inicial y cuántas unidades sobran o faltan?',
        placeholder: 'Ej: Sí, sobran 18 unidades / No, faltan 6 unidades',
        exampleHint: qualText,
        kind: 'qualitative_stock',
        expectedNumber: finalStock,
        expectedCategory: cat,
        canonicalAnswer: qualText,
      },
    ],
    hints: [
      `El déficit inicial se escribe como −${deficit}.`,
      `Multiplica cajas por unidades antes de sumar o restar: ${boxes1} × ${perBox1} y ${boxes2} × ${perBox2}.`,
    ],
    steps: [
      { title: 'Expresión combinada', expression: `−${deficit} + ${boxes1} × ${perBox1} − ${delivered} + ${boxes2} × ${perBox2}`, explanation: 'Las recepciones suman y las entregas restan.' },
      { title: 'Multiplicaciones', expression: `−${deficit} + ${in1} − ${delivered} + ${in2}`, explanation: `${boxes1} × ${perBox1} = ${in1} y ${boxes2} × ${perBox2} = ${in2}.` },
      { title: 'Saldo final', expression: `${fmtSignedNum(afterMorn)} − ${delivered} + ${in2} = ${finalStock > 0 ? `+${finalStock}` : fmtSignedNum(finalStock)}`, explanation: qualText + '.' },
    ],
    visual: {
      type: 'stock',
      unit: 'u',
      min: Math.min(-deficit, afterDeliv, finalStock, 0) - 4,
      max: Math.max(afterMorn, finalStock, 5) + 4,
      points: [
        { label: 'Inicio', value: -deficit },
        { label: 'Mañana', value: afterMorn },
        { label: 'Entrega', value: afterDeliv },
        { label: 'Tarde', value: finalStock },
      ],
    },
    templateKey: 'm3_stock_pharmacy',
  };
}

// ---------- PUBLIC DISPATCHERS ----------

function buildByTemplate(
  moduleId: ModuleId,
  difficulty: Difficulty,
  templateKey?: string
): Exercise {
  if (moduleId === 'mod4') {
    return generateMod4Exercise(difficulty, templateKey);
  }

  if (moduleId === 'mod1') {
    if (templateKey === 'm1_nat_add' || templateKey === 'm1_nat_sub' || templateKey === 'm1_nat_mul' || templateKey === 'm1_nat_div') {
      return genM1NaturalOp(templateKey);
    }
    if (
      templateKey === 'm1_int_add_same' ||
      templateKey === 'm1_int_add_diff' ||
      templateKey === 'm1_int_sub_neg' ||
      templateKey === 'm1_int_mul' ||
      templateKey === 'm1_int_div'
    ) {
      return genM1IntegerSigns(templateKey);
    }
    if (difficulty === 'basico') return genM1NaturalOp();
    if (difficulty === 'intermedio') return genM1IntegerSigns();
    return genM1Challenge();
  }

  if (moduleId === 'mod2') {
    if (templateKey === 'm2_basic_order' || templateKey === 'm2_same_priority') {
      return genM2Basic(templateKey);
    }
    if (templateKey === 'm2_paren_single') return genM2Intermediate();
    if (templateKey === 'm2_nested_brackets' || templateKey === 'm2_nested_braces') {
      return genM2Challenge(templateKey);
    }
    if (difficulty === 'basico') return genM2Basic();
    if (difficulty === 'intermedio') return genM2Intermediate();
    return genM2Challenge();
  }

  // mod3
  if (templateKey === 'm3_temp_day' || templateKey === 'm3_temp_week') return genM3Temperature(difficulty);
  if (templateKey === 'm3_bank_day' || templateKey === 'm3_bank_month') return genM3Bank(difficulty);
  if (templateKey === 'm3_elevator') return genM3Elevator(difficulty);
  if (templateKey === 'm3_diver') return genM3Diver(difficulty);
  if (templateKey === 'm3_stock_pharmacy') return genM3Stock(difficulty);

  const builder = pick([
    () => genM3Temperature(difficulty),
    () => genM3Bank(difficulty),
    () => genM3Elevator(difficulty),
    () => genM3Diver(difficulty),
    () => genM3Stock(difficulty),
  ]);
  return builder();
}

/** Archetype blueprints faithfully matching the structure of the uploaded PDF guides (with fresh numbers) */
function getGuideBlueprints(
  moduleId: ModuleId,
  difficulty: Difficulty
): { templateKey: string; label: string }[] {
  if (moduleId === 'mod4') {
    return getMod4SeriesTemplates(difficulty).map((tk) => ({
      templateKey: tk,
      label: 'Ejercicios generados',
    }));
  }

  if (moduleId === 'mod1') {
    if (difficulty === 'basico') {
      return [
        { templateKey: 'm1_nat_add', label: 'Formato guía · Adición' },
        { templateKey: 'm1_nat_sub', label: 'Formato guía · Sustracción' },
        { templateKey: 'm1_nat_mul', label: 'Formato guía · Multiplicación' },
        { templateKey: 'm1_nat_div', label: 'Formato guía · División' },
        { templateKey: 'm1_int_add_diff', label: 'Formato guía · Introducción a signos' },
      ];
    }
    if (difficulty === 'intermedio') {
      return [
        { templateKey: 'm1_int_add_same', label: 'Formato guía · Signos iguales' },
        { templateKey: 'm1_int_add_diff', label: 'Formato guía · Distinto signo (SVM)' },
        { templateKey: 'm1_int_sub_neg', label: 'Formato guía · Resta de negativo' },
        { templateKey: 'm1_int_mul', label: 'Formato guía · Multiplicación' },
        { templateKey: 'm1_int_div', label: 'Formato guía · División' },
      ];
    }
    return [
      { templateKey: 'm1_chain', label: 'Formato guía · Cadena con signos' },
      { templateKey: 'm1_chain', label: 'Formato guía · Combinada corta' },
      { templateKey: 'm1_int_sub_neg', label: 'Formato guía · Doble signo' },
      { templateKey: 'm1_chain', label: 'Formato guía · Producto y suma' },
      { templateKey: 'm1_chain', label: 'Formato guía · División y resta' },
    ];
  }

  if (moduleId === 'mod2') {
    if (difficulty === 'basico') {
      return [
        { templateKey: 'm2_basic_order', label: 'Formato guía · Jerarquía básica' },
        { templateKey: 'm2_same_priority', label: 'Formato guía · Izquierda a derecha' },
        { templateKey: 'm2_basic_order', label: 'Formato guía · Producto y suma' },
        { templateKey: 'm2_same_priority', label: 'Formato guía · División y producto' },
        { templateKey: 'm2_paren_single', label: 'Formato guía · Con paréntesis' },
      ];
    }
    if (difficulty === 'intermedio') {
      return [
        { templateKey: 'm2_paren_single', label: 'Formato guía · Paréntesis y negativos' },
        { templateKey: 'm2_paren_single', label: 'Formato guía · Dos términos' },
        { templateKey: 'm2_same_priority', label: 'Formato guía · Igual prioridad' },
        { templateKey: 'm2_nested_brackets', label: 'Formato guía · Corchetes' },
        { templateKey: 'm2_paren_single', label: 'Formato guía · Combinada con división' },
      ];
    }
    return [
      { templateKey: 'm2_nested_brackets', label: 'Formato guía · Corchetes y negativos' },
      { templateKey: 'm2_nested_braces', label: 'Formato guía · Llaves y corchetes' },
      { templateKey: 'm2_nested_brackets', label: 'Formato guía · Paréntesis anidados' },
      { templateKey: 'm2_nested_braces', label: 'Formato guía · Tres niveles' },
      { templateKey: 'm2_nested_brackets', label: 'Formato guía · División y corchetes' },
    ];
  }

  // mod3 — covers all 5 real-life contexts from the uploaded PDFs with brand-new scenarios & numbers
  return [
    { templateKey: 'm3_temp_day', label: 'Formato guía · Temperaturas' },
    { templateKey: 'm3_bank_day', label: 'Formato guía · Cuenta bancaria' },
    { templateKey: 'm3_elevator', label: 'Formato guía · Ascensor' },
    { templateKey: 'm3_diver', label: 'Formato guía · Buceo y profundidad' },
    { templateKey: 'm3_stock_pharmacy', label: 'Formato guía · Control de stock' },
  ];
}

export function generateExercise(
  moduleId: ModuleId,
  difficulty: Difficulty,
  source: ExerciseSource,
  excludeSignatures: string[] = [],
  templateKey?: string,
  customSourceRef?: string
): Exercise {
  // Module 4 has no PDF guides: always use 'generado'
  const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
  const excludedSet = new Set(excludeSignatures);

  for (let attempt = 0; attempt < 25; attempt++) {
    const ex = buildByTemplate(moduleId, difficulty, templateKey);
    const dedupKey = getExerciseDedupKey(ex);

    const matchesPdf =
      moduleId !== 'mod4' &&
      (ORIGINAL_PDF_SIGNATURES.has(ex.signature) || ORIGINAL_PDF_KEYS.has(dedupKey));
    const matchesHistory = excludedSet.has(ex.signature);

    if ((!matchesPdf && !matchesHistory) || attempt === 24) {
      return {
        ...ex,
        source: effectiveSource,
        sourceRef:
          effectiveSource === 'guia_pdf'
            ? customSourceRef ?? 'Formato guía · Valores nuevos'
            : undefined,
      };
    }
  }

  return buildByTemplate(moduleId, difficulty, templateKey);
}

/** Generate a fixed worksheet/series of fresh exercises without repeating PDF originals or previous history */
export function generateFreshSeries(
  moduleId: ModuleId,
  difficulty: Difficulty,
  source: ExerciseSource,
  count = 5,
  excludeSignatures: string[] = []
): Exercise[] {
  const result: Exercise[] = [];
  const used = [...excludeSignatures];
  const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;

  // Module 4 series always progress smoothly across its 5 ordered topics
  if (moduleId === 'mod4') {
    const templates = getMod4SeriesTemplates(difficulty);
    for (let i = 0; i < count; i++) {
      const tk = templates[i % templates.length];
      const ex = generateExercise('mod4', difficulty, 'generado', used, tk);
      used.push(ex.signature);
      result.push(ex);
    }
    return result;
  }

  if (effectiveSource === 'guia_pdf') {
    const blueprints = getGuideBlueprints(moduleId, difficulty);
    for (let i = 0; i < count; i++) {
      const bp = blueprints[i % blueprints.length];
      const ex = generateExercise(
        moduleId,
        difficulty,
        'guia_pdf',
        used,
        bp.templateKey,
        bp.label
      );
      used.push(ex.signature);
      result.push(ex);
    }
    return result;
  }

  for (let i = 0; i < count; i++) {
    const ex = generateExercise(moduleId, difficulty, 'generado', used);
    used.push(ex.signature);
    result.push(ex);
  }
  return result;
}

export function generateExamSet(
  moduleId: ModuleId,
  difficulty: Difficulty,
  source: ExerciseSource,
  count = 5,
  excludeSignatures: string[] = []
): Exercise[] {
  return generateFreshSeries(moduleId, difficulty, source, count, excludeSignatures);
}

/**
 * Generates 5 mixed fresh exercises for "Desafío del día",
 * combining already-practiced modules and always including Module 4.
 * Uses each module's current adaptive difficulty (defaulting to 'basico').
 */
export function generateDailyChallengeSet(
  practicedModuleIds: ModuleId[],
  adaptiveLevels: Partial<Record<ModuleId, Difficulty>> = {},
  count = 5,
  excludeSignatures: string[] = []
): Exercise[] {
  const uniquePracticed = practicedModuleIds.filter((id) => id !== 'mod4');
  const pool: ModuleId[] = [...uniquePracticed, 'mod4'];

  // If the learner hasn't practiced other modules yet, give a clean progressive Mod 4 series
  if (pool.length === 1) {
    const level = adaptiveLevels.mod4 ?? 'basico';
    return generateFreshSeries('mod4', level, 'generado', count, excludeSignatures);
  }

  // Pick a balanced sequence across practiced modules + mod4 (always include mod4 at least once, preferably twice when pool is small)
  const chosenOrder: ModuleId[] = [];
  const shuffledPracticed = [...uniquePracticed].sort(() => Math.random() - 0.5);

  if (count === 5 && pool.length === 2) {
    // e.g. [mod1, mod4, mod1, mod4, mod4] -> balanced 2 + 3
    chosenOrder.push(shuffledPracticed[0], 'mod4', shuffledPracticed[0], 'mod4', 'mod4');
  } else if (count === 5 && pool.length === 3) {
    chosenOrder.push(
      shuffledPracticed[0],
      'mod4',
      shuffledPracticed[1],
      'mod4',
      shuffledPracticed[0]
    );
  } else {
    // Pool has 4 modules (mod1, mod2, mod3, mod4): one of each + one extra mod4
    chosenOrder.push(
      shuffledPracticed[0],
      'mod4',
      shuffledPracticed[1] ?? 'mod4',
      shuffledPracticed[2] ?? shuffledPracticed[0],
      'mod4'
    );
  }

  // Build exercises avoiding duplicates and respecting each module's adaptive difficulty
  const result: Exercise[] = [];
  const used = [...excludeSignatures];
  const m4Templates = getMod4SeriesTemplates(adaptiveLevels.mod4 ?? 'basico');
  let m4Idx = 0;

  for (let i = 0; i < count; i++) {
    const modId = chosenOrder[i % chosenOrder.length];
    const diff = adaptiveLevels[modId] ?? 'basico';
    const templateKey =
      modId === 'mod4' ? m4Templates[m4Idx++ % m4Templates.length] : undefined;

    const ex = generateExercise(modId, diff, 'generado', used, templateKey);
    used.push(ex.signature);
    result.push(ex);
  }

  return result;
}
