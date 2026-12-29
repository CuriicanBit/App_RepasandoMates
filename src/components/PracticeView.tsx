import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Lightbulb,
  ListOrdered,
  RefreshCw,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import {
  ActiveExerciseSet,
  AttemptRecord,
  Difficulty,
  EvaluationResult,
  ExamSession,
  Exercise,
  ExerciseSource,
  ModuleId,
  PracticeMode,
  SubQuestionAnswer,
} from '../types';
import { MODULE_MAP, MODULES } from '../data/modules';
import { generateExamSet } from '../math/generators';
import { evaluateExercise } from '../math/validator';
import {
  copyToClipboard,
  difficultyLabel,
  formatAttemptForHelp,
  formatDateCL,
  formatDuration,
  formatExerciseForHelp,
  makeId,
} from '../math/format';
import { makeActiveSetKey } from '../storage/localStore';
import {
  calcSeriesStars,
  getNextDifficulty,
  getStarMessage,
} from '../storage/progress';
import { SubQuestionInputs } from './SubQuestionInputs';
import { MathVisual } from './MathVisual';
import { TheoryAccordion } from './TheoryAccordion';

interface PracticeViewProps {
  initialModuleId: ModuleId;
  initialDifficulty: Difficulty;
  initialSource: ExerciseSource;
  initialMode: PracticeMode;
  activeSets: Record<string, ActiveExerciseSet>;
  seenSignatures: string[];
  dailyChallengeMode?: boolean;
  dailyChallengeSet?: ActiveExerciseSet | null;
  forcedExercise?: Exercise | null;
  forcedLabel?: string | null;
  onExitDailyChallenge?: () => void;
  onSelectDailyIndex?: (index: number) => void;
  onMarkDailyItemStatus?: (
    exerciseId: string,
    status: 'correcto' | 'parcial' | 'incorrecto'
  ) => void;
  onCompleteSeries?: (payload: {
    moduleId: ModuleId | 'daily';
    difficulty: Difficulty;
    correctCount: number;
    total: number;
    isDailyChallenge?: boolean;
  }) => void;
  onConsumeForcedExercise: () => void;
  onEnsureActiveSet: (
    moduleId: ModuleId,
    difficulty: Difficulty,
    source: ExerciseSource
  ) => void;
  onReplaceActiveSet: (
    moduleId: ModuleId,
    difficulty: Difficulty,
    source: ExerciseSource
  ) => void;
  onReplaceOneExercise: (
    moduleId: ModuleId,
    difficulty: Difficulty,
    source: ExerciseSource,
    index: number
  ) => void;
  onSelectSetIndex: (
    moduleId: ModuleId,
    difficulty: Difficulty,
    source: ExerciseSource,
    index: number
  ) => void;
  onMarkSetItemStatus: (
    moduleId: ModuleId,
    difficulty: Difficulty,
    source: ExerciseSource,
    exerciseId: string,
    status: 'correcto' | 'parcial' | 'incorrecto'
  ) => void;
  onSaveAttempt: (attempt: AttemptRecord) => void;
  onUpdatePrefs: (prefs: {
    lastModuleId: ModuleId;
    lastDifficulty: Difficulty;
    lastSource: ExerciseSource;
    lastMode: PracticeMode;
  }) => void;
}

const ACTIVE_MODULES = MODULES.filter((m) => m.available) as {
  id: ModuleId;
  order: string;
  shortTitle: string;
  title: string;
}[];

function calcChileanGrade(correct: number, total: number): string {
  if (total <= 0) return '1,0';
  const ratio = correct / total;
  let grade: number;
  if (ratio < 0.6) {
    grade = 1.0 + (ratio / 0.6) * 3.0;
  } else {
    grade = 4.0 + ((ratio - 0.6) / 0.4) * 3.0;
  }
  return Math.min(7.0, Math.max(1.0, grade)).toFixed(1).replace('.', ',');
}

const PRAISE_PHRASES = [
  '¡Muy bien!',
  '¡Excelente trabajo!',
  '¡Lo lograste!',
  '¡Qué buen paso!',
  '¡Respuesta exacta!',
];

export function PracticeView({
  initialModuleId,
  initialDifficulty,
  initialSource,
  initialMode,
  activeSets,
  seenSignatures,
  dailyChallengeMode = false,
  dailyChallengeSet = null,
  forcedExercise,
  forcedLabel,
  onExitDailyChallenge,
  onSelectDailyIndex,
  onMarkDailyItemStatus,
  onCompleteSeries,
  onConsumeForcedExercise,
  onEnsureActiveSet,
  onReplaceActiveSet,
  onReplaceOneExercise,
  onSelectSetIndex,
  onMarkSetItemStatus,
  onSaveAttempt,
  onUpdatePrefs,
}: PracticeViewProps) {
  const [moduleId, setModuleId] = useState<ModuleId>(initialModuleId);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [source, setSource] = useState<ExerciseSource>(
    initialModuleId === 'mod4' ? 'generado' : initialSource
  );
  const [mode, setMode] = useState<PracticeMode>(initialMode);

  // Temporary review exercise from History (does NOT overwrite the saved fixed series)
  const [reviewExercise, setReviewExercise] = useState<Exercise | null>(null);
  const [reviewLabel, setReviewLabel] = useState<string | null>(null);

  // Confirm dialog inline before replacing a whole series that has progress
  const [confirmSeriesReplace, setConfirmSeriesReplace] = useState(false);

  // Track which series IDs already fired completion celebration/record
  const reportedCompletedIdsRef = useRef<Set<string>>(new Set());

  // Sync if user navigated from Home/Header
  useEffect(() => {
    setModuleId(initialModuleId);
    setDifficulty(initialDifficulty);
    setSource(initialModuleId === 'mod4' ? 'generado' : initialSource);
    setMode(initialMode);
  }, [initialModuleId, initialDifficulty, initialSource, initialMode]);

  // Ensure a fixed series exists for the current (module, difficulty, source)
  useEffect(() => {
    if (mode === 'guiado' && !reviewExercise && !dailyChallengeMode) {
      onEnsureActiveSet(moduleId, difficulty, moduleId === 'mod4' ? 'generado' : source);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId, difficulty, source, mode, reviewExercise, dailyChallengeMode]);

  // Handle incoming review exercise from Historial
  useEffect(() => {
    if (!forcedExercise) return;
    setMode('guiado');
    setModuleId(forcedExercise.moduleId);
    setDifficulty(forcedExercise.difficulty);
    setSource(forcedExercise.moduleId === 'mod4' ? 'generado' : forcedExercise.source);
    setExam(null);
    setReviewExercise(forcedExercise);
    setReviewLabel(forcedLabel ?? 'Repaso desde historial');
    resetAnswerUI(forcedExercise);
    onConsumeForcedExercise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forcedExercise]);

  const setKey = makeActiveSetKey(moduleId, difficulty, source);
  const activeSet = dailyChallengeMode ? dailyChallengeSet : activeSets[setKey];
  const currentSetExercise =
    activeSet?.exercises[activeSet.currentIndex] ?? activeSet?.exercises[0];

  const exercise: Exercise | undefined = reviewExercise ?? currentSetExercise;

  // Answer / feedback state for the currently displayed exercise
  const [numericInput, setNumericInput] = useState('');
  const [subInputs, setSubInputs] = useState<Record<string, SubQuestionAnswer>>({});
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [wrongTriesOnCurrent, setWrongTriesOnCurrent] = useState(0);
  const [praiseText, setPraiseText] = useState('¡Muy bien!');
  const [showSteps, setShowSteps] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showInlineTheory, setShowInlineTheory] = useState(false);
  const [attemptSavedForCurrent, setAttemptSavedForCurrent] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const numericInputRef = useRef<HTMLInputElement | null>(null);
  const lastLoadedExIdRef = useRef<string | null>(null);

  // Short exam mode state
  const [exam, setExam] = useState<ExamSession | null>(null);
  const [examElapsed, setExamElapsed] = useState(0);
  const examItemStartRef = useRef<number>(Date.now());

  function resetAnswerUI(ex?: Exercise) {
    setNumericInput('');
    setSubInputs({});
    setEvaluation(null);
    setHintsShown(0);
    setWrongTriesOnCurrent(0);
    setShowSteps(false);
    setAttemptSavedForCurrent(false);
    setConfirmSeriesReplace(false);
    startedAtRef.current = Date.now();
    window.setTimeout(() => {
      if (ex && !ex.subQuestions) numericInputRef.current?.focus();
    }, 50);
  }

  // Whenever the displayed exercise ID changes (user switches index or replaces series), reset inputs cleanly
  useEffect(() => {
    if (!exercise) return;
    if (lastLoadedExIdRef.current !== exercise.id) {
      lastLoadedExIdRef.current = exercise.id;
      resetAnswerUI(exercise);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise?.id]);

  // Initialize exam when switching into exam mode
  useEffect(() => {
    if (mode === 'examen' && !exam) {
      startNewExam(moduleId, difficulty, source);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Live timer only in exam mode
  useEffect(() => {
    if (mode !== 'examen' || !exam || exam.completedAt) return;
    const t = window.setInterval(() => {
      setExamElapsed(Math.floor((Date.now() - new Date(exam.startedAt).getTime()) / 1000));
    }, 1000);
    return () => window.clearInterval(t);
  }, [mode, exam]);

  function applyConfig(
    nextMod: ModuleId,
    nextDiff: Difficulty,
    nextSrc: ExerciseSource,
    nextMode: PracticeMode
  ) {
    const effectiveSrc: ExerciseSource = nextMod === 'mod4' ? 'generado' : nextSrc;
    setModuleId(nextMod);
    setDifficulty(nextDiff);
    setSource(effectiveSrc);
    setMode(nextMode);
    setReviewExercise(null);
    setReviewLabel(null);
    setConfirmSeriesReplace(false);
    onUpdatePrefs({
      lastModuleId: nextMod,
      lastDifficulty: nextDiff,
      lastSource: effectiveSrc,
      lastMode: nextMode,
    });

    if (nextMode === 'examen') {
      startNewExam(nextMod, nextDiff, effectiveSrc);
    } else {
      setExam(null);
      onEnsureActiveSet(nextMod, nextDiff, effectiveSrc);
    }
  }

  function handleCheckGuided() {
    if (!exercise) return;
    const ev = evaluateExercise(exercise, numericInput, subInputs);
    setEvaluation(ev);

    let hintsCountUsed = hintsShown;
    if (ev.isCorrect) {
      setPraiseText(PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)]);
    } else {
      // Hint-first flow: reveal a hint automatically and let learner retry before showing solution
      const nextWrong = wrongTriesOnCurrent + 1;
      setWrongTriesOnCurrent(nextWrong);
      if (exercise.hints.length > 0 && hintsShown < exercise.hints.length) {
        const nextHints = hintsShown === 0 ? 1 : hintsShown + 1;
        setHintsShown(nextHints);
        hintsCountUsed = nextHints;
      }
      if (nextWrong === 1) {
        setShowSteps(false);
      }
    }

    const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    if (!attemptSavedForCurrent) {
      const record: AttemptRecord = {
        id: makeId('att'),
        timestamp: new Date().toISOString(),
        exercise,
        mode: 'guiado',
        numericInput: exercise.subQuestions ? undefined : numericInput,
        subInputs: exercise.subQuestions ? { ...subInputs } : undefined,
        evaluation: ev,
        elapsedSeconds: elapsed,
        hintsUsed: hintsCountUsed,
        viewedSteps: showSteps,
      };
      onSaveAttempt(record);
      setAttemptSavedForCurrent(true);
    }

    // Update fixed-set (or daily challenge) completion status & trigger series completion record
    if (!reviewExercise && activeSet) {
      const projectedStatus = {
        ...activeSet.itemStatus,
        [exercise.id]: ev.status,
      };

      if (dailyChallengeMode) {
        onMarkDailyItemStatus?.(exercise.id, ev.status);
      } else {
        onMarkSetItemStatus(moduleId, difficulty, source, exercise.id, ev.status);
      }

      const answeredCount = activeSet.exercises.filter((item) =>
        Boolean(projectedStatus[item.id])
      ).length;
      if (
        answeredCount >= activeSet.exercises.length &&
        !reportedCompletedIdsRef.current.has(activeSet.id)
      ) {
        reportedCompletedIdsRef.current.add(activeSet.id);
        const correctTotal = activeSet.exercises.filter(
          (item) => projectedStatus[item.id] === 'correcto'
        ).length;
        onCompleteSeries?.({
          moduleId: dailyChallengeMode ? 'daily' : moduleId,
          difficulty,
          correctCount: correctTotal,
          total: activeSet.exercises.length,
          isDailyChallenge: dailyChallengeMode,
        });
      }
    }
  }

  function handleRetryCurrent() {
    setEvaluation(null);
    setAttemptSavedForCurrent(false);
    startedAtRef.current = Date.now();
    window.setTimeout(() => {
      if (exercise && !exercise.subQuestions) numericInputRef.current?.focus();
    }, 50);
  }

  function handleSelectIndex(idx: number) {
    if (!activeSet) return;
    setReviewExercise(null);
    setReviewLabel(null);
    if (dailyChallengeMode) {
      onSelectDailyIndex?.(idx);
    } else {
      onSelectSetIndex(moduleId, difficulty, source, idx);
    }
  }

  function handleRequestReplaceSeries() {
    if (!activeSet) {
      onReplaceActiveSet(moduleId, difficulty, source);
      return;
    }
    const answeredInSet = Object.keys(activeSet.itemStatus).length;
    if (answeredInSet > 0 && answeredInSet < activeSet.exercises.length && !confirmSeriesReplace) {
      setConfirmSeriesReplace(true);
      return;
    }
    setConfirmSeriesReplace(false);
    setReviewExercise(null);
    setReviewLabel(null);
    onReplaceActiveSet(moduleId, difficulty, source);
  }

  function handleReplaceCurrentOne() {
    if (!activeSet) return;
    setReviewExercise(null);
    setReviewLabel(null);
    onReplaceOneExercise(moduleId, difficulty, source, activeSet.currentIndex);
  }

  function handleToggleSteps() {
    setShowSteps((prev) => !prev);
  }

  function handleRevealHint() {
    if (!exercise) return;
    if (hintsShown < exercise.hints.length) {
      setHintsShown((n) => n + 1);
    }
  }

  async function handleCopyHelp(text: string, idKey: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(idKey);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === idKey ? null : curr));
      }, 2400);
    }
  }

  function handleInsertMinus() {
    setNumericInput((prev) => {
      if (prev.startsWith('-') || prev.startsWith('−')) {
        return prev.slice(1);
      }
      return `−${prev}`;
    });
    numericInputRef.current?.focus();
  }

  // ---------- Exam functions ----------

  function startNewExam(
    m: ModuleId,
    d: Difficulty,
    s: ExerciseSource,
    customExercises?: Exercise[]
  ) {
    const effectiveSource: ExerciseSource = m === 'mod4' ? 'generado' : s;
    const list = customExercises ?? generateExamSet(m, d, effectiveSource, 5, seenSignatures);
    setExam({
      active: true,
      moduleId: m,
      difficulty: d,
      source: effectiveSource,
      exercises: list,
      currentIndex: 0,
      answers: {},
      startedAt: new Date().toISOString(),
    });
    setExamElapsed(0);
    examItemStartRef.current = Date.now();
  }

  function recordCurrentExamTime(curr: ExamSession): ExamSession {
    const exId = curr.exercises[curr.currentIndex].id;
    const delta = Math.max(0, Math.round((Date.now() - examItemStartRef.current) / 1000));
    const existing = curr.answers[exId] ?? { elapsedSeconds: 0 };
    return {
      ...curr,
      answers: {
        ...curr.answers,
        [exId]: {
          ...existing,
          elapsedSeconds: existing.elapsedSeconds + delta,
        },
      },
    };
  }

  function goExamIndex(nextIdx: number) {
    if (!exam) return;
    const updated = recordCurrentExamTime(exam);
    setExam({ ...updated, currentIndex: nextIdx });
    examItemStartRef.current = Date.now();
  }

  function updateExamNumeric(exId: string, value: string) {
    if (!exam) return;
    const existing = exam.answers[exId] ?? { elapsedSeconds: 0 };
    setExam({
      ...exam,
      answers: {
        ...exam.answers,
        [exId]: { ...existing, numericInput: value },
      },
    });
  }

  function updateExamSub(exId: string, sqId: string, ans: SubQuestionAnswer) {
    if (!exam) return;
    const existing = exam.answers[exId] ?? { elapsedSeconds: 0, subInputs: {} };
    setExam({
      ...exam,
      answers: {
        ...exam.answers,
        [exId]: {
          ...existing,
          subInputs: {
            ...(existing.subInputs ?? {}),
            [sqId]: ans,
          },
        },
      },
    });
  }

  function finishExam() {
    if (!exam) return;
    const updated = recordCurrentExamTime(exam);
    const nowIso = new Date().toISOString();
    const results: AttemptRecord[] = updated.exercises.map((ex) => {
      const ans = updated.answers[ex.id];
      const ev = evaluateExercise(ex, ans?.numericInput, ans?.subInputs);
      const record: AttemptRecord = {
        id: makeId('exm'),
        timestamp: nowIso,
        exercise: ex,
        mode: 'examen',
        numericInput: ex.subQuestions ? undefined : ans?.numericInput ?? '',
        subInputs: ex.subQuestions ? ans?.subInputs ?? {} : undefined,
        evaluation: ev,
        elapsedSeconds: Math.max(1, ans?.elapsedSeconds ?? 1),
        hintsUsed: 0,
        viewedSteps: false,
      };
      onSaveAttempt(record);
      return record;
    });

    setExam({
      ...updated,
      completedAt: nowIso,
      results,
    });
  }

  const currentModule = MODULE_MAP[moduleId];
  const completedInSet = activeSet
    ? activeSet.exercises.filter((e) => activeSet.itemStatus[e.id] === 'correcto').length
    : 0;
  const answeredInSet = activeSet
    ? activeSet.exercises.filter((e) => Boolean(activeSet.itemStatus[e.id])).length
    : 0;

  const isSeriesComplete = Boolean(
    !reviewExercise && activeSet && answeredInSet >= activeSet.exercises.length
  );
  const seriesStars = activeSet
    ? calcSeriesStars(completedInSet, activeSet.exercises.length)
    : 0;
  const nextAdaptiveLevel = !dailyChallengeMode && completedInSet >= 4
    ? getNextDifficulty(difficulty)
    : null;
  const activeExerciseModule = exercise ? MODULE_MAP[exercise.moduleId] : currentModule;
  const hideExpectedOnFirstError = Boolean(
    evaluation && !evaluation.isCorrect && !showSteps && wrongTriesOnCurrent === 1
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Control bar OR Daily Challenge Header */}
      {dailyChallengeMode && mode === 'guiado' ? (
        <section className="rounded-2xl bg-accent text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-white/85">
              Desafío del día · Sin cronómetro
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              5 ejercicios mezclados para hoy
            </h1>
            <p className="text-sm text-white/90">
              Combina los temas que ya practicaste y el Módulo 4. Ve a tu ritmo.
            </p>
          </div>
          {onExitDailyChallenge && (
            <button
              type="button"
              onClick={onExitDailyChallenge}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 text-sm font-semibold text-white transition-colors cursor-pointer min-h-[46px]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver a Inicio
            </button>
          )}
        </section>
      ) : (
      <section className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Module selector */}
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Selector de módulo">
            {ACTIVE_MODULES.map((m) => {
              const active = moduleId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyConfig(m.id, difficulty, source, mode)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
                    active
                      ? 'bg-accent text-white font-semibold'
                      : 'bg-surface-subtle text-ink-muted hover:text-ink'
                  }`}
                >
                  {m.order}. {m.shortTitle}
                </button>
              );
            })}
          </div>

          {/* Mode switch: Guiado / Examen corto */}
          <div className="inline-flex rounded-lg bg-surface-subtle p-1" role="group" aria-label="Modo de práctica">
            <button
              type="button"
              onClick={() => applyConfig(moduleId, difficulty, source, 'guiado')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                mode === 'guiado'
                  ? 'bg-surface text-ink font-semibold shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Guiado
            </button>
            <button
              type="button"
              onClick={() => applyConfig(moduleId, difficulty, source, 'examen')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                mode === 'examen'
                  ? 'bg-surface text-ink font-semibold shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Examen corto
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-hairline">
          {/* Difficulty */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted mr-1">Dificultad</span>
            {(['basico', 'intermedio', 'desafio'] as Difficulty[]).map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => applyConfig(moduleId, d, source, mode)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                    active
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border-hairline bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {difficultyLabel(d)}
                </button>
              );
            })}
          </div>

          {/* Source: Formato guía (nuevos) vs Variados (hidden for modules without PDF guides) */}
          {currentModule.hasPdfSource !== false ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted mr-1">Tipo</span>
              <button
                type="button"
                onClick={() => applyConfig(moduleId, difficulty, 'guia_pdf', mode)}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                  source === 'guia_pdf'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-hairline bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                Formato guía (nuevos)
              </button>
              <button
                type="button"
                onClick={() => applyConfig(moduleId, difficulty, 'generado', mode)}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                  source === 'generado'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-hairline bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                Variados
              </button>
            </div>
          ) : (
            <p className="text-xs font-medium text-ink-muted">
              Ejercicios con valores nuevos · Contexto Trabajo Social
            </p>
          )}
        </div>
      </section>
      )}

      {/* ==================== EXAMEN CORTO MODE ==================== */}
      {mode === 'examen' && exam && !exam.completedAt && (
        <section className="rounded-xl border border-border-hairline bg-surface p-5 sm:p-8 space-y-6 fade-in">
          {(() => {
            const currEx = exam.exercises[exam.currentIndex];
            const currAns = exam.answers[currEx.id];
            const isLast = exam.currentIndex === exam.exercises.length - 1;
            const answeredCount = exam.exercises.filter((ex) => {
              const a = exam.answers[ex.id];
              if (!a) return false;
              if (ex.subQuestions) {
                return ex.subQuestions.some((sq) => Boolean(a.subInputs?.[sq.id]?.text?.trim() || a.subInputs?.[sq.id]?.choice));
              }
              return Boolean(a.numericInput?.trim());
            }).length;

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-accent">
                      Examen corto · Pregunta {exam.currentIndex + 1} de {exam.exercises.length}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {currentModule.shortTitle} · {difficultyLabel(difficulty)} ·{' '}
                      {currentModule.hasPdfSource === false
                        ? 'Valores nuevos generados localmente'
                        : 'Valores nuevos sin repetir tus guías'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm tabular-nums text-ink-muted">
                    <span>Respondidas: <strong className="text-ink">{answeredCount}/{exam.exercises.length}</strong></span>
                    <span className="math-expr text-ink font-medium">{formatDuration(examElapsed)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {exam.exercises.map((ex, idx) => {
                    const a = exam.answers[ex.id];
                    const hasAns = ex.subQuestions
                      ? ex.subQuestions.some((sq) => Boolean(a?.subInputs?.[sq.id]?.text?.trim() || a?.subInputs?.[sq.id]?.choice))
                      : Boolean(a?.numericInput?.trim());
                    const isCurr = idx === exam.currentIndex;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => goExamIndex(idx)}
                        className={`h-10 w-10 rounded-lg text-sm font-semibold tabular-nums transition-colors cursor-pointer border ${
                          isCurr
                            ? 'border-accent bg-accent text-white'
                            : hasAns
                            ? 'border-accent/40 bg-accent-soft text-accent'
                            : 'border-border-hairline bg-surface-subtle text-ink-muted hover:text-ink'
                        }`}
                        aria-label={`Ir a pregunta ${idx + 1}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-medium text-ink-muted">
                    {currEx.category}
                    {currEx.sourceRef ? ` · ${currEx.sourceRef}` : ''}
                  </p>
                  <h2 className="text-xl font-bold text-ink">{currEx.title}</h2>
                  <p className="text-base leading-relaxed text-ink">{currEx.prompt}</p>
                  {currEx.promptVisual && (
                    <div className="pt-1">
                      <MathVisual visual={currEx.promptVisual} />
                    </div>
                  )}
                  {currEx.expression && (
                    <div className="rounded-xl bg-surface-subtle px-5 py-6 text-center">
                      <p className="math-expr text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
                        {currEx.expression} = ?
                      </p>
                    </div>
                  )}
                </div>

                {currEx.subQuestions ? (
                  <SubQuestionInputs
                    subQuestions={currEx.subQuestions}
                    values={currAns?.subInputs ?? {}}
                    onChange={(sqId, next) => updateExamSub(currEx.id, sqId, next)}
                  />
                ) : (
                  <div className="max-w-sm space-y-2">
                    <label htmlFor="exam-numeric" className="block text-sm font-semibold text-ink">
                      Tu resultado
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const curr = currAns?.numericInput ?? '';
                          const next = curr.startsWith('-') || curr.startsWith('−') ? curr.slice(1) : `−${curr}`;
                          updateExamNumeric(currEx.id, next);
                        }}
                        className="rounded-lg border border-border-hairline bg-surface-subtle px-4 text-lg font-semibold text-ink hover:bg-border-hairline/60 cursor-pointer min-h-[48px]"
                        title="Alternar signo negativo"
                      >
                        +/−
                      </button>
                      <input
                        id="exam-numeric"
                        type="text"
                        inputMode="decimal"
                        value={currAns?.numericInput ?? ''}
                        onChange={(e) => updateExamNumeric(currEx.id, e.target.value)}
                        placeholder="Escribe el número..."
                        className="math-expr w-full rounded-lg border border-border-hairline bg-surface px-4 py-3 text-lg font-medium text-ink focus:border-accent min-h-[48px]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border-hairline">
                  <button
                    type="button"
                    disabled={exam.currentIndex === 0}
                    onClick={() => goExamIndex(exam.currentIndex - 1)}
                    className="rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-40 hover:bg-surface-subtle cursor-pointer min-h-[44px]"
                  >
                    Anterior
                  </button>

                  <div className="flex flex-wrap gap-2.5">
                    {!isLast ? (
                      <button
                        type="button"
                        onClick={() => goExamIndex(exam.currentIndex + 1)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[44px]"
                      >
                        Siguiente
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={finishExam}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-success px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer min-h-[44px]"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Finalizar y corregir
                      </button>
                    )}
                  </div>
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* Exam Results Screen */}
      {mode === 'examen' && exam && exam.completedAt && exam.results && (
        <section className="space-y-6 fade-in">
          {(() => {
            const correctCount = exam.results.filter((r) => r.evaluation.isCorrect).length;
            const total = exam.results.length;
            const pct = Math.round((correctCount / total) * 100);
            const grade = calcChileanGrade(correctCount, total);
            const failedExercises = exam.results
              .filter((r) => !r.evaluation.isCorrect)
              .map((r) => r.exercise);

            return (
              <>
                <div className="rounded-xl border border-border-hairline bg-surface p-6 sm:p-8 space-y-5">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-accent">
                      Resultado del examen corto · Guardado en tu historial
                    </p>
                    <h2 className="text-2xl font-bold text-ink">
                      {correctCount} de {total} respuestas correctas ({pct}%)
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Tiempo total: {formatDuration(examElapsed)} · Nota referencial (escala 1,0 a 7,0 al 60%):{' '}
                      <strong className="math-expr text-ink">{grade}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {failedExercises.length > 0 && (
                      <button
                        type="button"
                        onClick={() => startNewExam(moduleId, difficulty, source, failedExercises)}
                        className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[44px]"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Repetir solo los {failedExercises.length} errores
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startNewExam(moduleId, difficulty, source)}
                      className="inline-flex items-center gap-2 rounded-lg border border-border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[44px]"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Nuevo examen corto
                    </button>
                    <button
                      type="button"
                      onClick={() => applyConfig(moduleId, difficulty, source, 'guiado')}
                      className="rounded-lg px-4 py-2.5 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer min-h-[44px]"
                    >
                      Volver a mi serie fija
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-ink">Revisión detallada</h3>
                  {exam.results.map((rec, idx) => (
                    <article
                      key={rec.id}
                      className="rounded-xl border border-border-hairline bg-surface p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-muted">
                          Pregunta {idx + 1} · {rec.exercise.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            rec.evaluation.isCorrect
                              ? 'text-success'
                              : rec.evaluation.status === 'parcial'
                              ? 'text-warn'
                              : 'text-error'
                          }`}
                        >
                          {rec.evaluation.isCorrect ? (
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          ) : rec.evaluation.status === 'parcial' ? (
                            <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                          )}
                          {rec.evaluation.isCorrect
                            ? 'Correcto'
                            : rec.evaluation.status === 'parcial'
                            ? 'Parcial'
                            : 'Incorrecto'}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-ink">
                        {rec.exercise.expression ? `${rec.exercise.prompt} ${rec.exercise.expression}` : rec.exercise.prompt}
                      </p>
                      <p className="text-sm text-ink-muted">{rec.evaluation.summary}</p>
                      <p className="text-sm text-ink">
                        Respuesta correcta:{' '}
                        <span className="math-expr font-semibold text-success">
                          {rec.exercise.expectedDisplay}
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopyHelp(formatAttemptForHelp(rec), rec.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[38px]"
                        >
                          {copiedId === rec.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copiar enunciado + mi intento
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* ==================== MODO GUIADO (SERIE FIJA PERSISTENTE) ==================== */}
      {mode === 'guiado' && exercise && (
        <div className="space-y-6">
          {/* Active Fixed Series Bar OR History Review Banner */}
          {reviewExercise ? (
            <section className="rounded-xl border border-accent/30 bg-accent-soft/50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-accent">
                  {reviewLabel ?? 'Repaso desde historial'}
                </p>
                <p className="text-sm text-ink">
                  Tu serie fija actual sigue guardada intacta.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewExercise(null);
                  setReviewLabel(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[40px]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Volver a mi serie fija
              </button>
            </section>
          ) : activeSet ? (
            <section className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-base font-bold text-ink">
                    {dailyChallengeMode
                      ? 'Tu Desafío del día'
                      : `Serie #${activeSet.seriesNumber}`}
                    {!dailyChallengeMode && (
                      <span className="font-normal text-ink-muted">
                        {' · '}Se guarda hasta que decidas cambiarla
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-ink-muted tabular-nums">
                    {dailyChallengeMode
                      ? `Avance: ${answeredInSet} de ${activeSet.exercises.length} respondidos · ${completedInSet} correctos`
                      : `Creada el ${formatDateCL(activeSet.createdAt)} · Correctos: ${completedInSet}/${activeSet.exercises.length}${isSeriesComplete ? ' · Serie completada' : ''}`}
                  </p>
                </div>

                {!dailyChallengeMode && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReplaceCurrentOne}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
                    >
                      <RefreshCw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      Cambiar solo este
                    </button>
                    <button
                      type="button"
                      onClick={handleRequestReplaceSeries}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-sm font-semibold text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer min-h-[42px]"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Cambiar toda la serie
                    </button>
                  </div>
                )}
              </div>

              {confirmSeriesReplace && (
                <div className="rounded-lg border border-warn/40 bg-warn-soft p-3.5 flex flex-wrap items-center justify-between gap-3 fade-in">
                  <p className="text-xs sm:text-sm text-ink">
                    Tienes <strong>{answeredInSet} de {activeSet.exercises.length}</strong> ejercicios resueltos en esta serie. ¿Seguro que quieres reemplazarla por una serie nueva (sin repetir)?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmSeriesReplace(false);
                        onReplaceActiveSet(moduleId, difficulty, source);
                      }}
                      className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[36px]"
                    >
                      Sí, cambiar serie
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSeriesReplace(false)}
                      className="rounded-lg border border-border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink cursor-pointer min-h-[36px]"
                    >
                      Mantener actual
                    </button>
                  </div>
                </div>
              )}

              {/* Numbered tabs inside fixed series */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Ejercicios de la serie actual">
                  {activeSet.exercises.map((item, idx) => {
                    const isCurr = idx === activeSet.currentIndex;
                    const st = activeSet.itemStatus[item.id];
                    let classes =
                      'border-border-hairline bg-surface-subtle text-ink-muted hover:text-ink';
                    if (isCurr) {
                      classes = 'border-accent bg-accent text-white font-bold';
                    } else if (st === 'correcto') {
                      classes = 'border-success/50 bg-success-soft text-success font-semibold';
                    } else if (st === 'parcial') {
                      classes = 'border-warn/50 bg-warn-soft text-warn font-semibold';
                    } else if (st === 'incorrecto') {
                      classes = 'border-error/50 bg-error-soft text-error font-semibold';
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurr}
                        onClick={() => handleSelectIndex(idx)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3.5 py-2 text-sm tabular-nums transition-colors cursor-pointer min-h-[40px] ${classes}`}
                        title={
                          st === 'correcto'
                            ? `Ejercicio ${idx + 1}: correcto`
                            : st === 'parcial'
                            ? `Ejercicio ${idx + 1}: parcial`
                            : st === 'incorrecto'
                            ? `Ejercicio ${idx + 1}: por revisar`
                            : `Ejercicio ${idx + 1}: pendiente`
                        }
                      >
                        {idx + 1}
                        {st === 'correcto' && !isCurr && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeSet.currentIndex === 0}
                    onClick={() => handleSelectIndex(activeSet.currentIndex - 1)}
                    className="rounded-lg border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink disabled:opacity-40 hover:bg-surface-subtle cursor-pointer min-h-[38px]"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={activeSet.currentIndex >= activeSet.exercises.length - 1}
                    onClick={() => handleSelectIndex(activeSet.currentIndex + 1)}
                    className="rounded-lg border border-border-hairline bg-surface px-3.5 py-2 text-sm font-semibold text-ink disabled:opacity-40 hover:bg-surface-subtle cursor-pointer min-h-[42px]"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {/* Series Completion & Stars Banner (with Adaptive Difficulty Upgrade!) */}
          {isSeriesComplete && activeSet && (
            <section className="rounded-2xl border border-gold/40 bg-gold-soft/75 p-5 sm:p-7 space-y-4 celebrate-pop">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5" aria-label={`${seriesStars} de 3 estrellas`}>
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`h-8 w-8 star-pop ${
                          n <= seriesStars
                            ? 'text-gold fill-gold'
                            : 'text-border-hairline'
                        }`}
                        style={{ animationDelay: `${(n - 1) * 90}ms` }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-ink">
                    {dailyChallengeMode
                      ? '¡Desafío del día completado!'
                      : `¡Serie terminada! ${completedInSet} de ${activeSet.exercises.length} correctos`}
                  </h3>
                  <p className="text-base text-ink/90 leading-relaxed">
                    {getStarMessage(seriesStars)}
                  </p>
                  {nextAdaptiveLevel && (
                    <p className="text-sm sm:text-base font-semibold text-accent">
                      ¡Lograste {completedInSet} de {activeSet.exercises.length}! Subiste al nivel {difficultyLabel(nextAdaptiveLevel)}.
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
                  {nextAdaptiveLevel ? (
                    <button
                      type="button"
                      onClick={() => applyConfig(moduleId, nextAdaptiveLevel, source, 'guiado')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[50px]"
                    >
                      Ir a nivel {difficultyLabel(nextAdaptiveLevel)}
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : dailyChallengeMode && onExitDailyChallenge ? (
                    <button
                      type="button"
                      onClick={onExitDailyChallenge}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[50px]"
                    >
                      Ver mi mapa de avance
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestReplaceSeries}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[50px]"
                    >
                      <RefreshCw className="h-5 w-5" aria-hidden="true" />
                      Nueva serie
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-border-hairline bg-surface p-5 sm:p-8 space-y-6 fade-in">
            {/* Exercise metadata header (clean unboxed text) */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-ink-muted">
              <p>
                <span className="font-semibold text-accent">
                  Módulo {activeExerciseModule.order}
                </span>
                {!reviewExercise && activeSet && ` · Ejercicio ${activeSet.currentIndex + 1} de ${activeSet.exercises.length}`}
                {' · '}
                {exercise.category}
                {' · '}
                {difficultyLabel(exercise.difficulty)}
              </p>
            </div>

            {/* Statement */}
            <div className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink leading-snug">
                {exercise.title}
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-ink max-w-3xl">
                {exercise.prompt}
              </p>

              {exercise.promptVisual && (
                <div className="pt-1">
                  <MathVisual visual={exercise.promptVisual} />
                </div>
              )}

              {exercise.expression && (
                <div className="rounded-xl bg-surface-subtle px-5 py-7 text-center border border-border-hairline/70">
                  <p className="math-expr text-2xl sm:text-4xl font-semibold text-ink tracking-tight break-words">
                    {exercise.expression} = ?
                  </p>
                </div>
              )}
            </div>

            {/* Answer Inputs */}
            {exercise.subQuestions ? (
              <SubQuestionInputs
                subQuestions={exercise.subQuestions}
                values={subInputs}
                onChange={(sqId, next) =>
                  setSubInputs((prev) => ({ ...prev, [sqId]: next }))
                }
                evaluations={evaluation?.subResults}
                hideExpectedAnswer={hideExpectedOnFirstError}
                onSubmitEnter={handleCheckGuided}
              />
            ) : (
              <div className="max-w-md space-y-2">
                <label
                  htmlFor="guided-numeric"
                  className="block text-base font-semibold text-ink"
                >
                  Tu respuesta
                </label>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleInsertMinus}
                    className="rounded-xl border border-border-hairline bg-surface-subtle px-5 text-xl font-semibold text-ink hover:bg-border-hairline/60 cursor-pointer min-h-[56px]"
                    title="Agregar o quitar signo negativo"
                    aria-label="Alternar signo negativo"
                  >
                    +/−
                  </button>
                  <input
                    ref={numericInputRef}
                    id="guided-numeric"
                    type="text"
                    inputMode="decimal"
                    value={numericInput}
                    onChange={(e) => setNumericInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheckGuided();
                    }}
                    placeholder={exercise.allowDecimal ? 'Ej: 4,8' : 'Ej: −12'}
                    className="math-expr w-full rounded-xl border border-border-hairline bg-surface px-4 py-3.5 text-2xl font-medium text-ink placeholder:text-ink-muted/60 focus:border-accent min-h-[56px]"
                  />
                </div>
                <p className="text-sm text-ink-muted">
                  Puedes usar signo <span className="math-expr">-</span> o <span className="math-expr">−</span>, y tocar Comprobar.
                </p>
              </div>
            )}

            {/* Action buttons — large, mobile-first tap targets */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCheckGuided}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-4 text-base font-bold text-white transition-colors hover:bg-accent-hover cursor-pointer min-h-[52px]"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                Comprobar respuesta
              </button>

              {exercise.hints.length > 0 && (
                <button
                  type="button"
                  onClick={handleRevealHint}
                  disabled={hintsShown >= exercise.hints.length}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-hairline bg-surface px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50 cursor-pointer min-h-[50px]"
                >
                  <Lightbulb className="h-5 w-5 text-warn" aria-hidden="true" />
                  {hintsShown === 0
                    ? 'Ver pista'
                    : hintsShown < exercise.hints.length
                    ? `Ver pista ${hintsShown + 1}`
                    : 'Pistas visibles'}
                </button>
              )}

              {!(wrongTriesOnCurrent === 1 && !evaluation?.isCorrect && !showSteps) && (
                <button
                  type="button"
                  onClick={handleToggleSteps}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-hairline bg-surface px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:bg-surface-subtle cursor-pointer min-h-[50px]"
                >
                  <ListOrdered className="h-5 w-5 text-accent" aria-hidden="true" />
                  {showSteps ? 'Ocultar paso a paso' : 'Ver paso a paso'}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  handleCopyHelp(
                    formatExerciseForHelp(
                      exercise,
                      numericInput,
                      subInputs,
                      evaluation?.summary,
                      evaluation?.isCorrect
                    ),
                    exercise.id
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-hairline bg-surface px-5 py-3.5 text-sm sm:text-base font-semibold text-ink transition-colors hover:bg-surface-subtle cursor-pointer min-h-[50px]"
              >
                {copiedId === exercise.id ? (
                  <>
                    <Check className="h-4 w-4 text-success" aria-hidden="true" />
                    Copiado para ayuda
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    Copiar enunciado + mi intento
                  </>
                )}
              </button>
            </div>

            {/* Evaluation summary banner */}
            {evaluation && (
              <div
                role="status"
                className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 ${
                  evaluation.isCorrect
                    ? 'border-success/40 bg-success-soft/80 celebrate-pop'
                    : evaluation.status === 'parcial'
                    ? 'border-warn/40 bg-warn-soft/85 fade-in'
                    : 'border-error/35 bg-error-soft/65 fade-in'
                }`}
              >
                <div className="flex items-start gap-3 max-w-2xl">
                  {evaluation.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
                  ) : evaluation.status === 'parcial' ? (
                    <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-warn" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-error" aria-hidden="true" />
                  )}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-base font-bold ${
                          evaluation.isCorrect
                            ? 'text-success'
                            : evaluation.status === 'parcial'
                            ? 'text-warn'
                            : 'text-error'
                        }`}
                      >
                        {evaluation.isCorrect
                          ? praiseText
                          : evaluation.status === 'parcial'
                          ? '¡Muy cerca! Revisa un detalle'
                          : 'Probemos una vez más'}
                      </p>
                      {evaluation.isCorrect && (
                        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                          {[0, 1, 2].map((i) => (
                            <Star
                              key={i}
                              className="h-4 w-4 text-gold fill-gold star-pop"
                              style={{ animationDelay: `${i * 70}ms` }}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <p className="text-base text-ink leading-relaxed">
                      {hideExpectedOnFirstError
                        ? 'Te dejamos una pista abajo para que lo vuelvas a intentar antes de ver la solución.'
                        : evaluation.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
                  {!evaluation.isCorrect && (
                    <button
                      type="button"
                      onClick={handleRetryCurrent}
                      className="rounded-xl bg-accent px-5 py-3 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[48px]"
                    >
                      {hideExpectedOnFirstError ? 'Reintentar con pista' : 'Reintentar'}
                    </button>
                  )}
                  {!evaluation.isCorrect && !showSteps && wrongTriesOnCurrent === 1 && (
                    <button
                      type="button"
                      onClick={() => setShowSteps(true)}
                      className="rounded-xl border border-border-hairline bg-surface px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[48px]"
                    >
                      Ver solución de todas formas
                    </button>
                  )}
                  {evaluation.isCorrect && !reviewExercise && activeSet && activeSet.currentIndex < activeSet.exercises.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => handleSelectIndex(activeSet.currentIndex + 1)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[48px]"
                    >
                      Siguiente ejercicio
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : evaluation.isCorrect && !reviewExercise && activeSet && !dailyChallengeMode ? (
                    <button
                      type="button"
                      onClick={handleRequestReplaceSeries}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-base font-bold text-white hover:bg-accent-hover cursor-pointer min-h-[48px]"
                    >
                      <RefreshCw className="h-5 w-5" aria-hidden="true" />
                      Nueva serie
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {/* Hints panel — shown prominently right after a wrong attempt */}
            {hintsShown > 0 && (
              <div className="rounded-xl border border-warn/35 bg-warn-soft/65 p-5 space-y-2.5 fade-in">
                <p className="text-sm font-bold text-warn">
                  Pistas ({hintsShown} de {exercise.hints.length})
                </p>
                <ul className="space-y-2 text-base text-ink leading-relaxed list-disc list-inside">
                  {exercise.hints.slice(0, hintsShown).map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Step-by-step breakdown panel */}
            {showSteps && (
              <div className="rounded-xl border border-border-hairline bg-canvas p-5 space-y-4 fade-in">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">
                    Desarrollo paso a paso
                  </h3>
                  <span className="math-expr text-sm font-semibold text-success">
                    Resultado: {exercise.expectedDisplay}
                  </span>
                </div>

                <ol className="space-y-3">
                  {exercise.steps.map((step, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-border-hairline bg-surface p-4 space-y-1"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">
                          Paso {i + 1}. {step.title}
                        </p>
                        {step.ruleTag && (
                          <span className="text-xs font-medium text-accent">
                            Regla: {step.ruleTag}
                          </span>
                        )}
                      </div>
                      {step.expression && (
                        <p className="math-expr text-base font-semibold text-accent">
                          {step.expression}
                        </p>
                      )}
                      <p className="text-sm text-ink-muted leading-relaxed">
                        {step.explanation}
                      </p>
                    </li>
                  ))}
                </ol>

                {exercise.visual && <MathVisual visual={exercise.visual} />}
              </div>
            )}
          </section>

          {/* Quick collapsible theory reference for the current module */}
          <section className="space-y-3">
            <button
              type="button"
              onClick={() => setShowInlineTheory((v) => !v)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline cursor-pointer"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              {showInlineTheory
                ? 'Ocultar recordatorio de teoría de este módulo'
                : `Ver recordatorio rápido de teoría (${currentModule.shortTitle})`}
            </button>

            {showInlineTheory && (
              <div className="fade-in">
                <TheoryAccordion filterModuleId={moduleId} compact={false} />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
