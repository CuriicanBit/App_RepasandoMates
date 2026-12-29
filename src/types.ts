export type ModuleId = 'mod1' | 'mod2' | 'mod3' | 'mod4';

export type Difficulty = 'basico' | 'intermedio' | 'desafio';

export type ExerciseSource = 'generado' | 'guia_pdf';

export type PracticeMode = 'guiado' | 'examen';

export type AppView = 'inicio' | 'practica' | 'teoria' | 'historial';

export type SubQuestionKind =
  | 'number_signed'
  | 'temperature'
  | 'money_balance'
  | 'floor'
  | 'depth'
  | 'distance_positive'
  | 'stock_balance'
  | 'qualitative_money'
  | 'qualitative_stock';

export interface SubQuestion {
  id: string;
  prompt: string;
  placeholder: string;
  exampleHint: string;
  kind: SubQuestionKind;
  /** Exact numeric expectation (signed, e.g., -2 for 2°C bajo cero, 4000 for distance/amount) */
  expectedNumber: number;
  /** For qualitative_money: 'deuda' | 'disponible' | 'cero' ; for qualitative_stock: 'si_sobran' | 'no_faltan' | 'exacto' */
  expectedCategory?: 'deuda' | 'disponible' | 'cero' | 'si_sobran' | 'no_faltan' | 'exacto';
  /** Human-readable canonical answer displayed in step-by-step & copy helper */
  canonicalAnswer: string;
  /** Accepted unit/context note shown as subtle helper */
  unitLabel?: string;
}

export interface SolutionStep {
  title: string;
  expression?: string;
  explanation: string;
  ruleTag?: string;
}

export interface TimelineVisual {
  type: 'number_line' | 'thermometer' | 'elevator' | 'diver' | 'money' | 'stock';
  unit: string;
  points: {
    label: string;
    value: number;
    note?: string;
  }[];
  min?: number;
  max?: number;
}

export interface Exercise {
  id: string;
  signature: string;
  moduleId: Exclude<ModuleId, 'mod4'>;
  difficulty: Difficulty;
  source: ExerciseSource;
  /** Reference label when from the uploaded PDF guides (e.g., "Taller de Matemáticas · Act. 3 #6") */
  sourceRef?: string;
  category: string;
  title: string;
  prompt: string;
  /** Main mathematical expression shown in monospace if numeric exercise */
  expression?: string;
  /** Allow decimals like 48 : (6 + 4) = 4.8 */
  allowDecimal?: boolean;
  /** For M1 and M2 single numeric answers; for M3 we use subQuestions */
  expectedValue?: number;
  expectedDisplay: string;
  subQuestions?: SubQuestion[];
  hints: string[];
  steps: SolutionStep[];
  visual?: TimelineVisual;
  /** Optional parameter tag to generate a similar exercise */
  templateKey: string;
}

export interface SubQuestionAnswer {
  choice?: string;
  text: string;
}

export interface SubQuestionEval {
  id: string;
  status: 'correcto' | 'parcial' | 'incorrecto';
  message: string;
  userAnswer: SubQuestionAnswer;
}

export interface EvaluationResult {
  isCorrect: boolean;
  status: 'correcto' | 'parcial' | 'incorrecto';
  summary: string;
  subResults?: SubQuestionEval[];
}

export interface AttemptRecord {
  id: string;
  timestamp: string;
  exercise: Exercise;
  mode: PracticeMode;
  numericInput?: string;
  subInputs?: Record<string, SubQuestionAnswer>;
  evaluation: EvaluationResult;
  elapsedSeconds: number;
  hintsUsed: number;
  viewedSteps: boolean;
}

export interface ModuleInfo {
  id: ModuleId;
  order: string;
  shortTitle: string;
  title: string;
  description: string;
  topics: string[];
  available: boolean;
  pdfRefs?: string;
  plannedSubtopics?: { title: string; detail: string }[];
}

export interface ExamSession {
  active: boolean;
  moduleId: Exclude<ModuleId, 'mod4'>;
  difficulty: Difficulty;
  source: ExerciseSource;
  exercises: Exercise[];
  currentIndex: number;
  answers: Record<
    string,
    {
      numericInput?: string;
      subInputs?: Record<string, SubQuestionAnswer>;
      elapsedSeconds: number;
    }
  >;
  startedAt: string;
  completedAt?: string;
  results?: AttemptRecord[];
}

export interface ActiveExerciseSet {
  id: string;
  seriesNumber: number;
  moduleId: Exclude<ModuleId, 'mod4'>;
  difficulty: Difficulty;
  source: ExerciseSource;
  createdAt: string;
  exercises: Exercise[];
  currentIndex: number;
  itemStatus: Record<string, 'correcto' | 'parcial' | 'incorrecto'>;
}

export interface AppStorageState {
  version: number;
  attempts: AttemptRecord[];
  activeSets: Record<string, ActiveExerciseSet>;
  seriesCounter: number;
  seenSignatures: string[];
  preferences: {
    lastModuleId: Exclude<ModuleId, 'mod4'>;
    lastDifficulty: Difficulty;
    lastSource: ExerciseSource;
    lastMode: PracticeMode;
  };
}
