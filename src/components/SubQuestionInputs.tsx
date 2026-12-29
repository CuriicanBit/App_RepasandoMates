import {
  CheckCircle2,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import {
  SubQuestion,
  SubQuestionAnswer,
  SubQuestionEval,
} from '../types';

interface SubQuestionInputsProps {
  subQuestions: SubQuestion[];
  values: Record<string, SubQuestionAnswer>;
  onChange: (sqId: string, next: SubQuestionAnswer) => void;
  evaluations?: SubQuestionEval[];
  disabled?: boolean;
  onSubmitEnter?: () => void;
}

export function SubQuestionInputs({
  subQuestions,
  values,
  onChange,
  evaluations,
  disabled = false,
  onSubmitEnter,
}: SubQuestionInputsProps) {
  const evalById = new Map(evaluations?.map((e) => [e.id, e]));

  return (
    <div className="space-y-4">
      {subQuestions.map((sq, index) => {
        const val = values[sq.id] ?? { choice: '', text: '' };
        const ev = evalById.get(sq.id);
        const isQualMoney = sq.kind === 'qualitative_money';
        const isQualStock = sq.kind === 'qualitative_stock';

        const borderClass = ev
          ? ev.status === 'correcto'
            ? 'border-success/50 bg-success-soft/25'
            : ev.status === 'parcial'
            ? 'border-warn/50 bg-warn-soft/30'
            : 'border-error/50 bg-error-soft/25'
          : 'border-border-hairline bg-surface-subtle/40';

        return (
          <div
            key={sq.id}
            className={`rounded-xl border p-4 sm:p-5 space-y-3 transition-colors ${borderClass}`}
          >
            <div className="space-y-1">
              <p className="text-xs font-semibold text-ink-muted">
                Pregunta {index + 1} de {subQuestions.length}
              </p>
              <label
                htmlFor={`sq-${sq.id}`}
                className="block text-base font-semibold text-ink leading-snug"
              >
                {sq.prompt}
              </label>
            </div>

            {(isQualMoney || isQualStock) && (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={sq.prompt}>
                {(isQualMoney
                  ? [
                      { value: 'disponible', label: 'Dinero disponible' },
                      { value: 'deuda', label: 'Queda con deuda' },
                      { value: 'cero', label: 'Saldo en $0' },
                    ]
                  : [
                      { value: 'si_sobran', label: 'Sí, sobran unidades' },
                      { value: 'no_faltan', label: 'No, aún faltan unidades' },
                      { value: 'exacto', label: 'Sí, quedó justo en 0' },
                    ]
                ).map((opt) => {
                  const selected = val.choice === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onChange(sq.id, { ...val, choice: opt.value })
                      }
                      className={`rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors min-h-[42px] whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                        selected
                          ? 'border-accent bg-accent text-white'
                          : 'border-border-hairline bg-surface text-ink hover:bg-surface-subtle'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-1.5">
              <input
                id={`sq-${sq.id}`}
                type="text"
                disabled={disabled}
                value={val.text}
                onChange={(e) =>
                  onChange(sq.id, { ...val, text: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSubmitEnter && !disabled) {
                    onSubmitEnter();
                  }
                }}
                placeholder={sq.placeholder}
                className="w-full rounded-lg border border-border-hairline bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-muted/70 focus:border-accent disabled:bg-surface-subtle/60 disabled:text-ink-muted min-h-[48px]"
              />
              <p className="text-xs text-ink-muted">
                Formato esperado: {sq.exampleHint}. Se aceptan variaciones con o sin tildes, signo $, puntos de miles y redacción natural.
              </p>
            </div>

            {ev && (
              <div
                className={`flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-sm ${
                  ev.status === 'correcto'
                    ? 'bg-success-soft text-success'
                    : ev.status === 'parcial'
                    ? 'bg-warn-soft text-warn'
                    : 'bg-error-soft text-error'
                }`}
              >
                {ev.status === 'correcto' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : ev.status === 'parcial' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    {ev.status === 'correcto'
                      ? 'Correcto'
                      : ev.status === 'parcial'
                      ? 'Casi listo'
                      : 'Revisar'}
                  </p>
                  <p className="text-ink/90">{ev.message}</p>
                  {ev.status !== 'correcto' && (
                    <p className="text-xs text-ink-muted pt-0.5">
                      Referencia esperada: <span className="font-medium text-ink">{sq.canonicalAnswer}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
