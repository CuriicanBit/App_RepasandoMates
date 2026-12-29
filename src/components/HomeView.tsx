import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  Compass,
  Flame,
  History,
  Layers,
  ListOrdered,
  Star,
} from 'lucide-react';
import { MODULES } from '../data/modules';
import { AppStorageState, Difficulty, ExerciseSource, ModuleId } from '../types';
import {
  BadgeInfo,
  computeAllModuleProgress,
  computeBadges,
  computeDayStreak,
  computeTotalStars,
  getLocalDayKey,
} from '../storage/progress';
import { computeGlobalStats } from '../storage/localStore';
import { difficultyLabel } from '../math/format';

interface HomeViewProps {
  state: AppStorageState;
  onStartDailyChallenge: () => void;
  onStartModule: (
    moduleId: ModuleId,
    source?: ExerciseSource,
    difficultyOverride?: Difficulty
  ) => void;
  onOpenTheory: () => void;
  onOpenHistory: (onlyIncorrect?: boolean) => void;
}

function renderBadgeIcon(icon: BadgeInfo['icon'], earned: boolean) {
  const cls = `h-6 w-6 ${earned ? 'text-gold' : 'text-ink-muted/60'}`;
  switch (icon) {
    case 'signos':
      return <Calculator className={cls} aria-hidden="true" />;
    case 'jerarquia':
      return <ListOrdered className={cls} aria-hidden="true" />;
    case 'problemas':
      return <Compass className={cls} aria-hidden="true" />;
    case 'datos':
      return <BarChart3 className={cls} aria-hidden="true" />;
    case 'serie':
      return <Layers className={cls} aria-hidden="true" />;
    case 'constancia':
      return <CalendarDays className={cls} aria-hidden="true" />;
  }
}

export function HomeView({
  state,
  onStartDailyChallenge,
  onStartModule,
  onOpenTheory,
  onOpenHistory,
}: HomeViewProps) {
  const global = computeGlobalStats(state.attempts);
  const streak = computeDayStreak(state.attempts, state.completedSeries);
  const moduleProgress = computeAllModuleProgress(state);
  const badges = computeBadges(state);
  const totalStars = computeTotalStars(state);
  const earnedBadgesCount = badges.filter((b) => b.earned).length;

  const todayKey = getLocalDayKey();
  const todayDaily =
    state.dailyChallenge?.dayKey === todayKey ? state.dailyChallenge.set : null;
  const dailyAnswered = todayDaily
    ? todayDaily.exercises.filter((e) => Boolean(todayDaily.itemStatus[e.id])).length
    : 0;
  const dailyCorrect = todayDaily
    ? todayDaily.exercises.filter((e) => todayDaily.itemStatus[e.id] === 'correcto').length
    : 0;
  const dailyTotal = todayDaily?.exercises.length ?? 5;
  const dailyFinished = todayDaily ? dailyAnswered >= dailyTotal : false;

  const streakHeadline =
    streak.streakDays >= 2
      ? `${streak.streakDays} días seguidos practicando`
      : streak.practicedToday
      ? 'Hoy ya sumaste tu práctica'
      : streak.totalDaysPracticed > 0
      ? 'Cada día que retomas suma a tu avance'
      : 'Partimos paso a paso, a tu ritmo';

  const streakSubtitle =
    streak.streakDays >= 2 && !streak.practicedToday
      ? 'Cuando estés lista, suma un ejercicio hoy para mantener el ritmo.'
      : streak.practicedToday
      ? 'Excelente constancia. Puedes seguir o descansar tranquila.'
      : streak.totalDaysPracticed > 0
      ? `${streak.totalDaysPracticed} ${streak.totalDaysPracticed === 1 ? 'día practicado' : 'días practicados'} en total. Nunca se pierde lo aprendido.`
      : 'Ejercicios claros, pistas antes de la solución y sin reloj.';

  return (
    <div className="space-y-9 sm:space-y-12 pb-10">
      {/* Warm Hero + Primary Daily Challenge CTA */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-stretch pt-2 sm:pt-4">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-base font-medium text-accent">
              ¡Hola! Qué bueno verte por aquí
            </p>
            <h1
              className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-ink leading-[1.16]"
              style={{ textWrap: 'balance' }}
            >
              Practica matemáticas a tu ritmo, con calma y apoyo en cada paso
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-ink-muted max-w-2xl">
              Preparamos tu nivelación para Técnico en Trabajo Social con situaciones reales, pistas claras y avance gradual. Sin apuro ni presión.
            </p>
          </div>

          {/* Warm streak strip (zero punishment when interrupted) */}
          <div className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  streak.streakDays > 0 ? 'bg-gold-soft text-gold' : 'bg-accent-soft text-accent'
                }`}
              >
                <Flame className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-base sm:text-lg font-bold text-ink">
                  {streakHeadline}
                </p>
                <p className="text-sm text-ink-muted leading-snug">
                  {streakSubtitle}
                </p>
              </div>
            </div>

            {(totalStars > 0 || earnedBadgesCount > 0) && (
              <div className="flex items-center gap-4 text-sm font-semibold text-ink tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-4 w-4 text-gold fill-gold" aria-hidden="true" />
                  {totalStars} {totalStars === 1 ? 'estrella' : 'estrellas'}
                </span>
                <span className="text-border-hairline" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-accent" aria-hidden="true" />
                  {earnedBadgesCount}/{badges.length} insignias
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dominant Primary Action Card: Desafío del día */}
        <div className="lg:col-span-5 rounded-2xl bg-accent text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-white/85">
              Recomendado para hoy
            </p>
            <h2 className="text-2xl sm:text-[1.75rem] font-bold tracking-tight leading-snug">
              Desafío del día
            </h2>
            <p className="text-base leading-relaxed text-white/90">
              5 ejercicios mezclados de los temas que ya practicaste y del Módulo 4 (razones, porcentajes y encuestas).
            </p>

            {todayDaily && (
              <div className="pt-2 space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full bg-white transition-all"
                    style={{ width: `${Math.min(100, (dailyAnswered / dailyTotal) * 100)}%` }}
                  />
                </div>
                <p className="text-sm font-medium text-white/95 tabular-nums">
                  {dailyFinished
                    ? `Completado hoy: ${dailyCorrect} de ${dailyTotal} correctos`
                    : `Progreso de hoy: ${dailyAnswered} de ${dailyTotal} resueltos`}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onStartDailyChallenge}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-4 text-base font-bold text-accent transition-colors hover:bg-accent-soft cursor-pointer min-h-[54px]"
            >
              {dailyFinished
                ? 'Revisar Desafío de hoy'
                : todayDaily && dailyAnswered > 0
                ? 'Continuar Desafío del día'
                : 'Comenzar Desafío del día'}
              <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </button>
            <p className="text-xs text-center text-white/80">
              Sin cronómetro · Con pistas paso a paso cuando las necesites
            </p>
          </div>
        </div>
      </section>

      {/* Visual Progress Map (Mapa de avance con una estación por tema) */}
      <section aria-label="Mapa de avance" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-ink">
              Tu mapa de avance
            </h2>
            <p className="text-base text-ink-muted">
              Toca cualquier estación para practicar en tu nivel actual. Al acertar 4 de 5 en una serie, subes al siguiente nivel.
            </p>
          </div>
          {global.incorrect > 0 && (
            <button
              type="button"
              onClick={() => onOpenHistory(true)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline cursor-pointer min-h-[40px]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Repasar {global.incorrect} {global.incorrect === 1 ? 'ejercicio' : 'ejercicios'}
            </button>
          )}
        </div>

        {/* Station Path: vertical stack on mobile, 4-station horizontal journey on desktop */}
        <div className="rounded-2xl border border-border-hairline bg-surface p-5 sm:p-7">
          <div className="relative grid gap-5 lg:grid-cols-4 lg:gap-4">
            {/* Connecting track line on desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-7 left-10 right-10 h-[2px] bg-border-hairline"
            />
            {/* Connecting track line on mobile */}
            <div
              aria-hidden="true"
              className="lg:hidden absolute top-8 bottom-8 left-[27px] w-[2px] bg-border-hairline"
            />

            {MODULES.map((mod) => {
              const mp = moduleProgress[mod.id];
              const isMastered = mp.status === 'dominado';
              const isActive = mp.status === 'en_curso';
              const hasPdf = mod.hasPdfSource !== false;

              const nodeClasses = isMastered
                ? 'bg-success text-white border-success'
                : isActive
                ? 'bg-accent text-white border-accent'
                : 'bg-surface text-ink-muted border-border-hairline';

              const statusLabel = isMastered
                ? 'Tema dominado'
                : isActive
                ? 'En camino'
                : 'Por comenzar';

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() =>
                    onStartModule(
                      mod.id,
                      hasPdf ? 'guia_pdf' : 'generado',
                      mp.adaptiveDifficulty
                    )
                  }
                  className="group relative flex lg:flex-col items-start lg:items-center gap-4 lg:gap-3 text-left lg:text-center rounded-xl p-2 lg:p-3 transition-colors hover:bg-surface-subtle/70 cursor-pointer min-h-[68px]"
                >
                  {/* Station node */}
                  <div
                    className={`relative z-10 flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full border-2 font-bold text-lg tabular-nums transition-transform group-hover:scale-105 ${nodeClasses}`}
                  >
                    {isMastered ? (
                      <Check className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      Number(mod.order)
                    )}
                  </div>

                  {/* Station details */}
                  <div className="flex-1 space-y-1">
                    <p
                      className={`text-xs font-semibold ${
                        isMastered
                          ? 'text-success'
                          : isActive
                          ? 'text-accent'
                          : 'text-ink-muted'
                      }`}
                    >
                      {statusLabel} · Nivel {difficultyLabel(mp.adaptiveDifficulty)}
                    </p>
                    <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                      {mod.shortTitle}
                    </h3>
                    <p className="text-sm text-ink-muted tabular-nums">
                      {mp.completedSeriesCount > 0
                        ? `${mp.completedSeriesCount} ${mp.completedSeriesCount === 1 ? 'serie completa' : 'series completas'}`
                        : mp.totalAttempts > 0
                        ? `${mp.correctAttempts}/${mp.totalAttempts} aciertos`
                        : 'Empieza aquí cuando gustes'}
                    </p>

                    {/* Earned stars indicator per station */}
                    <div
                      className="flex lg:justify-center items-center gap-1 pt-0.5"
                      aria-label={`${mp.bestStars} de 3 estrellas obtenidas`}
                    >
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${
                            n <= mp.bestStars
                              ? 'text-gold fill-gold'
                              : 'text-border-hairline'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Badges Section (Insignias por tema dominado) */}
      <section aria-label="Insignias y logros" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Tus insignias
          </h2>
          <p className="text-sm sm:text-base text-ink-muted tabular-nums">
            {earnedBadgesCount} de {badges.length} conseguidas
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge) => (
            <article
              key={badge.id}
              className={`rounded-xl border p-5 flex items-start gap-4 transition-colors ${
                badge.earned
                  ? 'border-gold/40 bg-gold-soft/50'
                  : 'border-border-hairline bg-surface'
              }`}
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  badge.earned ? 'bg-gold-soft border border-gold/30' : 'bg-surface-subtle'
                }`}
              >
                {renderBadgeIcon(badge.icon, badge.earned)}
              </div>
              <div className="space-y-1">
                <p
                  className={`text-xs font-semibold ${
                    badge.earned ? 'text-gold' : 'text-ink-muted'
                  }`}
                >
                  {badge.earned ? 'Obtenida' : badge.subtitle}
                </p>
                <h3 className="text-base font-bold text-ink leading-snug">
                  {badge.title}
                </h3>
                <p className="text-sm text-ink-muted leading-snug">
                  {badge.requirement}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Quiet quick links to Theory & Individual Topics */}
      <section className="rounded-2xl border border-border-hairline bg-surface p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="space-y-1 max-w-xl">
          <h2 className="text-lg sm:text-xl font-bold text-ink">
            ¿Prefieres repasar una explicación antes de practicar?
          </h2>
          <p className="text-base text-ink-muted">
            Tienes resúmenes claros y ejemplos resueltos paso a paso para los cuatro temas.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTheory}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-hairline bg-surface px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:bg-surface-subtle cursor-pointer min-h-[50px] shrink-0"
        >
          <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
          Ver resúmenes y ejemplos
        </button>
      </section>
    </div>
  );
}
