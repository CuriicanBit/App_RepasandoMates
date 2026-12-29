import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { THEORY_LESSONS, TheoryLesson } from '../data/theory';
import { MODULE_MAP } from '../data/modules';
import { ModuleId } from '../types';

interface TheoryAccordionProps {
  /** Optionally filter to a single module (used inside PracticeView) */
  filterModuleId?: Exclude<ModuleId, 'mod4'>;
  /** Compact mode starts all collapsed */
  compact?: boolean;
  defaultOpenId?: string;
}

export function TheoryAccordion({
  filterModuleId,
  compact = false,
  defaultOpenId,
}: TheoryAccordionProps) {
  const lessons: TheoryLesson[] = filterModuleId
    ? THEORY_LESSONS.filter((l) => l.moduleId === filterModuleId)
    : THEORY_LESSONS;

  const [openIds, setOpenIds] = useState<string[]>(() => {
    if (defaultOpenId) return [defaultOpenId];
    if (compact) return [];
    return lessons[0] ? [lessons[0].id] : [];
  });

  const toggle = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="divide-y divide-border-hairline rounded-xl border border-border-hairline bg-surface">
      {lessons.map((lesson) => {
        const isOpen = openIds.includes(lesson.id);
        const mod = MODULE_MAP[lesson.moduleId];
        return (
          <section key={lesson.id} className="overflow-hidden">
            <button
              type="button"
              onClick={() => toggle(lesson.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-subtle/60 cursor-pointer min-h-[56px]"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-muted">
                  Módulo {mod.order} · {mod.shortTitle}
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-ink">
                  {lesson.title}
                </h3>
              </div>
              <span className="shrink-0 text-ink-muted" aria-hidden="true">
                {isOpen ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="fade-in border-t border-border-hairline px-5 py-5 space-y-5 bg-canvas/40">
                <p className="max-w-3xl text-sm leading-relaxed text-ink">
                  {lesson.summary}
                </p>

                {/* Key rules list */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {lesson.keyPoints.map((kp) => (
                    <div
                      key={kp.label}
                      className="rounded-lg bg-surface p-3.5 border border-border-hairline"
                    >
                      <p className="text-sm font-semibold text-ink">
                        {kp.label}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {kp.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Sign / priority table */}
                {lesson.signTable && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-ink">
                      {lesson.signTable.caption}
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-border-hairline bg-surface">
                      <table className="w-full min-w-[460px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-border-hairline bg-surface-subtle/70 text-xs font-semibold text-ink-muted">
                            {lesson.signTable.headers.map((h) => (
                              <th key={h} className="px-3.5 py-2.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-hairline">
                          {lesson.signTable.rows.map((row, idx) => (
                            <tr key={idx} className="text-ink">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3.5 py-2.5 ${
                                    cIdx === 0 ? 'math-expr font-medium' : ''
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {lesson.signTable.note && (
                      <p className="text-xs leading-relaxed text-warn bg-warn-soft/70 rounded-lg px-3.5 py-2.5 border border-warn/20">
                        {lesson.signTable.note}
                      </p>
                    )}
                  </div>
                )}

                {/* Worked examples */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-ink">
                    Ejemplos resueltos paso a paso
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {lesson.examples.map((ex) => (
                      <div
                        key={ex.title}
                        className="rounded-lg border border-border-hairline bg-surface p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-sm font-semibold text-ink">
                            {ex.title}
                          </h4>
                          <span className="math-expr text-sm font-semibold text-accent">
                            {ex.expression}
                          </span>
                        </div>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-ink-muted leading-relaxed">
                          {ex.steps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                        <p className="pt-1 border-t border-border-hairline text-sm font-semibold text-ink">
                          Resultado:{' '}
                          <span className="math-expr text-success">
                            {ex.result}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
