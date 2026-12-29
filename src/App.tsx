import { useCallback, useEffect, useState } from 'react';
import {
  ActiveExerciseSet,
  AppStorageState,
  AppView,
  AttemptRecord,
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
import { generateExercise, generateFreshSeries } from './math/generators';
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
    moduleId: Exclude<ModuleId, 'mod4'>;
    difficulty: Difficulty;
    source: ExerciseSource;
    mode: PracticeMode;
  }>(() => ({
    moduleId: storage.preferences.lastModuleId,
    difficulty: storage.preferences.lastDifficulty,
    source: storage.preferences.lastSource,
    mode: storage.preferences.lastMode,
  }));

  const [forcedExercise, setForcedExercise] = useState<Exercise | null>(null);
  const [forcedLabel, setForcedLabel] = useState<string | null>(null);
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
      moduleId: Exclude<ModuleId, 'mod4'>,
      difficulty: Difficulty,
      source: ExerciseSource
    ) => {
      const key = makeActiveSetKey(moduleId, difficulty, source);
      setStorage((prev) => {
        if (prev.activeSets[key]?.exercises?.length) return prev;

        const nextNumber = prev.seriesCounter + 1;
        const fresh = generateFreshSeries(
          moduleId,
          difficulty,
          source,
          SERIES_SIZE,
          prev.seenSignatures
        );
        const newSet: ActiveExerciseSet = {
          id: makeId('set'),
          seriesNumber: nextNumber,
          moduleId,
          difficulty,
          source,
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
      moduleId: Exclude<ModuleId, 'mod4'>,
      difficulty: Difficulty,
      source: ExerciseSource
    ) => {
      const key = makeActiveSetKey(moduleId, difficulty, source);
      setStorage((prev) => {
        const currentSigs = prev.activeSets[key]?.exercises.map((e) => e.signature) ?? [];
        const exclude = Array.from(new Set([...prev.seenSignatures, ...currentSigs]));
        const nextNumber = prev.seriesCounter + 1;
        const fresh = generateFreshSeries(
          moduleId,
          difficulty,
          source,
          SERIES_SIZE,
          exclude
        );
        const newSet: ActiveExerciseSet = {
          id: makeId('set'),
          seriesNumber: nextNumber,
          moduleId,
          difficulty,
          source,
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
      moduleId: Exclude<ModuleId, 'mod4'>,
      difficulty: Difficulty,
      source: ExerciseSource,
      index: number
    ) => {
      const key = makeActiveSetKey(moduleId, difficulty, source);
      setStorage((prev) => {
        const set = prev.activeSets[key];
        if (!set || !set.exercises[index]) return prev;

        const target = set.exercises[index];
        const currentSigs = set.exercises.map((e) => e.signature);
        const exclude = Array.from(new Set([...prev.seenSignatures, ...currentSigs]));

        const replacement = generateExercise(
          moduleId,
          difficulty,
          source,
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
      moduleId: Exclude<ModuleId, 'mod4'>,
      difficulty: Difficulty,
      source: ExerciseSource,
      index: number
    ) => {
      const key = makeActiveSetKey(moduleId, difficulty, source);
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
      moduleId: Exclude<ModuleId, 'mod4'>,
      difficulty: Difficulty,
      source: ExerciseSource,
      exerciseId: string,
      status: 'correcto' | 'parcial' | 'incorrecto'
    ) => {
      const key = makeActiveSetKey(moduleId, difficulty, source);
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

  const handleStartModule = (
    moduleId: Exclude<ModuleId, 'mod4'>,
    source: ExerciseSource = 'guia_pdf'
  ) => {
    setPracticeConfig((prev) => ({
      ...prev,
      moduleId,
      source,
      mode: 'guiado',
    }));
    setForcedExercise(null);
    setForcedLabel(null);
    setView('practica');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickExam = () => {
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
      return {
        ...prev,
        attempts: [...additions, ...prev.attempts],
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
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickExam={handleQuickExam}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {view === 'inicio' && (
          <HomeView
            attempts={storage.attempts}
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
            forcedExercise={forcedExercise}
            forcedLabel={forcedLabel}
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
          <TheoryView onGoPractice={(mod) => handleStartModule(mod, 'guia_pdf')} />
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
          <span>Nivelación Matemática — Técnico Social · Funcionamiento 100% local</span>
          <span>Datos y series guardados únicamente en este navegador</span>
        </div>
      </footer>
    </div>
  );
}
