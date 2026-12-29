import { ArrowRight } from 'lucide-react';
import { TheoryAccordion } from './TheoryAccordion';
import { MODULE_MAP } from '../data/modules';
import { ModuleId } from '../types';

interface TheoryViewProps {
  onGoPractice: (moduleId: Exclude<ModuleId, 'mod4'>) => void;
}

export function TheoryView({ onGoPractice }: TheoryViewProps) {
  const mod4 = MODULE_MAP.mod4;

  return (
    <div className="space-y-8 pb-10">
      <section className="pt-2 space-y-2 max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Mini-lecciones y resumen de reglas
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-ink-muted">
          Despliega cada tema para repasar la regla exacta, comparar ejemplos resueltos paso a paso y aclarar dudas frecuentes antes de practicar.
        </p>
      </section>

      <TheoryAccordion />

      {/* Direct practice links */}
      <section className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onGoPractice('mod1')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[42px]"
        >
          Practicar Módulo 1
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onGoPractice('mod2')}
          className="rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
        >
          Practicar Módulo 2
        </button>
        <button
          type="button"
          onClick={() => onGoPractice('mod3')}
          className="rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
        >
          Practicar Módulo 3
        </button>
      </section>

      {/* Module 4 modular expansion roadmap */}
      <section className="rounded-xl border border-dashed border-border-hairline bg-surface/70 p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-ink-muted">
            Módulo {mod4.order} · Estructura preparada para ampliar
          </p>
          <h2 className="text-lg font-bold text-ink">{mod4.title}</h2>
          <p className="text-sm text-ink-muted max-w-2xl">
            {mod4.description}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {mod4.plannedSubtopics?.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-border-hairline bg-surface p-4 space-y-1"
            >
              <p className="text-sm font-semibold text-ink">{item.title}</p>
              <p className="text-xs leading-relaxed text-ink-muted">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
