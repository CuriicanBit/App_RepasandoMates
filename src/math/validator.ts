import {
  EvaluationResult,
  Exercise,
  SubQuestion,
  SubQuestionAnswer,
  SubQuestionEval,
} from '../types';
import { fmtDecimalCL, fmtIntCL, fmtMoneyCL } from './format';

/** Normalize text: lowercase, strip accents, replace typographic minus with '-', collapse spaces */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/[“”"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse a Chilean/Spanish formatted number token (e.g., "-4.000", "4,8", "1.440", "2500").
 * Distinguishes thousands dots (three digits after dot) from decimal dots/commas.
 */
export function parseNumberToken(raw: string): number | null {
  let s = raw.trim().replace(/[−–—]/g, '-').replace(/\$/g, '').replace(/\s+/g, '');
  if (!s) return null;

  // Handle "+12" or "-12"
  const signMatch = s.match(/^([+-])/);
  const sign = signMatch && signMatch[1] === '-' ? -1 : 1;
  s = s.replace(/^[+-]/, '');

  if (!s) return null;

  // Both dot and comma present: dot = thousands, comma = decimal (Chilean standard)
  if (s.includes('.') && s.includes(',')) {
    const cleaned = s.replace(/\./g, '').replace(',', '.');
    const val = Number(cleaned);
    return Number.isFinite(val) ? sign * val : null;
  }

  // Only comma: decimal separator
  if (s.includes(',')) {
    const cleaned = s.replace(',', '.');
    const val = Number(cleaned);
    return Number.isFinite(val) ? sign * val : null;
  }

  // Only dots: if matches thousands pattern like 4.000 or 12.450.000
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    const cleaned = s.replace(/\./g, '');
    const val = Number(cleaned);
    return Number.isFinite(val) ? sign * val : null;
  }

  // Otherwise standard number (e.g. 4.8 or 125)
  const val = Number(s);
  return Number.isFinite(val) ? sign * val : null;
}

/** Extract all numeric values mentioned inside a free-text Spanish answer */
function extractNumbersFromText(normalized: string): { value: number; hasExplicitMinus: boolean; raw: string }[] {
  // Remove common non-numeric punctuation except $ . , + -
  const cleaned = normalized
    .replace(/(\d)\s*°\s*c?/g, '$1 ')
    .replace(/(\d)\s*grados?/g, '$1 ')
    .replace(/(\d)\s*metros?/g, '$1 ')
    .replace(/(\d)\s*m\b/g, '$1 ')
    .replace(/(\d)\s*pisos?/g, '$1 ')
    .replace(/(\d)\s*unidades?/g, '$1 ');

  const results: { value: number; hasExplicitMinus: boolean; raw: string }[] = [];
  // Match optional sign, optional $, digits with optional dot/comma grouping
  const regex = /(?:^|[\s:(])([+-]?\s*\$?\s*\d{1,3}(?:[.\s]\d{3})+(?:,\d+)?|[+-]?\s*\$?\s*\d+(?:[.,]\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    const raw = match[1].trim();
    const compact = raw.replace(/\$/g, '').replace(/\s+/g, '');
    const hasExplicitMinus = compact.startsWith('-');
    const parsed = parseNumberToken(compact);
    if (parsed !== null) {
      results.push({ value: parsed, hasExplicitMinus, raw });
    }
  }
  return results;
}

function approxEq(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-6;
}

function hasAny(text: string, terms: string[]): boolean {
  return terms.some((t) => text.includes(t));
}

const NEGATIVE_GENERAL_WORDS = [
  'negativo',
  'negativa',
  'deuda',
  'debe',
  'debiendo',
  'deficit',
  'falta',
  'faltan',
  'faltante',
  'en contra',
  'en rojo',
  'sobregiro',
];

const TEMP_BELOW_ZERO_WORDS = [
  'bajo cero',
  'bajo 0',
  'negativ',
  'menos ',
];

const TEMP_ABOVE_ZERO_WORDS = [
  'sobre cero',
  'sobre 0',
  'positiv',
  'arriba de cero',
];

const DEPTH_WORDS = [
  'bajo el nivel del mar',
  'bajo el mar',
  'bajo nivel',
  'profundidad',
  'profundo',
  'de profundidad',
  'sumergido',
  'bajo el agua',
  'bnm',
  'negativ',
  'menos ',
];

const FLOOR_SUB_WORDS = [
  'subterraneo',
  'subsuelo',
  'sotano',
  'bajo tierra',
  'piso -',
  'nivel -',
  'negativ',
  'menos ',
];

const MONEY_DEBT_WORDS = [
  'deuda',
  'debe',
  'debiendo',
  'saldo negativo',
  'negativo',
  'deficit',
  'en contra',
  'en rojo',
  'sobregiro',
  'faltan',
  'falta dinero',
];

const MONEY_POSITIVE_WORDS = [
  'disponible',
  'a favor',
  'positivo',
  'le queda',
  'le sobra',
  'sobra',
  'tiene dinero',
  'ahorro',
  'saldo positivo',
  'sin deuda',
];

const STOCK_SURPLUS_WORDS = [
  'sobra',
  'sobran',
  'excedente',
  'por sobre',
  'superavit',
  'positivo',
  'cubrio',
  'cubierto',
  'si logro',
  'si ',
  'alcanzo',
];

const STOCK_DEFICIT_WORDS = [
  'falta',
  'faltan',
  'faltante',
  'deficit',
  'no logro',
  'no cubrio',
  'no alcanzo',
  'negativo',
  'menos ',
  'debe ',
];

export function evaluateNumericExercise(
  exercise: Exercise,
  rawInput: string
): EvaluationResult {
  const expected = exercise.expectedValue ?? 0;
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isCorrect: false,
      status: 'incorrecto',
      summary: 'Escribe un resultado antes de comprobar tu respuesta.',
    };
  }

  const parsed = parseNumberToken(trimmed);
  if (parsed === null) {
    return {
      isCorrect: false,
      status: 'incorrecto',
      summary:
        'No se pudo reconocer el número. Escribe solo el valor numérico (por ejemplo: −12, 24 o 4,8).',
    };
  }

  if (approxEq(parsed, expected)) {
    return {
      isCorrect: true,
      status: 'correcto',
      summary: `Correcto. El resultado es ${exercise.allowDecimal ? fmtDecimalCL(expected) : fmtIntCL(expected)}.`,
    };
  }

  // Opposite sign mistake — super common and pedagogically valuable!
  if (expected !== 0 && approxEq(Math.abs(parsed), Math.abs(expected))) {
    return {
      isCorrect: false,
      status: 'parcial',
      summary:
        parsed < 0
          ? `El valor absoluto (${fmtDecimalCL(Math.abs(expected))}) es correcto, pero el resultado debe ser positivo. Revisa la regla de signos.`
          : `El valor absoluto (${fmtDecimalCL(Math.abs(expected))}) es correcto, pero falta el signo negativo (−). Revisa la regla de signos o el signo del mayor valor absoluto.`,
    };
  }

  return {
    isCorrect: false,
    status: 'incorrecto',
    summary: `Tu respuesta (${fmtDecimalCL(parsed)}) no coincide con el resultado correcto. Puedes pedir una pista o revisar el paso a paso.`,
  };
}

export function evaluateSubQuestion(
  sq: SubQuestion,
  answer: SubQuestionAnswer | undefined
): SubQuestionEval {
  const rawText = answer?.text?.trim() ?? '';
  const choice = answer?.choice?.trim() ?? '';
  const norm = normalizeText(rawText);
  const nums = extractNumbersFromText(norm);

  const expected = sq.expectedNumber;
  const absExpected = Math.abs(expected);

  if (!rawText && !choice) {
    return {
      id: sq.id,
      status: 'incorrecto',
      message: 'Falta escribir tu respuesta para esta pregunta.',
      userAnswer: { choice, text: rawText },
    };
  }

  // Handle qualitative money question (choice + brief written numerical explanation)
  if (sq.kind === 'qualitative_money') {
    const cat = sq.expectedCategory; // 'deuda' | 'disponible' | 'cero'
    const textSaysDebt = hasAny(norm, MONEY_DEBT_WORDS);
    const textSaysAvail = hasAny(norm, MONEY_POSITIVE_WORDS) && !norm.includes('no le queda dinero') && !norm.includes('no tiene dinero');
    const textSaysZero = hasAny(norm, ['cero', 'sin saldo', 'ni deuda', 'exactamente 0', 'en cero']);

    const choiceMatches =
      (cat === 'deuda' && choice === 'deuda') ||
      (cat === 'disponible' && choice === 'disponible') ||
      (cat === 'cero' && choice === 'cero');

    const textMatchesCat =
      (cat === 'deuda' && textSaysDebt) ||
      (cat === 'disponible' && textSaysAvail) ||
      (cat === 'cero' && textSaysZero);

    const hasExpectedAmount =
      cat === 'cero'
        ? nums.some((n) => approxEq(Math.abs(n.value), 0)) || textSaysZero
        : nums.some((n) => approxEq(Math.abs(n.value), absExpected));

    if ((choiceMatches || (!choice && textMatchesCat)) && hasExpectedAmount) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: identificaste la situación y el monto exacto.',
        userAnswer: { choice, text: rawText },
      };
    }

    if (choiceMatches && !rawText) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `Bien elegido, pero agrega una explicación breve con el monto (por ejemplo: "${sq.exampleHint}").`,
        userAnswer: { choice, text: rawText },
      };
    }

    if (choiceMatches && !hasExpectedAmount) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `La categoría es correcta, pero falta indicar el monto correcto (${fmtMoneyCL(absExpected)}) en tu explicación escrita.`,
        userAnswer: { choice, text: rawText },
      };
    }

    if (!choiceMatches && choice && hasExpectedAmount) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `El monto (${fmtMoneyCL(absExpected)}) coincide, pero revisa si corresponde a dinero disponible o deuda.`,
        userAnswer: { choice, text: rawText },
      };
    }

    if (!choice && textMatchesCat && !hasExpectedAmount) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `Bien interpretado en texto, pero falta incluir el monto exacto (${fmtMoneyCL(absExpected)}).`,
        userAnswer: { choice, text: rawText },
      };
    }

    return {
      id: sq.id,
      status: 'incorrecto',
      message: `Revisa si el saldo final queda como dinero disponible o deuda y explica el monto (ejemplo: "${sq.exampleHint}").`,
      userAnswer: { choice, text: rawText },
    };
  }

  // Handle qualitative stock question (Sí/No + sobran/faltan cantidad)
  if (sq.kind === 'qualitative_stock') {
    const cat = sq.expectedCategory; // 'si_sobran' | 'no_faltan' | 'exacto'
    const textSaysYes = /\bsi\b/.test(norm) || hasAny(norm, ['logro cubrir', 'cubrio', 'alcanzo']);
    const textSaysNo = /\bno\b/.test(norm) && !norm.includes('no falta');
    const textSaysSurplus = hasAny(norm, ['sobra', 'sobran', 'excedente', 'por sobre', 'quedan a favor']);
    const textSaysShortage = hasAny(norm, ['falta', 'faltan', 'faltante', 'deficit']);

    const choiceMatches =
      (cat === 'si_sobran' && choice === 'si_sobran') ||
      (cat === 'no_faltan' && choice === 'no_faltan') ||
      (cat === 'exacto' && choice === 'exacto');

    const textMatchesCat =
      (cat === 'si_sobran' && (textSaysYes || textSaysSurplus) && !textSaysNo) ||
      (cat === 'no_faltan' && (textSaysNo || textSaysShortage)) ||
      (cat === 'exacto' && hasAny(norm, ['exacto', 'justo', 'ni sobra ni falta', 'cero']));

    const hasAmount =
      cat === 'exacto'
        ? nums.some((n) => approxEq(n.value, 0)) || hasAny(norm, ['cero', '0'])
        : nums.some((n) => approxEq(Math.abs(n.value), absExpected));

    if ((choiceMatches || (!choice && textMatchesCat)) && hasAmount) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: respondiste si se cubrió el déficit y cuántas unidades sobran o faltan.',
        userAnswer: { choice, text: rawText },
      };
    }

    if ((choiceMatches || textMatchesCat) && !hasAmount) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `La conclusión sobre el déficit es correcta, pero indica también la cantidad de unidades (ejemplo: "${sq.exampleHint}").`,
        userAnswer: { choice, text: rawText },
      };
    }

    if (hasAmount && choice && !choiceMatches) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `La cantidad (${fmtIntCL(absExpected)} unidades) está bien, pero revisa si logró cubrir el déficit inicial.`,
        userAnswer: { choice, text: rawText },
      };
    }

    return {
      id: sq.id,
      status: 'incorrecto',
      message: `Indica si se logró cubrir el déficit inicial y cuántas unidades sobran o faltan (ejemplo: "${sq.exampleHint}").`,
      userAnswer: { choice, text: rawText },
    };
  }

  // Handle ratio questions (e.g., "2:3", "2 a 3", "2/3", "2 por cada 3")
  if (sq.kind === 'ratio' && sq.expectedRatio) {
    const [expA, expB] = sq.expectedRatio;
    const ratioMatch = norm.match(/(\d+)\s*(?::|\/|\ba\b|\bpor cada\b|\bde cada\b|\bes a\b)\s*(\d+)/);
    if (!ratioMatch) {
      return {
        id: sq.id,
        status: 'incorrecto',
        message: `Escribe la razón comparando las dos cantidades (por ejemplo: "${sq.exampleHint}").`,
        userAnswer: { choice, text: rawText },
      };
    }
    const uA = Number(ratioMatch[1]);
    const uB = Number(ratioMatch[2]);
    if (uA === expA && uB === expB) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: la razón simplificada es exacta.',
        userAnswer: { choice, text: rawText },
      };
    }
    // Check if equivalent ratio but not yet simplified
    if (uB > 0 && uA * expB === uB * expA) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `La relación ${uA}:${uB} es equivalente, ¡muy bien! Para simplificarla al máximo divide ambos números por el mismo divisor (${expA}:${expB}).`,
        userAnswer: { choice, text: rawText },
      };
    }
    // Check if reversed order
    if (uA === expB && uB === expA) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `Los números coinciden, pero revisa el orden que pide la pregunta (${expA}:${expB}, no ${uA}:${uB}).`,
        userAnswer: { choice, text: rawText },
      };
    }
    return {
      id: sq.id,
      status: 'incorrecto',
      message: `Esa razón no coincide. Revisa las dos cantidades que se comparan (ejemplo: "${sq.exampleHint}").`,
      userAnswer: { choice, text: rawText },
    };
  }

  // Handle text/choice category identification (e.g. chart bar or modal category)
  if (sq.kind === 'text_choice_category') {
    const targetList = [
      sq.expectedText ?? '',
      ...(sq.acceptedTexts ?? []),
    ]
      .filter(Boolean)
      .map((t) => normalizeText(t));

    const choiceNorm = normalizeText(choice);
    const matchesChoice = Boolean(choiceNorm && targetList.some((t) => choiceNorm === t || choiceNorm.includes(t)));
    const matchesText = Boolean(norm && targetList.some((t) => norm === t || norm.includes(t) || t.includes(norm) && norm.length >= 4));

    if (matchesChoice || matchesText) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: identificaste bien la categoría.',
        userAnswer: { choice, text: rawText },
      };
    }

    return {
      id: sq.id,
      status: 'incorrecto',
      message: `Revisa cuál categoría tiene la mayor cantidad o frecuencia (ejemplo: "${sq.exampleHint}").`,
      userAnswer: { choice, text: rawText },
    };
  }

  // Numeric + context written answers
  if (nums.length === 0) {
    return {
      id: sq.id,
      status: 'incorrecto',
      message: `Incluye el valor numérico junto con el contexto o unidad (ejemplo: "${sq.exampleHint}").`,
      userAnswer: { choice, text: rawText },
    };
  }

  // Check if the answer contains the exact expected absolute number
  const exactSigned = nums.some((n) => approxEq(n.value, expected));
  const exactAbs = nums.some((n) => approxEq(Math.abs(n.value), absExpected));

  if (sq.kind === 'temperature') {
    const mentionsBelowZero = hasAny(norm, TEMP_BELOW_ZERO_WORDS);
    const mentionsAboveZero = hasAny(norm, TEMP_ABOVE_ZERO_WORDS);
    if (expected < 0) {
      if (exactSigned || (exactAbs && mentionsBelowZero)) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: expresaste bien la temperatura bajo cero.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && !mentionsBelowZero) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El número ${fmtIntCL(absExpected)} es correcto, pero recuerda indicar el signo negativo (−) o escribir "bajo cero".`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else if (expected > 0) {
      if (exactSigned && !mentionsBelowZero) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && (mentionsBelowZero || nums.some((n) => n.hasExplicitMinus))) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El valor ${fmtIntCL(absExpected)} es correcto, pero la temperatura es positiva (sobre cero), no negativa.`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else {
      if (exactSigned && !mentionsAboveZero && !mentionsBelowZero) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: 0 °C.',
          userAnswer: { choice, text: rawText },
        };
      }
    }
  } else if (sq.kind === 'money_balance') {
    const mentionsDebt = hasAny(norm, MONEY_DEBT_WORDS);
    const mentionsAvail = hasAny(norm, MONEY_POSITIVE_WORDS) && !mentionsDebt;
    if (expected < 0) {
      if (exactSigned || (exactAbs && mentionsDebt)) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: saldo negativo o deuda bien expresado.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && !mentionsDebt) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El monto (${fmtMoneyCL(absExpected)}) es correcto, pero indica el signo negativo (−) o aclara que es deuda / saldo negativo.`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else if (expected > 0) {
      if (exactSigned && !mentionsDebt) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: saldo positivo bien expresado.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && mentionsDebt) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El monto (${fmtMoneyCL(absExpected)}) coincide, pero el saldo queda a favor (positivo), no en deuda.`,
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && mentionsAvail) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto.',
          userAnswer: { choice, text: rawText },
        };
      }
    } else {
      if (exactSigned) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: saldo en $0.',
          userAnswer: { choice, text: rawText },
        };
      }
    }
  } else if (sq.kind === 'floor') {
    const mentionsSub = hasAny(norm, FLOOR_SUB_WORDS);
    if (expected < 0) {
      if (exactSigned || (exactAbs && mentionsSub)) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: piso subterráneo identificado.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && !mentionsSub) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El número ${fmtIntCL(absExpected)} es correcto, pero debes indicar que es un piso negativo (ej. "piso −${absExpected}" o "subterráneo ${absExpected}").`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else {
      if (exactSigned && !mentionsSub) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && (mentionsSub || nums.some((n) => n.hasExplicitMinus))) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El número ${fmtIntCL(absExpected)} es correcto, pero termina en un piso sobre la planta baja (positivo).`,
          userAnswer: { choice, text: rawText },
        };
      }
    }
  } else if (sq.kind === 'depth') {
    const mentionsDepth = hasAny(norm, DEPTH_WORDS);
    if (expected < 0) {
      // For depth questions, both "-20 m" AND "20 metros bajo el nivel del mar" / "20 m de profundidad" are correct!
      if (exactSigned || (exactAbs && mentionsDepth)) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: profundidad bajo el nivel del mar bien expresada.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && !mentionsDepth) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `El número ${fmtIntCL(absExpected)} es correcto, pero indica que está bajo el nivel del mar (ej. "−${absExpected} m" o "${absExpected} m de profundidad").`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto.',
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'distance_positive') {
    if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: distancia o recorrido expresado en positivo.',
        userAnswer: { choice, text: rawText },
      };
    }
    if (exactAbs && nums.some((n) => n.hasExplicitMinus)) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `El valor ${fmtIntCL(absExpected)} es correcto, pero las distancias/recorridos se expresan siempre como número positivo.`,
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'stock_balance') {
    const mentionsSurplus = hasAny(norm, STOCK_SURPLUS_WORDS);
    const mentionsDeficit = hasAny(norm, STOCK_DEFICIT_WORDS);
    if (expected > 0) {
      if (exactSigned && !mentionsDeficit) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: saldo positivo de stock bien expresado.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && mentionsDeficit) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `La cantidad (${fmtIntCL(absExpected)}) coincide, pero el stock final queda por sobre lo requerido (sobran, no faltan).`,
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && mentionsSurplus) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto.',
          userAnswer: { choice, text: rawText },
        };
      }
    } else if (expected < 0) {
      if (exactSigned || (exactAbs && mentionsDeficit)) {
        return {
          id: sq.id,
          status: 'correcto',
          message: 'Correcto: déficit de stock bien expresado.',
          userAnswer: { choice, text: rawText },
        };
      }
      if (exactAbs && !mentionsDeficit) {
        return {
          id: sq.id,
          status: 'parcial',
          message: `La cantidad (${fmtIntCL(absExpected)}) es correcta, pero falta indicar signo negativo (−) o que faltan unidades.`,
          userAnswer: { choice, text: rawText },
        };
      }
    } else if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: saldo exacto en 0 unidades.',
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'percent') {
    if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: porcentaje exacto.',
        userAnswer: { choice, text: rawText },
      };
    }
    // Common slip: wrote decimal proportion like 0,25 instead of 25%
    if (nums.some((n) => Math.abs(n.value * 100 - expected) < 0.01) && expected >= 1) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `El valor decimal está bien planteado, pero recuerda multiplicarlo por 100 para expresarlo como porcentaje (${fmtDecimalCL(expected)}%).`,
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'currency_clp') {
    if (exactSigned || (expected >= 0 && exactAbs && !nums.some((n) => n.hasExplicitMinus))) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: monto en pesos chilenos exacto.',
        userAnswer: { choice, text: rawText },
      };
    }
    if (exactAbs && expected >= 0 && nums.some((n) => n.hasExplicitMinus)) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `El monto (${fmtMoneyCL(absExpected)}) coincide, pero se expresa sin signo negativo.`,
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'count_unit') {
    if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto.',
        userAnswer: { choice, text: rawText },
      };
    }
  } else if (sq.kind === 'stat_value') {
    if (nums.some((n) => Math.abs(n.value - expected) < 0.06)) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto: valor estadístico exacto.',
        userAnswer: { choice, text: rawText },
      };
    }
  } else {
    // number_signed fallback
    if (exactSigned) {
      return {
        id: sq.id,
        status: 'correcto',
        message: 'Correcto.',
        userAnswer: { choice, text: rawText },
      };
    }
    if (exactAbs && (expected < 0 ? !hasAny(norm, NEGATIVE_GENERAL_WORDS) : true)) {
      return {
        id: sq.id,
        status: 'parcial',
        message: `El número ${fmtIntCL(absExpected)} es correcto, pero revisa el signo.`,
        userAnswer: { choice, text: rawText },
      };
    }
  }

  return {
    id: sq.id,
    status: 'incorrecto',
    message: `El valor ingresado no coincide. Revisa las operaciones intermedias (formato sugerido: "${sq.exampleHint}").`,
    userAnswer: { choice, text: rawText },
  };
}

export function evaluateExercise(
  exercise: Exercise,
  numericInput?: string,
  subInputs?: Record<string, SubQuestionAnswer>
): EvaluationResult {
  if (!exercise.subQuestions || exercise.subQuestions.length === 0) {
    return evaluateNumericExercise(exercise, numericInput ?? '');
  }

  const subResults = exercise.subQuestions.map((sq) =>
    evaluateSubQuestion(sq, subInputs?.[sq.id])
  );
  const correctCount = subResults.filter((r) => r.status === 'correcto').length;
  const partialCount = subResults.filter((r) => r.status === 'parcial').length;
  const total = subResults.length;

  if (correctCount === total) {
    return {
      isCorrect: true,
      status: 'correcto',
      summary: `¡Excelente! Respondiste correctamente ${correctCount} de ${total} preguntas con su contexto.`,
      subResults,
    };
  }

  if (correctCount > 0 || partialCount > 0) {
    return {
      isCorrect: false,
      status: 'parcial',
      summary: `Lograste ${correctCount} de ${total} correctas${partialCount > 0 ? ` y ${partialCount} parcial(es)` : ''}. Revisa los comentarios debajo de cada pregunta.`,
      subResults,
    };
  }

  return {
    isCorrect: false,
    status: 'incorrecto',
    summary: `Ninguna de las ${total} respuestas coincidió aún. Usa "Ver pista" o revisa el paso a paso.`,
    subResults,
  };
}
