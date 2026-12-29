import { AttemptRecord, Difficulty, Exercise, SubQuestionAnswer } from '../types';
import { MODULE_MAP } from '../data/modules';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function fmtIntCL(n: number): string {
  const abs = Math.abs(Math.round(n));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? `−${formatted}` : formatted;
}

export function fmtMoneyCL(n: number): string {
  const abs = Math.abs(Math.round(n));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? `−$${formatted}` : `$${formatted}`;
}

export function fmtDecimalCL(n: number): string {
  if (Number.isInteger(n)) return fmtIntCL(n);
  const str = Number(n.toFixed(4)).toString().replace('.', ',');
  return n < 0 ? str.replace('-', '−') : str;
}

export function fmtSignedWrap(n: number): string {
  return n < 0 ? `(−${Math.abs(n)})` : `${n}`;
}

export function fmtSignedNum(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : `${n}`;
}

export function difficultyLabel(d: Difficulty): string {
  if (d === 'basico') return 'Básico';
  if (d === 'intermedio') return 'Intermedio';
  return 'Desafío';
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${m} min` : `${m} min ${rem} s`;
}

export function formatDateCL(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatExerciseForHelp(
  exercise: Exercise,
  numericInput?: string,
  subInputs?: Record<string, SubQuestionAnswer>,
  evaluationSummary?: string,
  isCorrect?: boolean
): string {
  const moduleName = MODULE_MAP[exercise.moduleId]?.title ?? exercise.moduleId;
  const lines: string[] = [
    'Hola, estoy estudiando Nivelación Matemática (Técnico Social) y me gustaría entender este ejercicio paso a paso.',
    '',
    `Módulo: ${moduleName}`,
    `Dificultad: ${difficultyLabel(exercise.difficulty)}${exercise.sourceRef ? ` (${exercise.sourceRef})` : ''}`,
    `Tipo: ${exercise.category}`,
    '',
    'Enunciado:',
    exercise.expression ? `${exercise.prompt}\n${exercise.expression}` : exercise.prompt,
    '',
  ];

  if (exercise.subQuestions && exercise.subQuestions.length > 0) {
    lines.push('Mi intento por pregunta:');
    exercise.subQuestions.forEach((sq, idx) => {
      const ans = subInputs?.[sq.id];
      const parts: string[] = [];
      if (ans?.choice) parts.push(`Selección: ${ans.choice}`);
      if (ans?.text?.trim()) parts.push(`Respuesta escrita: "${ans.text.trim()}"`);
      lines.push(`${idx + 1}. ${sq.prompt}`);
      lines.push(`   -> ${parts.length > 0 ? parts.join(' | ') : '(sin responder)'}`);
    });
  } else {
    lines.push(`Mi intento: ${numericInput?.trim() ? numericInput.trim() : '(sin responder)'}`);
  }

  lines.push('');
  if (typeof isCorrect === 'boolean') {
    lines.push(`Resultado de la corrección automática: ${isCorrect ? 'Correcto' : 'Con error o incompleto'}`);
    if (evaluationSummary) {
      lines.push(`Detalle: ${evaluationSummary}`);
    }
    if (!isCorrect) {
      lines.push(`(Prefiero que me expliques primero dónde pude equivocarme y me guíes paso a paso, antes de solo darme el resultado final.)`);
    }
  } else {
    lines.push('Aún no compruebo mi respuesta. ¿Me puedes guiar paso a paso sin darme solo el resultado final?');
  }

  return lines.join('\n');
}

export function formatAttemptForHelp(attempt: AttemptRecord): string {
  return formatExerciseForHelp(
    attempt.exercise,
    attempt.numericInput,
    attempt.subInputs,
    attempt.evaluation.summary,
    attempt.evaluation.isCorrect
  );
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    textarea.setAttribute('readonly', '');
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
