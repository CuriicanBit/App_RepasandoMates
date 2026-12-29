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
  hideExpectedAnswer?: boolean;
  onSubmitEnter?: () => void;
}

export function SubQuestionInputs({
  subQuestions,
  values,
  onChange,
  evaluations,
  disabled = false,
  hideExpectedAnswer = false,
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

            {(isQualMoney || isQualStock || (sq.choiceOptions && sq.choiceOptions.length > 0)) && (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={sq.prompt}>
                {(sq.choiceOptions && sq.choiceOptions.length > 0
                  ? sq.choiceOptions
                  : isQualMoney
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
                        onChange(sq.id, {
                          ...val,
                          choice: opt.value,
                          text:
                            sq.kind === 'text_choice_category'
                              ? opt.label
                              : val.text,
                        })
                      }
                      className={`rounded-lg border px-4 py-3 text-base font-medium transition-colors min-h-[48px] whitespace-nowrap cursor-pointer disabled:opacity-60 ${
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
                className="w-full rounded-lg border border-border-hairline bg-surface px-4 py-3.5 text-lg text-ink placeholder:text-ink-muted/70 focus:border-accent disabled:bg-surface-subtle/60 disabled:text-ink-muted min-h-[54px]"
              />
              {!hideExpectedAnswer && (
                <p className="text-sm text-ink-muted">
                  {sq.kind === 'text_choice_category'
                    ? `Puedes elegir una opción arriba o escribirla (ejemplo: ${sq.exampleHint}).`
                    : `Ejemplo de formato: ${sq.exampleHint}.`}
                </p>
              )}
            </div>

            {ev && (
              <div
                className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-base ${
                  ev.status === 'correcto'
                    ? 'bg-success-soft text-success'
                    : ev.status === 'parcial'
                    ? 'bg-warn-soft text-warn'
                    : 'bg-error-soft text-error'
                }`}
              >
                {ev.status === 'correcto' ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                ) : ev.status === 'parcial' ? (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    {ev.status === 'correcto'
                      ? '¡Muy bien!'
                      : ev.status === 'parcial'
                      ? 'Casi listo'
                      : 'Revisa este paso'}
                  </p>
                  <p className="text-ink/90 text-sm sm:text-base">
                    {hideExpectedAnswer && ev.status === 'incorrecto'
                      ? 'Todavía no coincide. Mira la pista de abajo y vuelve a intentarlo con calma.'
                      : ev.message}
                  </p>
                  {ev.status !== 'correcto' && !hideExpectedAnswer && (
                    <p className="text-sm text-ink-muted pt-0.5">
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
