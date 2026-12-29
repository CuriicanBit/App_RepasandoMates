import { ArrowRight } from 'lucide-react';
import { TheoryAccordion } from './TheoryAccordion';
import { ModuleId } from '../types';

interface TheoryViewProps {
  onGoPractice: (moduleId: ModuleId) => void;
}

export function TheoryView({ onGoPractice }: TheoryViewProps) {
  return (
    <div className="space-y-8 pb-10">
      <section className="pt-2 space-y-2 max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Mini-lecciones y resumen de reglas
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-ink-muted">
          Despliega cada tema para repasar la regla con palabras simples y ejemplos resueltos paso a paso antes de practicar.
        </p>
      </section>

      <TheoryAccordion />

      {/* Direct practice links for all 4 active modules */}
      <section className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onGoPractice('mod1')}
          className="rounded-lg border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle cursor-pointer min-h-[42px]"
        >
          Practicar Módulo 1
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
        <button
          type="button"
          onClick={() => onGoPractice('mod4')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer min-h-[42px]"
        >
          Practicar Módulo 4
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
