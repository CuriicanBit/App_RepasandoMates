import { ActiveExerciseSet, AppStorageState, AttemptRecord, Difficulty, ExerciseSource, ModuleId } from '../types';

const STORAGE_KEY = 'nivelacion_matematica_ts_v1';

export function makeActiveSetKey(
  moduleId: ModuleId,
  difficulty: Difficulty,
  source: ExerciseSource
): string {
  const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
  return `${moduleId}__${difficulty}__${effectiveSource}`;
}

export const DEFAULT_STORAGE_STATE: AppStorageState = {
  version: 2,
  attempts: [],
  activeSets: {},
  seriesCounter: 0,
  seenSignatures: [],
  completedSeries: [],
  adaptiveLevels: {
    mod1: 'basico',
    mod2: 'basico',
    mod3: 'basico',
    mod4: 'basico',
  },
  preferences: {
    lastModuleId: 'mod1',
    lastDifficulty: 'basico',
    lastSource: 'guia_pdf',
    lastMode: 'guiado',
  },
};

export function loadStorageState(): AppStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORAGE_STATE;
    const parsed = JSON.parse(raw) as Partial<AppStorageState>;
    if (!parsed || !Array.isArray(parsed.attempts)) {
      return DEFAULT_STORAGE_STATE;
    }
    const activeSets: Record<string, ActiveExerciseSet> =
      parsed.activeSets && typeof parsed.activeSets === 'object'
        ? parsed.activeSets
        : {};
    const seenSignatures = Array.isArray(parsed.seenSignatures)
      ? parsed.seenSignatures.filter((s): s is string => typeof s === 'string')
      : [];
    const seriesCounter =
      typeof parsed.seriesCounter === 'number' && Number.isFinite(parsed.seriesCounter)
        ? parsed.seriesCounter
        : Object.keys(activeSets).length;

    const completedSeries = Array.isArray(parsed.completedSeries)
      ? parsed.completedSeries
      : [];
    const adaptiveLevels =
      parsed.adaptiveLevels && typeof parsed.adaptiveLevels === 'object'
        ? parsed.adaptiveLevels
        : undefined;
    const dailyChallenge =
      parsed.dailyChallenge &&
      typeof parsed.dailyChallenge.dayKey === 'string' &&
      parsed.dailyChallenge.set?.exercises?.length
        ? parsed.dailyChallenge
        : undefined;

    return {
      version: 2,
      attempts: parsed.attempts,
      activeSets,
      seriesCounter,
      seenSignatures,
      completedSeries,
      dailyChallenge,
      adaptiveLevels,
      preferences: {
        lastModuleId: parsed.preferences?.lastModuleId ?? 'mod1',
        lastDifficulty: parsed.preferences?.lastDifficulty ?? 'basico',
        lastSource: parsed.preferences?.lastSource ?? 'guia_pdf',
        lastMode: parsed.preferences?.lastMode ?? 'guiado',
      },
    };
  } catch {
    return DEFAULT_STORAGE_STATE;
  }
}

export function saveStorageState(state: AppStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearStorageState(): AppStorageState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return DEFAULT_STORAGE_STATE;
}

export function exportBackupJson(state: AppStorageState): void {
  const payload = {
    app: 'Nivelación Matemática — Técnico Social',
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `respaldo-nivelacion-matematica-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): {
  ok: true;
  state: AppStorageState;
  count: number;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawText);
    const candidate = (parsed?.data ?? parsed) as Partial<AppStorageState>;
    if (!candidate || !Array.isArray(candidate.attempts)) {
      return {
        ok: false,
        error: 'El archivo no tiene el formato de respaldo válido de esta aplicación.',
      };
    }

    const validAttempts: AttemptRecord[] = candidate.attempts.filter(
      (a) =>
        a &&
        typeof a.id === 'string' &&
        typeof a.timestamp === 'string' &&
        a.exercise &&
        typeof a.exercise.prompt === 'string' &&
        a.evaluation &&
        typeof a.evaluation.isCorrect === 'boolean'
    );

    const activeSets: Record<string, ActiveExerciseSet> =
      candidate.activeSets && typeof candidate.activeSets === 'object'
        ? candidate.activeSets
        : {};
    const seenSignatures = Array.isArray(candidate.seenSignatures)
      ? candidate.seenSignatures.filter((s): s is string => typeof s === 'string')
      : [];
    const seriesCounter =
      typeof candidate.seriesCounter === 'number' && Number.isFinite(candidate.seriesCounter)
        ? candidate.seriesCounter
        : Object.keys(activeSets).length;

    const completedSeries = Array.isArray(candidate.completedSeries)
      ? candidate.completedSeries
      : [];
    const adaptiveLevels =
      candidate.adaptiveLevels && typeof candidate.adaptiveLevels === 'object'
        ? candidate.adaptiveLevels
        : undefined;
    const dailyChallenge =
      candidate.dailyChallenge &&
      typeof candidate.dailyChallenge.dayKey === 'string' &&
      candidate.dailyChallenge.set?.exercises?.length
        ? candidate.dailyChallenge
        : undefined;

    const state: AppStorageState = {
      version: 2,
      attempts: validAttempts,
      activeSets,
      seriesCounter,
      seenSignatures,
      completedSeries,
      dailyChallenge,
      adaptiveLevels,
      preferences: {
        lastModuleId: candidate.preferences?.lastModuleId ?? 'mod1',
        lastDifficulty: candidate.preferences?.lastDifficulty ?? 'basico',
        lastSource: candidate.preferences?.lastSource ?? 'guia_pdf',
        lastMode: candidate.preferences?.lastMode ?? 'guiado',
      },
    };

    return { ok: true, state, count: validAttempts.length };
  } catch {
    return {
      ok: false,
      error: 'No se pudo leer el archivo JSON. Verifica que no esté dañado.',
    };
  }
}

export interface ModuleStats {
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  lastAttemptAt?: string;
}

export function computeModuleStats(
  attempts: AttemptRecord[],
  moduleId: ModuleId
): ModuleStats {
  const filtered = attempts.filter((a) => a.exercise.moduleId === moduleId);
  const total = filtered.length;
  const correct = filtered.filter((a) => a.evaluation.isCorrect).length;
  const incorrect = total - correct;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const sorted = [...filtered].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return {
    total,
    correct,
    incorrect,
    accuracy,
    lastAttemptAt: sorted[0]?.timestamp,
  };
}

export function computeGlobalStats(attempts: AttemptRecord[]) {
  const total = attempts.length;
  const correct = attempts.filter((a) => a.evaluation.isCorrect).length;
  const incorrect = total - correct;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  // Current streak from newest backwards
  const sorted = [...attempts].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  let streak = 0;
  for (const item of sorted) {
    if (item.evaluation.isCorrect) streak += 1;
    else break;
  }

  return { total, correct, incorrect, accuracy, streak };
}
