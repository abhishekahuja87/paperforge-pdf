import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, MonitorPlay } from 'lucide-react';
import { ChoiceButtons } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { MakerPreview, actionButton } from '../../common/MakerPreview';
import { optionsColumn } from '../../common/MakerColumns';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { panelMain } from '../devtools/DevLayout';
import { EQUIPMENT, EXERCISES, imageUrl } from '../../../lib/fitness/exercises';
import { PLAN_STORAGE_KEY, newKey, todayIso, type WorkoutItem, type WorkoutPlan } from '../../../lib/fitness/workout';
import { KINDS, WEEKLY_PLANS, dayMinutes, type Move, type PlanDay, type PlanKind, type WeeklyPlan } from '../../../lib/fitness/weeklyPlans';

const BY_ID = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));
const EQUIPMENT_LABEL = new Map(EQUIPMENT.map((entry) => [entry.id, entry.label]));

const nameOf = (id: string): string => BY_ID.get(id)?.name ?? id;

const toItems = (moves: Move[]): WorkoutItem[] => moves.map(([id, note]) => ({ key: newKey(), exerciseId: id, name: nameOf(id), detail: note }));

/** The Workout Planner's plan for one day, so the day can be shown on a screen there. */
const dayToPlan = (plan: WeeklyPlan, day: PlanDay): WorkoutPlan => ({
  title: `${plan.name}, ${day.title}`,
  place: '',
  date: todayIso(),
  blocks: { warmup: toItems(day.warmup), main: toItems(day.main), cooldown: toItems(day.cooldown) },
});

const dayToText = (plan: WeeklyPlan, day: PlanDay): string => {
  const part = (label: string, moves: Move[]) => `${label}\n${moves.map(([id, note]) => `- ${nameOf(id)}: ${note}`).join('\n')}`;
  return [`${plan.name}: ${day.title}`, day.focus, '', part('Warm-up', day.warmup), '', part('Main', day.main), '', part('Cool-down', day.cooldown)].join('\n');
};

const planToText = (plan: WeeklyPlan): string => `${plan.name}\n${plan.schedule}\n\n${plan.plan.map((day) => dayToText(plan, day)).join('\n\n')}`;

const MoveRow: React.FC<{ move: Move }> = ({ move: [id, note] }) => {
  const exercise = BY_ID.get(id);
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-lg bg-slate-100">
        <img src={imageUrl(id, 1)} alt="" width={72} height={48} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-tight text-slate-900">{nameOf(id)}</span>
        <span className="block text-xs text-slate-600">
          {exercise && exercise.group !== 'yoga' && exercise.group !== 'stretching' ? `${EQUIPMENT_LABEL.get(exercise.equipment) ?? ''} · ` : ''}{exercise?.muscles.join(', ')}
        </span>
      </span>
      <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">{note}</span>
    </li>
  );
};

const Part: React.FC<{ label: string; moves: Move[] }> = ({ label, moves }) => (
  <div>
    <p className="mt-3 text-xs font-semibold text-slate-700">{label}</p>
    <ul className="divide-y divide-slate-100">{moves.map((move, index) => <MoveRow key={`${move[0]}-${index}`} move={move} />)}</ul>
  </div>
);

export const WeeklyWorkoutPlans: React.FC = () => {
  const navigate = useNavigate();
  const [kind, setKind] = useState<PlanKind>('gym');
  const [days, setDays] = useState<3 | 4 | 5>(3);
  const [notice, setNotice] = useState('');
  const plan = useMemo(() => WEEKLY_PLANS.find((entry) => entry.kind === kind && entry.days === days) ?? WEEKLY_PLANS[0], [kind, days]);
  const kindInfo = KINDS.find((entry) => entry.id === kind);

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice('Could not copy here. Select the text and copy it by hand.');
    }
  };
  const show = (day: PlanDay) => {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(dayToPlan(plan, day)));
    } catch {
      setNotice('Your browser would not save the plan, so it cannot be opened in the planner here.');
      return;
    }
    navigate('/big-screen-timer#workout');
  };

  const [dayIndex, setDayIndex] = useState(0);
  const day = plan.plan[Math.min(dayIndex, plan.plan.length - 1)] ?? plan.plan[0]!;
  const starters = WEEKLY_PLANS.map((entry) => ({ id: `${entry.kind}-${entry.days}`, label: `${KINDS.find((k) => k.id === entry.kind)?.label}, ${entry.days} days a week`, hint: entry.blurb }));
  const choose = (nextKind: PlanKind, nextDays: 3 | 4 | 5) => { setKind(nextKind); setDays(nextDays); setDayIndex(0); setNotice(''); };
  const pick = (id: string) => { const [k, d] = id.split('-'); choose(k as PlanKind, Number(d) as 3 | 4 | 5); };
  const title = plan.name[0]!.toUpperCase() + plan.name.slice(1);

  return (
    <section className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className={`order-2 lg:order-1 ${optionsColumn}`}>
          <MakerSection step={1} title="Quick start: pick a plan" summary={starterSummary(starters, `${kind}-${days}`)} openAlways openOnDesktop rememberAs="weekly-start">
            <StarterChoices starters={starters} active={`${kind}-${days}`} onPick={pick} />
          </MakerSection>
          <MakerSection step={2} title="The week" summary={`${plan.plan.length} days · ${plan.schedule}`} openAlways openOnDesktop rememberAs="weekly-days">
            <p className="text-sm font-bold text-slate-900">{title}</p>
            <p className="mt-1 text-xs text-slate-700">{plan.blurb}</p>
            <p className="mt-1 text-xs text-slate-600"><span className="font-semibold">Train on:</span> {plan.schedule} <span className="font-semibold">Needs:</span> {kindInfo?.blurb}</p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2">
              {plan.plan.map((entry, index) => (
                <li key={entry.title}>
                  <button type="button" aria-pressed={entry === day} onClick={() => setDayIndex(index)} className={`h-full w-full rounded-lg border p-3 text-left ${entry === day ? 'border-orange-700 bg-orange-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                    <span className="block text-sm font-bold text-slate-900">{entry.title}</span>
                    <span className="block text-xs text-slate-600">{entry.focus} · about {dayMinutes(entry, kind)} min</span>
                  </button>
                </li>
              ))}
            </ol>
          </MakerSection>
          <MakerSection step={3} title="Type and days" summary={`${kindInfo?.label} · ${days} days a week`} openOnDesktop rememberAs="weekly-kind">
            <div className="space-y-3">
              <ChoiceButtons label="Type of plan" value={kind} onChange={(v) => choose(v as PlanKind, days)} options={KINDS.map((entry) => ({ value: entry.id, label: entry.label }))} />
              <ChoiceButtons label="Days per week" value={String(days)} onChange={(v) => choose(kind, Number(v) as 3 | 4 | 5)} options={[3, 4, 5].map((count) => ({ value: String(count), label: `${count} days a week` }))} />
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            'The plans never change, so you can follow the same week after week.',
            'Show this day on a screen opens the Workout Planner with the day filled in. It replaces the plan saved there.',
            'Start light, keep good form, stop if anything hurts and check with a doctor first if you have a health condition.',
            'The home plans use body weight and a pair of dumbbells, so a few moves such as calf raises and curls need them.',
          ]} />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <MakerPreview
            size={`${day.title} · about ${dayMinutes(day, kind)} min`}
            actions={<button type="button" onClick={() => show(day)} className={panelMain}><MonitorPlay className="h-4 w-4" aria-hidden="true" />Show this day on a screen</button>}
            extras={<>
              <button type="button" onClick={() => void copy(dayToText(plan, day), `Copied ${day.title}.`)} className={actionButton}><Copy className="h-4 w-4" aria-hidden="true" />Copy this day</button>
              <button type="button" onClick={() => void copy(planToText(plan), 'Copied the whole week. Paste it into a chat or a note.')} className={actionButton}><Copy className="h-4 w-4" aria-hidden="true" />Copy the week</button>
            </>}
          >
            <p className="text-xs text-slate-600">{day.focus}</p>
            <div className="max-h-[calc(100vh-22rem)] overflow-y-auto">
              <Part label="Warm-up" moves={day.warmup} />
              <Part label="Main" moves={day.main} />
              <Part label="Cool-down" moves={day.cooldown} />
            </div>
            {notice && <p role="status" className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-800">{notice}</p>}
          </MakerPreview>
        </div>
      </div>
    </section>
  );
};

export default WeeklyWorkoutPlans;
