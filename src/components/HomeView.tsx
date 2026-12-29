import { ArrowRight, BookOpen, Clock, FileText, History } from 'lucide-react';
import { MODULES } from '../data/modules';
import { AttemptRecord, ExerciseSource, ModuleId } from '../types';
import { computeGlobalStats, computeModuleStats } from '../storage/localStore';
import { formatDateCL } from '../math/format';

interface HomeViewProps {
  attempts: AttemptRecord[];
  onStartModule: (moduleId: Exclude<ModuleId, 'mod4'>, source?: ExerciseSource) => void;
  onOpenTheory: () => void;
  onOpenHistory: (onlyIncorrect?: boolean) => void;
}

export function HomeView({
  attempts,
  onStartModule,
  onOpenTheory,
  onOpenHistory,
}: HomeViewProps) {
  const global = computeGlobalStats(attempts);

  return (
    <div className="space-y-10 pb-8">
      {/* Hero section */}
      <section className="pt-4 sm:pt-6 space-y-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-sm font-medium text-ink-muted">
            Técnico Social · Práctica 100% local y sin consumo de API
          </p>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Repasa operaciones con signos, jerarquía y problemas reales paso a paso
          </h1>
          <p className="text-base leading-relaxed text-ink-muted max-w-2xl">
            Practica con series fijas de ejercicios nuevos (con la estructura de tus guías, sin repetir los que ya resolviste). Cada serie se mantiene guardada hasta que decidas cambiarla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStartModule('mod1', 'guia_pdf')}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer min-h-[44px]"
          >
            Ir a mi serie de práctica
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStartModule('mod3', 'guia_pdf')}
            className="inline-flex items-center gap-2 rounded-lg border border-border-hairline bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle cursor-pointer min-h-[44px]"
          >
            <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
            Problemas aplicados (nuevos)
          </button>
          <button
            type="button"
            onClick={onOpenTheory}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-ink-muted transition-colors hover:text-ink cursor-pointer min-h-[44px]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Repasar teoría
          </button>
        </div>
      </section>

      {/* Real progress summary strip from localStorage */}
      <section aria-label="Resumen de tu avance" className="border-y border-border-hairline py-5">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-ink-muted">Intentos guardados</p>
            <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
              {global.total}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Aciertos</p>
            <p className="mt-1 text-2xl font-bold text-success tabular-nums">
              {global.correct}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Precisión general</p>
            <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
              {global.total > 0 ? `${global.accuracy}%` : '—'}
            </p>
          </div>
          <div className="flex flex-col items-start">
            <p className="text-xs font-medium text-ink-muted">Para repasar</p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-error tabular-nums">
                {global.incorrect}
              </span>
              {global.incorrect > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenHistory(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  Ver errores
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Modules grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Módulos de estudio
          </h2>
          <p className="text-sm text-ink-muted">
            Cada módulo guarda su propia serie fija de 5 ejercicios nuevos hasta que elijas cambiarla
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {MODULES.map((mod) => {
            if (!mod.available) {
              return (
                <article
                  key={mod.id}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-border-hairline bg-surface/60 p-6"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-ink-muted">
                      Módulo {mod.order} · Próximamente
                    </p>
                    <h3 className="text-lg font-bold text-ink">
                      {mod.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {mod.description}
                    </p>
                    <ul className="space-y-1.5 pt-1 text-sm text-ink-muted">
                      {mod.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2">
                          <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-border-hairline" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-5 text-xs font-medium text-ink-muted">
                    Arquitectura modular lista para ampliar en futuras unidades.
                  </p>
                </article>
              );
            }

            const stats = computeModuleStats(attempts, mod.id as Exclude<ModuleId, 'mod4'>);
            const activeId = mod.id as Exclude<ModuleId, 'mod4'>;

            return (
              <article
                key={mod.id}
                className="flex flex-col justify-between rounded-xl border border-border-hairline bg-surface p-6 transition-colors hover:border-accent/40"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-accent">
                      Módulo {mod.order}
                    </span>
                    <span className="tabular-nums">
                      {stats.total > 0
                        ? `${stats.correct}/${stats.total} aciertos · ${stats.accuracy}%`
                        : 'Sin intentos aún'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-ink">{mod.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {mod.description}
                  </p>

                  {mod.pdfRefs && (
                    <p className="text-xs text-ink-muted">
                      Basado en: {mod.pdfRefs}
                    </p>
                  )}

                  {stats.total > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{ width: `${Math.min(100, stats.accuracy)}%` }}
                        />
                      </div>
                      {stats.lastAttemptAt && (
                        <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Última práctica: {formatDateCL(stats.lastAttemptAt)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartModule(activeId, 'guia_pdf')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer min-h-[42px]"
                  >
                    Abrir serie actual
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartModule(activeId, 'generado')}
                    className="rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle cursor-pointer min-h-[42px]"
                  >
                    Variados
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Brief how-it-works section */}
      <section className="rounded-xl border border-border-hairline bg-surface p-6">
        <h2 className="text-base font-bold text-ink">
          ¿Cómo aprovechar mejor cada sesión?
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-3 text-sm leading-relaxed text-ink-muted">
          <div>
            <p className="font-semibold text-ink">1. Respuestas con contexto</p>
            <p className="mt-1">
              En problemas de texto cada pregunta tiene su propio campo para escribir valor, unidad o conclusión (ej. <span className="math-expr text-ink">−2 °C</span> o <span className="text-ink">"deuda de $4.000"</span>).
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">2. Pistas y paso a paso</p>
            <p className="mt-1">
              En modo Guiado puedes pedir pistas antes de rendirte y ver el desarrollo intermedio de cada operación, además de copiar tu intento para pedir ayuda externa si lo necesitas.
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">3. Repaso sin perder nada</p>
            <p className="mt-1">
              Todo queda guardado en este navegador. En Historial puedes filtrar tus errores, repetir el mismo ejercicio o exportar un respaldo en JSON para llevarlo a otro equipo.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
