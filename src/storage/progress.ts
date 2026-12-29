import {
  AppStorageState,
  AttemptRecord,
  CompletedSeriesRecord,
  Difficulty,
  ModuleId,
} from '../types';
import { MODULES } from '../data/modules';
import { computeModuleStats } from './localStore';

/** Local calendar day key in YYYY-MM-DD (uses device local timezone, e.g. Chile) */
export function getLocalDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDayKey(dt);
}

/** Star rating for a completed 5-exercise series */
export function calcSeriesStars(correctCount: number, total: number): number {
  if (total <= 0) return 0;
  const ratio = correctCount / total;
  if (ratio >= 0.99) return 3;
  if (ratio >= 0.6) return 2;
  if (correctCount >= 1) return 1;
  return 0;
}

export function getStarMessage(stars: number): string {
  if (stars === 3) return '¡Excelente trabajo! Completaste todo con precisión.';
  if (stars === 2) return '¡Muy bien! Vas ganando seguridad paso a paso.';
  if (stars === 1) return '¡Bien hecho por terminar! Cada práctica cuenta.';
  return 'Completaste la serie: repasa las pistas y vuelve a intentarlo cuando quieras.';
}

export function getNextDifficulty(current: Difficulty): Difficulty | null {
  if (current === 'basico') return 'intermedio';
  if (current === 'intermedio') return 'desafio';
  return null;
}

export function getAdaptiveDifficulty(
  state: AppStorageState,
  moduleId: ModuleId
): Difficulty {
  const saved = state.adaptiveLevels?.[moduleId];
  if (saved === 'basico' || saved === 'intermedio' || saved === 'desafio') {
    return saved;
  }
  // Default to the easiest level for adults returning to math
  return 'basico';
}

export interface DayStreakInfo {
  practicedToday: boolean;
  streakDays: number;
  totalDaysPracticed: number;
  lastPracticedDay?: string;
}

export function computeDayStreak(
  attempts: AttemptRecord[],
  completedSeries: CompletedSeriesRecord[] = []
): DayStreakInfo {
  const daySet = new Set<string>();
  for (const a of attempts) {
    const dt = new Date(a.timestamp);
    if (!Number.isNaN(dt.getTime())) {
      daySet.add(getLocalDayKey(dt));
    }
  }
  for (const s of completedSeries) {
    if (s.dayKey) {
      daySet.add(s.dayKey);
    } else {
      const dt = new Date(s.completedAt);
      if (!Number.isNaN(dt.getTime())) {
        daySet.add(getLocalDayKey(dt));
      }
    }
  }

  const today = getLocalDayKey();
  const yesterday = shiftDayKey(today, -1);
  const practicedToday = daySet.has(today);
  const sortedDays = Array.from(daySet).sort((a, b) => b.localeCompare(a));

  let streakDays = 0;
  let cursor = practicedToday ? today : daySet.has(yesterday) ? yesterday : null;
  while (cursor && daySet.has(cursor)) {
    streakDays += 1;
    cursor = shiftDayKey(cursor, -1);
  }

  return {
    practicedToday,
    streakDays,
    totalDaysPracticed: daySet.size,
    lastPracticedDay: sortedDays[0],
  };
}

export type StationStatus = 'dominado' | 'en_curso' | 'por_empezar';

export interface ModuleProgressInfo {
  moduleId: ModuleId;
  completedSeriesCount: number;
  bestStars: number;
  bestCorrect: number;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  adaptiveDifficulty: Difficulty;
  status: StationStatus;
  practiced: boolean;
}

export function computeAllModuleProgress(
  state: AppStorageState
): Record<ModuleId, ModuleProgressInfo> {
  const completedList = state.completedSeries ?? [];
  const activeSetValues = Object.values(state.activeSets ?? {});
  const result = {} as Record<ModuleId, ModuleProgressInfo>;

  for (const mod of MODULES) {
    const modStats = computeModuleStats(state.attempts, mod.id);
    const modCompletedRecords = completedList.filter((c) => c.moduleId === mod.id);

    // Also count legacy completed activeSets (so previous sessions are recognized immediately)
    let legacyCompleted = 0;
    let bestStars = 0;
    let bestCorrect = 0;

    for (const c of modCompletedRecords) {
      if (c.stars > bestStars) bestStars = c.stars;
      if (c.correctCount > bestCorrect) bestCorrect = c.correctCount;
    }

    for (const set of activeSetValues) {
      if (set.moduleId !== mod.id || !set.exercises?.length) continue;
      const answered = set.exercises.filter((e) => Boolean(set.itemStatus[e.id])).length;
      if (answered >= set.exercises.length) {
        const correct = set.exercises.filter(
          (e) => set.itemStatus[e.id] === 'correcto'
        ).length;
        const stars = calcSeriesStars(correct, set.exercises.length);
        if (stars > bestStars) bestStars = stars;
        if (correct > bestCorrect) bestCorrect = correct;
        // Avoid double counting if already recorded
        if (modCompletedRecords.length === 0) {
          legacyCompleted += 1;
        }
      }
    }

    const completedSeriesCount = Math.max(modCompletedRecords.length, legacyCompleted);
    const practiced = modStats.total > 0 || completedSeriesCount > 0;
    const isMastered =
      bestCorrect >= 4 || (modStats.total >= 5 && modStats.accuracy >= 80);

    const status: StationStatus = isMastered
      ? 'dominado'
      : practiced
      ? 'en_curso'
      : 'por_empezar';

    result[mod.id] = {
      moduleId: mod.id,
      completedSeriesCount,
      bestStars,
      bestCorrect,
      totalAttempts: modStats.total,
      correctAttempts: modStats.correct,
      accuracy: modStats.accuracy,
      adaptiveDifficulty: getAdaptiveDifficulty(state, mod.id),
      status,
      practiced,
    };
  }

  return result;
}

export function getPracticedModuleIds(state: AppStorageState): ModuleId[] {
  const progress = computeAllModuleProgress(state);
  return (['mod1', 'mod2', 'mod3', 'mod4'] as ModuleId[]).filter(
    (id) => progress[id].practiced
  );
}

export interface BadgeInfo {
  id: string;
  title: string;
  subtitle: string;
  requirement: string;
  earned: boolean;
  icon: 'signos' | 'jerarquia' | 'problemas' | 'datos' | 'serie' | 'constancia';
}

export function computeBadges(state: AppStorageState): BadgeInfo[] {
  const progress = computeAllModuleProgress(state);
  const streak = computeDayStreak(state.attempts, state.completedSeries);
  const totalSeriesCompleted =
    (state.completedSeries?.length ?? 0) > 0
      ? state.completedSeries!.length
      : Object.values(progress).reduce((acc, p) => acc + p.completedSeriesCount, 0);

  return [
    {
      id: 'badge_mod1',
      title: 'Dominio de Signos',
      subtitle: 'Tema 1',
      requirement: 'Logra 4 de 5 en una serie (o 80% de aciertos)',
      earned: progress.mod1.status === 'dominado',
      icon: 'signos',
    },
    {
      id: 'badge_mod2',
      title: 'Orden PAPOMUDAS',
      subtitle: 'Tema 2',
      requirement: 'Logra 4 de 5 en una serie (o 80% de aciertos)',
      earned: progress.mod2.status === 'dominado',
      icon: 'jerarquia',
    },
    {
      id: 'badge_mod3',
      title: 'Problemas Reales',
      subtitle: 'Tema 3',
      requirement: 'Logra 4 de 5 en una serie (o 80% de aciertos)',
      earned: progress.mod3.status === 'dominado',
      icon: 'problemas',
    },
    {
      id: 'badge_mod4',
      title: 'Datos y Presupuestos',
      subtitle: 'Tema 4',
      requirement: 'Logra 4 de 5 en una serie (o 80% de aciertos)',
      earned: progress.mod4.status === 'dominado',
      icon: 'datos',
    },
    {
      id: 'badge_first_series',
      title: 'Primera Serie Lista',
      subtitle: 'Primer paso',
      requirement: 'Completa una serie de 5 ejercicios',
      earned: totalSeriesCompleted >= 1,
      icon: 'serie',
    },
    {
      id: 'badge_three_days',
      title: 'Constancia Tranquila',
      subtitle: '3 días practicados',
      requirement: 'Practica en 3 días distintos (seguidos o no)',
      earned: streak.totalDaysPracticed >= 3,
      icon: 'constancia',
    },
  ];
}

export function computeTotalStars(state: AppStorageState): number {
  const fromCompleted = (state.completedSeries ?? []).reduce(
    (sum, s) => sum + (s.stars || 0),
    0
  );
  if (fromCompleted > 0) return fromCompleted;
  const progress = computeAllModuleProgress(state);
  return Object.values(progress).reduce((sum, p) => sum + p.bestStars, 0);
}
