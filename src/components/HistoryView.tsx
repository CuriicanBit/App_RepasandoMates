import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AppStorageState, AttemptRecord, Exercise, ModuleId } from '../types';
import { MODULE_MAP, MODULES } from '../data/modules';
import {
  copyToClipboard,
  difficultyLabel,
  formatAttemptForHelp,
  formatDateCL,
  formatDuration,
} from '../math/format';
import {
  computeGlobalStats,
  exportBackupJson,
  parseBackupJson,
} from '../storage/localStore';

interface HistoryViewProps {
  state: AppStorageState;
  initialFilterIncorrect?: boolean;
  onRepeatExact: (exercise: Exercise) => void;
  onGenerateSimilar: (exercise: Exercise) => void;
  onImportState: (next: AppStorageState, mode: 'replace' | 'merge') => void;
  onResetAll: () => void;
}

const ACTIVE_MODULES = MODULES.filter((m) => m.available) as {
  id: Exclude<ModuleId, 'mod4'>;
  order: string;
  shortTitle: string;
}[];

export function HistoryView({
  state,
  initialFilterIncorrect = false,
  onRepeatExact,
  onGenerateSimilar,
  onImportState,
  onResetAll,
}: HistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'todos' | 'incorrectos'>(
    initialFilterIncorrect ? 'incorrectos' : 'todos'
  );
  const [moduleFilter, setModuleFilter] = useState<'todos' | Exclude<ModuleId, 'mod4'>>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [importPending, setImportPending] = useState<{
    state: AppStorageState;
    count: number;
  } | null>(null);

  // Two-step reset confirmation (zero window.confirm/alert)
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const global = computeGlobalStats(state.attempts);

  const filtered = [...state.attempts]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .filter((a) => {
      if (statusFilter === 'incorrectos' && a.evaluation.isCorrect) return false;
      if (moduleFilter !== 'todos' && a.exercise.moduleId !== moduleFilter) return false;
      return true;
    });

  async function handleCopy(attempt: AttemptRecord) {
    const ok = await copyToClipboard(formatAttemptForHelp(attempt));
    if (ok) {
      setCopiedId(attempt.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === attempt.id ? null : curr));
      }, 2200);
    }
  }

  function handleExport() {
    exportBackupJson(state);
    setBackupNotice({
      type: 'ok',
      text: `Respaldo JSON descargado con ${state.attempts.length} intento(s).`,
    });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBackupJson(String(reader.result ?? ''));
      if (!parsed.ok) {
        setBackupNotice({ type: 'error', text: parsed.error });
        setImportPending(null);
      } else {
        setImportPending({ state: parsed.state, count: parsed.count });
        setBackupNotice(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function confirmImport(mode: 'replace' | 'merge') {
    if (!importPending) return;
    onImportState(importPending.state, mode);
    setBackupNotice({
      type: 'ok',
      text:
        mode === 'merge'
          ? `Se combinó el respaldo (${importPending.count} intento(s) leídos).`
          : `Se restauró el respaldo con ${importPending.count} intento(s).`,
    });
    setImportPending(null);
  }

  function handleConfirmResetFinal() {
    onResetAll();
    setResetStep(0);
    setBackupNotice({
      type: 'ok',
      text: 'El historial local fue reiniciado por completo.',
    });
  }

  function renderUserAttemptSummary(att: AttemptRecord): string {
    if (att.exercise.subQuestions && att.subInputs) {
      return att.exercise.subQuestions
        .map((sq, i) => {
          const ans = att.subInputs?.[sq.id];
          const text = ans?.text?.trim() || ans?.choice || 'sin responder';
          return `P${i + 1}: ${text}`;
        })
        .join(' · ');
    }
    return att.numericInput?.trim() || '(sin responder)';
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header + Stats */}
      <section className="space-y-4 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Historial y Repaso
          </h1>
          <p className="text-sm text-ink-muted">
            Todos tus intentos se guardan automáticamente en este navegador. Filtra tus errores para repetir el mismo ejercicio o generar uno parecido.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-y border-border-hairline py-4">
          <div>
            <p className="text-xs font-medium text-ink-muted">Total intentos</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{global.total}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Correctos</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-success">{global.correct}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Por reforzar</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-error">{global.incorrect}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Racha actual</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-accent">{global.streak}</p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-surface-subtle p-1" role="group" aria-label="Filtrar por resultado">
          <button
            type="button"
            onClick={() => setStatusFilter('todos')}
            className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
              statusFilter === 'todos'
                ? 'bg-surface text-ink font-semibold shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Todos ({state.attempts.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('incorrectos')}
            className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
              statusFilter === 'incorrectos'
                ? 'bg-surface text-error font-semibold shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Incorrectos ({global.incorrect})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por módulo">
          <button
            type="button"
            onClick={() => setModuleFilter('todos')}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
              moduleFilter === 'todos'
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-border-hairline bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            Todos los módulos
          </button>
          {ACTIVE_MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModuleFilter(m.id)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
                moduleFilter === m.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border-hairline bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              M{m.order} · {m.shortTitle}
            </button>
          ))}
        </div>
      </section>

      {/* Attempts list */}
      <section className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-hairline bg-surface p-10 text-center space-y-2">
            <p className="text-base font-semibold text-ink">
              {state.attempts.length === 0
                ? 'Aún no tienes ejercicios registrados'
                : 'No hay intentos que coincidan con el filtro seleccionado'}
            </p>
            <p className="text-sm text-ink-muted">
              {state.attempts.length === 0
                ? 'Resuelve un ejercicio en la pestaña Práctica o realiza un Examen corto para ver tu historial aquí.'
                : 'Prueba cambiando entre "Todos" e "Incorrectos" o seleccionando otro módulo.'}
            </p>
          </div>
        ) : (
          filtered.map((att) => {
            const mod = MODULE_MAP[att.exercise.moduleId];
            return (
              <article
                key={att.id}
                className="rounded-xl border border-border-hairline bg-surface p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <p>
                    <span className="font-semibold text-ink">
                      Módulo {mod.order}
                    </span>
                    {' · '}
                    {att.exercise.category}
                    {' · '}
                    {difficultyLabel(att.exercise.difficulty)}
                    {' · '}
                    {att.mode === 'examen' ? 'Examen corto' : 'Guiado'}
                    {' · '}
                    {formatDateCL(att.timestamp)}
                    {' · '}
                    <span className="tabular-nums">{formatDuration(att.elapsedSeconds)}</span>
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      att.evaluation.isCorrect
                        ? 'text-success'
                        : att.evaluation.status === 'parcial'
                        ? 'text-warn'
                        : 'text-error'
                    }`}
                  >
                    {att.evaluation.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : att.evaluation.status === 'parcial' ? (
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    )}
                    {att.evaluation.isCorrect
                      ? 'Correcto'
                      : att.evaluation.status === 'parcial'
                      ? 'Parcial'
                      : 'Incorrecto'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-ink leading-relaxed">
                    {att.exercise.expression
                      ? `${att.exercise.prompt} `
                      : att.exercise.prompt}
                    {att.exercise.expression && (
                      <span className="math-expr text-accent font-semibold">
                        {att.exercise.expression}
                      </span>
                    )}
                  </p>
                  <div className="grid gap-1 sm:grid-cols-2 text-xs sm:text-sm pt-1">
                    <p className="text-ink-muted">
                      Tu respuesta:{' '}
                      <span className="font-medium text-ink">
                        {renderUserAttemptSummary(att)}
                      </span>
                    </p>
                    <p className="text-ink-muted">
                      Esperada:{' '}
                      <span className="math-expr font-semibold text-success">
                        {att.exercise.expectedDisplay}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-hairline">
                  <button
                    type="button"
                    onClick={() => onRepeatExact(att.exercise)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[38px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Repetir este mismo ejercicio
                  </button>
                  <button
                    type="button"
                    onClick={() => onGenerateSimilar(att.exercise)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[38px]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Generar uno parecido
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(att)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[38px]"
                  >
                    {copiedId === att.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar intento
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Backup JSON & Double-confirm Reset */}
      <section className="rounded-xl border border-border-hairline bg-surface p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-ink">
            Respaldo y administración de datos locales
          </h2>
          <p className="text-sm text-ink-muted">
            Exporta tu progreso en un archivo JSON por si cambias de computador o celular, o importa un respaldo guardado anteriormente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
          >
            <Download className="h-4 w-4 text-accent" aria-hidden="true" />
            Exportar respaldo JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
          >
            <Upload className="h-4 w-4 text-accent" aria-hidden="true" />
            Importar respaldo JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          {resetStep === 0 && (
            <button
              type="button"
              disabled={state.attempts.length === 0}
              onClick={() => setResetStep(1)}
              className="inline-flex items-center gap-2 rounded-lg border border-error/30 bg-surface px-4 py-2.5 text-sm font-semibold text-error hover:bg-error-soft disabled:opacity-40 cursor-pointer min-h-[42px]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Reiniciar historial
            </button>
          )}
        </div>

        {/* Pending import options */}
        {importPending && (
          <div className="rounded-lg border border-accent/30 bg-accent-soft/50 p-4 space-y-3 fade-in">
            <p className="text-sm font-semibold text-ink">
              Se encontró un respaldo válido con {importPending.count} intento(s). ¿Cómo deseas importarlo?
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => confirmImport('merge')}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[40px]"
              >
                Combinar con mi historial actual
              </button>
              <button
                type="button"
                onClick={() => confirmImport('replace')}
                className="rounded-lg border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[40px]"
              >
                Reemplazar todo
              </button>
              <button
                type="button"
                onClick={() => setImportPending(null)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer min-h-[40px]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Double-step reset confirmation */}
        {resetStep === 1 && (
          <div className="rounded-lg border border-warn/40 bg-warn-soft p-4 space-y-3 fade-in">
            <p className="text-sm font-semibold text-warn">
              Confirmación 1 de 2: Estás a punto de borrar tus {state.attempts.length} intento(s) guardados en este navegador.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setResetStep(2)}
                className="rounded-lg bg-error px-4 py-2 text-sm font-semibold text-white hover:opacity-90 cursor-pointer min-h-[40px]"
              >
                Sí, quiero continuar
              </button>
              <button
                type="button"
                onClick={() => setResetStep(0)}
                className="rounded-lg border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink cursor-pointer min-h-[40px]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {resetStep === 2 && (
          <div className="rounded-lg border border-error/50 bg-error-soft p-4 space-y-3 fade-in">
            <p className="text-sm font-semibold text-error">
              Confirmación final (2 de 2): Esta acción no se puede deshacer si no exportaste un respaldo JSON antes. ¿Borrar definitivamente?
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleConfirmResetFinal}
                className="rounded-lg bg-error px-4 py-2 text-sm font-semibold text-white hover:opacity-90 cursor-pointer min-h-[40px]"
              >
                Borrar todo definitivamente
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="rounded-lg border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink cursor-pointer min-h-[40px]"
              >
                Exportar respaldo primero
              </button>
              <button
                type="button"
                onClick={() => setResetStep(0)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer min-h-[40px]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {backupNotice && (
          <p
            role="status"
            className={`text-sm font-medium rounded-lg px-3.5 py-2.5 ${
              backupNotice.type === 'ok'
                ? 'bg-success-soft text-success'
                : 'bg-error-soft text-error'
            }`}
          >
            {backupNotice.text}
          </p>
        )}
      </section>
    </div>
  );
}
