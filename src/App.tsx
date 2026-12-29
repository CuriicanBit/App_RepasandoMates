import { useCallback, useEffect, useState } from 'react';
import {
  ActiveExerciseSet,
  AppStorageState,
  AppView,
  AttemptRecord,
  CompletedSeriesRecord,
  Difficulty,
  Exercise,
  ExerciseSource,
  ModuleId,
  PracticeMode,
} from './types';
import {
  clearStorageState,
  loadStorageState,
  makeActiveSetKey,
  saveStorageState,
} from './storage/localStore';
import {
  calcSeriesStars,
  getLocalDayKey,
  getNextDifficulty,
  getPracticedModuleIds,
} from './storage/progress';
import {
  generateDailyChallengeSet,
  generateExercise,
  generateFreshSeries,
} from './math/generators';
import { makeId } from './math/format';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { PracticeView } from './components/PracticeView';
import { TheoryView } from './components/TheoryView';
import { HistoryView } from './components/HistoryView';

const SERIES_SIZE = 5;

export default function App() {
  const [storage, setStorage] = useState<AppStorageState>(() => loadStorageState());
  const [view, setView] = useState<AppView>('inicio');

  const [practiceConfig, setPracticeConfig] = useState<{
    moduleId: ModuleId;
    difficulty: Difficulty;
    source: ExerciseSource;
    mode: PracticeMode;
  }>(() => ({
    moduleId: storage.preferences.lastModuleId,
    difficulty: storage.preferences.lastDifficulty,
    source:
      storage.preferences.lastModuleId === 'mod4'
        ? 'generado'
        : storage.preferences.lastSource,
    mode: storage.preferences.lastMode,
  }));

  const [forcedExercise, setForcedExercise] = useState<Exercise | null>(null);
  const [forcedLabel, setForcedLabel] = useState<string | null>(null);
  const [dailyChallengeMode, setDailyChallengeMode] = useState(false);
  const [historyOnlyIncorrect, setHistoryOnlyIncorrect] = useState(false);

  // Persist every change (attempts, fixed active sets, seen signatures) in localStorage
  useEffect(() => {
    saveStorageState(storage);
  }, [storage]);

  const appendSeen = (prevSeen: string[], sigs: string[]) => {
    const merged = Array.from(new Set([...prevSeen, ...sigs]));
    return merged.slice(-250);
  };

  const handleEnsureActiveSet = useCallback(
    (
      moduleId: ModuleId,
      difficulty: Difficulty,
      source: ExerciseSource
    ) => {
      const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
      const key = makeActiveSetKey(moduleId, difficulty, effectiveSource);
      setStorage((prev) => {
        if (prev.activeSets[key]?.exercises?.length) return prev;

        const nextNumber = prev.seriesCounter + 1;
        const fresh = generateFreshSeries(
          moduleId,
          difficulty,
          effectiveSource,
          SERIES_SIZE,
          prev.seenSignatures
        );
        const newSet: ActiveExerciseSet = {
          id: makeId('set'),
          seriesNumber: nextNumber,
          moduleId,
          difficulty,
          source: effectiveSource,
          createdAt: new Date().toISOString(),
          exercises: fresh,
          currentIndex: 0,
          itemStatus: {},
        };

        return {
          ...prev,
          seriesCounter: nextNumber,
          seenSignatures: appendSeen(
            prev.seenSignatures,
            fresh.map((e) => e.signature)
          ),
          activeSets: {
            ...prev.activeSets,
            [key]: newSet,
          },
        };
      });
    },
    []
  );

  const handleReplaceActiveSet = useCallback(
    (
      moduleId: ModuleId,
      difficulty: Difficulty,
      source: ExerciseSource
    ) => {
      const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
      const key = makeActiveSetKey(moduleId, difficulty, effectiveSource);
      setStorage((prev) => {
        const currentSigs = prev.activeSets[key]?.exercises.map((e) => e.signature) ?? [];
        const exclude = Array.from(new Set([...prev.seenSignatures, ...currentSigs]));
        const nextNumber = prev.seriesCounter + 1;
        const fresh = generateFreshSeries(
          moduleId,
          difficulty,
          effectiveSource,
          SERIES_SIZE,
          exclude
        );
        const newSet: ActiveExerciseSet = {
          id: makeId('set'),
          seriesNumber: nextNumber,
          moduleId,
          difficulty,
          source: effectiveSource,
          createdAt: new Date().toISOString(),
          exercises: fresh,
          currentIndex: 0,
          itemStatus: {},
        };

        return {
          ...prev,
          seriesCounter: nextNumber,
          seenSignatures: appendSeen(
            exclude,
            fresh.map((e) => e.signature)
          ),
          activeSets: {
            ...prev.activeSets,
            [key]: newSet,
          },
        };
      });
    },
    []
  );

  const handleReplaceOneExercise = useCallback(
    (
      moduleId: ModuleId,
      difficulty: Difficulty,
      source: ExerciseSource,
      index: number
    ) => {
      const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
      const key = makeActiveSetKey(moduleId, difficulty, effectiveSource);
      setStorage((prev) => {
        const set = prev.activeSets[key];
        if (!set || !set.exercises[index]) return prev;

        const target = set.exercises[index];
        const currentSigs = set.exercises.map((e) => e.signature);
        const exclude = Array.from(new Set([...prev.seenSignatures, ...currentSigs]));

        const replacement = generateExercise(
          moduleId,
          difficulty,
          effectiveSource,
          exclude,
          target.templateKey,
          target.sourceRef
        );

        const nextExercises = [...set.exercises];
        nextExercises[index] = replacement;
        const nextStatus = { ...set.itemStatus };
        delete nextStatus[target.id];

        return {
          ...prev,
          seenSignatures: appendSeen(exclude, [replacement.signature]),
          activeSets: {
            ...prev.activeSets,
            [key]: {
              ...set,
              exercises: nextExercises,
              itemStatus: nextStatus,
            },
          },
        };
      });
    },
    []
  );

  const handleSelectSetIndex = useCallback(
    (
      moduleId: ModuleId,
      difficulty: Difficulty,
      source: ExerciseSource,
      index: number
    ) => {
      const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
      const key = makeActiveSetKey(moduleId, difficulty, effectiveSource);
      setStorage((prev) => {
        const set = prev.activeSets[key];
        if (!set) return prev;
        const clamped = Math.max(0, Math.min(set.exercises.length - 1, index));
        return {
          ...prev,
          activeSets: {
            ...prev.activeSets,
            [key]: {
              ...set,
              currentIndex: clamped,
            },
          },
        };
      });
    },
    []
  );

  const handleMarkSetItemStatus = useCallback(
    (
      moduleId: ModuleId,
      difficulty: Difficulty,
      source: ExerciseSource,
      exerciseId: string,
      status: 'correcto' | 'parcial' | 'incorrecto'
    ) => {
      const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
      const key = makeActiveSetKey(moduleId, difficulty, effectiveSource);
      setStorage((prev) => {
        const set = prev.activeSets[key];
        if (!set) return prev;
        return {
          ...prev,
          activeSets: {
            ...prev.activeSets,
            [key]: {
              ...set,
              itemStatus: {
                ...set.itemStatus,
                [exerciseId]: status,
              },
            },
          },
        };
      });
    },
    []
  );

  const handleSaveAttempt = (attempt: AttemptRecord) => {
    setStorage((prev) => ({
      ...prev,
      attempts: [attempt, ...prev.attempts],
      seenSignatures: appendSeen(prev.seenSignatures, [attempt.exercise.signature]),
    }));
  };

  const handleUpdatePrefs = (prefs: AppStorageState['preferences']) => {
    setStorage((prev) => ({
      ...prev,
      preferences: prefs,
    }));
  };

  const handleStartDailyChallenge = () => {
    const todayKey = getLocalDayKey();
    setStorage((prev) => {
      if (prev.dailyChallenge?.dayKey === todayKey && prev.dailyChallenge.set?.exercises?.length) {
        return prev;
      }
      const practiced = getPracticedModuleIds(prev);
      const exercises = generateDailyChallengeSet(
        practiced,
        prev.adaptiveLevels ?? {},
        SERIES_SIZE,
        prev.seenSignatures
      );
      const dailySet: ActiveExerciseSet = {
        id: makeId('daily'),
        seriesNumber: prev.seriesCounter + 1,
        moduleId: 'mod4',
        difficulty: prev.adaptiveLevels?.mod4 ?? 'basico',
        source: 'generado',
        createdAt: new Date().toISOString(),
        exercises,
        currentIndex: 0,
        itemStatus: {},
      };
      return {
        ...prev,
        seriesCounter: prev.seriesCounter + 1,
        seenSignatures: appendSeen(
          prev.seenSignatures,
          exercises.map((e) => e.signature)
        ),
        dailyChallenge: {
          dayKey: todayKey,
          set: dailySet,
        },
      };
    });
    setForcedExercise(null);
    setForcedLabel(null);
    setDailyChallengeMode(true);
    setPracticeConfig((prev) => ({
      ...prev,
      mode: 'guiado',
    }));
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDailyIndex = useCallback((index: number) => {
    setStorage((prev) => {
      if (!prev.dailyChallenge) return prev;
      const set = prev.dailyChallenge.set;
      const clamped = Math.max(0, Math.min(set.exercises.length - 1, index));
      return {
        ...prev,
        dailyChallenge: {
          ...prev.dailyChallenge,
          set: {
            ...set,
            currentIndex: clamped,
          },
        },
      };
    });
  }, []);

  const handleMarkDailyItemStatus = useCallback(
    (exerciseId: string, status: 'correcto' | 'parcial' | 'incorrecto') => {
      setStorage((prev) => {
        if (!prev.dailyChallenge) return prev;
        return {
          ...prev,
          dailyChallenge: {
            ...prev.dailyChallenge,
            set: {
              ...prev.dailyChallenge.set,
              itemStatus: {
                ...prev.dailyChallenge.set.itemStatus,
                [exerciseId]: status,
              },
            },
          },
        };
      });
    },
    []
  );

  const handleCompleteSeries = useCallback(
    (payload: {
      moduleId: ModuleId | 'daily';
      difficulty: Difficulty;
      correctCount: number;
      total: number;
      isDailyChallenge?: boolean;
    }) => {
      const stars = calcSeriesStars(payload.correctCount, payload.total);
      const record: CompletedSeriesRecord = {
        id: makeId('ser'),
        moduleId: payload.moduleId,
        difficulty: payload.difficulty,
        correctCount: payload.correctCount,
        total: payload.total,
        stars,
        completedAt: new Date().toISOString(),
        isDailyChallenge: payload.isDailyChallenge,
        dayKey: getLocalDayKey(),
      };

      setStorage((prev) => {
        let nextAdaptive = prev.adaptiveLevels;
        // Adaptive difficulty: advance automatically after scoring 4 of 5 in a module series
        if (
          payload.moduleId !== 'daily' &&
          !payload.isDailyChallenge &&
          payload.correctCount >= 4
        ) {
          const currentLevel = prev.adaptiveLevels?.[payload.moduleId] ?? payload.difficulty;
          const nextLevel = getNextDifficulty(currentLevel);
          if (nextLevel) {
            nextAdaptive = {
              ...(prev.adaptiveLevels ?? {}),
              [payload.moduleId]: nextLevel,
            };
          }
        }

        return {
          ...prev,
          completedSeries: [record, ...(prev.completedSeries ?? [])],
          adaptiveLevels: nextAdaptive,
        };
      });
    },
    []
  );

  const handleStartModule = (
    moduleId: ModuleId,
    source: ExerciseSource = 'guia_pdf',
    difficultyOverride?: Difficulty
  ) => {
    const effectiveSource: ExerciseSource = moduleId === 'mod4' ? 'generado' : source;
    setDailyChallengeMode(false);
    setPracticeConfig((prev) => ({
      ...prev,
      moduleId,
      difficulty: difficultyOverride ?? storage.adaptiveLevels?.[moduleId] ?? prev.difficulty,
      source: effectiveSource,
      mode: 'guiado',
    }));
    setForcedExercise(null);
    setForcedLabel(null);
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickExam = () => {
    setDailyChallengeMode(false);
    setPracticeConfig((prev) => ({
      ...prev,
      mode: 'examen',
    }));
    setForcedExercise(null);
    setForcedLabel(null);
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenHistory = (onlyIncorrect = false) => {
    setDailyChallengeMode(false);
    setHistoryOnlyIncorrect(onlyIncorrect);
    setView('historial');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRepeatExact = (exercise: Exercise) => {
    setForcedExercise({ ...exercise });
    setForcedLabel('Repitiendo ejercicio exacto desde historial');
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateSimilar = (exercise: Exercise) => {
    const similar = generateExercise(
      exercise.moduleId,
      exercise.difficulty,
      'generado',
      [...storage.seenSignatures, exercise.signature],
      exercise.templateKey
    );
    setForcedExercise(similar);
    setForcedLabel('Ejercicio parecido (valores nuevos)');
    setStorage((prev) => ({
      ...prev,
      seenSignatures: appendSeen(prev.seenSignatures, [similar.signature]),
    }));
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportState = (next: AppStorageState, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setStorage(next);
      return;
    }
    setStorage((prev) => {
      const existingIds = new Set(prev.attempts.map((a) => a.id));
      const additions = next.attempts.filter((a) => !existingIds.has(a.id));
      const existingSeriesIds = new Set((prev.completedSeries ?? []).map((s) => s.id));
      const seriesAdditions = (next.completedSeries ?? []).filter(
        (s) => !existingSeriesIds.has(s.id)
      );
      return {
        ...prev,
        attempts: [...additions, ...prev.attempts],
        completedSeries: [...seriesAdditions, ...(prev.completedSeries ?? [])],
        adaptiveLevels: {
          ...(next.adaptiveLevels ?? {}),
          ...(prev.adaptiveLevels ?? {}),
        },
        seenSignatures: appendSeen(prev.seenSignatures, next.seenSignatures),
        activeSets: {
          ...next.activeSets,
          ...prev.activeSets,
        },
        seriesCounter: Math.max(prev.seriesCounter, next.seriesCounter),
      };
    });
  };

  const handleResetAll = () => {
    const clean = clearStorageState();
    setStorage(clean);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header
        currentView={view}
        onNavigate={(next) => {
          if (next === 'historial') setHistoryOnlyIncorrect(false);
          if (next === 'practica') setDailyChallengeMode(false);
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickExam={handleQuickExam}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {view === 'inicio' && (
          <HomeView
            state={storage}
            onStartDailyChallenge={handleStartDailyChallenge}
            onStartModule={handleStartModule}
            onOpenTheory={() => {
              setView('teoria');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHistory={handleOpenHistory}
          />
        )}

        {view === 'practica' && (
          <PracticeView
            initialModuleId={practiceConfig.moduleId}
            initialDifficulty={practiceConfig.difficulty}
            initialSource={practiceConfig.source}
            initialMode={practiceConfig.mode}
            activeSets={storage.activeSets}
            seenSignatures={storage.seenSignatures}
            dailyChallengeMode={dailyChallengeMode}
            dailyChallengeSet={
              storage.dailyChallenge?.dayKey === getLocalDayKey()
                ? storage.dailyChallenge.set
                : null
            }
            forcedExercise={forcedExercise}
            forcedLabel={forcedLabel}
            onExitDailyChallenge={() => {
              setDailyChallengeMode(false);
              setView('inicio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectDailyIndex={handleSelectDailyIndex}
            onMarkDailyItemStatus={handleMarkDailyItemStatus}
            onCompleteSeries={handleCompleteSeries}
            onConsumeForcedExercise={() => {
              setForcedExercise(null);
              setForcedLabel(null);
            }}
            onEnsureActiveSet={handleEnsureActiveSet}
            onReplaceActiveSet={handleReplaceActiveSet}
            onReplaceOneExercise={handleReplaceOneExercise}
            onSelectSetIndex={handleSelectSetIndex}
            onMarkSetItemStatus={handleMarkSetItemStatus}
            onSaveAttempt={handleSaveAttempt}
            onUpdatePrefs={handleUpdatePrefs}
          />
        )}

        {view === 'teoria' && (
          <TheoryView
            onGoPractice={(mod) =>
              handleStartModule(mod, mod === 'mod4' ? 'generado' : 'guia_pdf')
            }
          />
        )}

        {view === 'historial' && (
          <HistoryView
            key={historyOnlyIncorrect ? 'inc' : 'all'}
            state={storage}
            initialFilterIncorrect={historyOnlyIncorrect}
            onRepeatExact={handleRepeatExact}
            onGenerateSimilar={handleGenerateSimilar}
            onImportState={handleImportState}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <footer className="border-t border-border-hairline bg-surface hidden md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 lg:px-8 py-4 text-xs text-ink-muted">
          <span>Nivelación Matemática · Técnico en Trabajo Social</span>
          <span>Tu progreso se guarda en este dispositivo</span>
        </div>
      </footer>
    </div>
  );
}
