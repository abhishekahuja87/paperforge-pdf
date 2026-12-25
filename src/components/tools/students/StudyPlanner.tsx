import React, { useMemo, useState } from 'react';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import STARTERS from '../../../locales/packs/toolstarters.en.json';
import { CalcFooter, InputGrid, NumberField, ResultActions, Stat, StatGrid } from '../../common/CalcKit';
import { DateField } from '../../common/FieldKit';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { buildStudyPlan, planToText } from '../../../lib/students/planner';
import { todayInput } from '../../../lib/utilities/dates';
import { DevLayout, ResultPanel } from '../devtools/DevLayout';
import { RowButton, RowInput, nextRowId } from '../shared/rows';

interface Subject { id: string; name: string; examDate: string; hours: string }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const newSubject = (): Subject => ({ id: nextRowId(), name: '', examDate: '', hours: '' });
const hoursText = (value: number) => `${Math.round(value * 10) / 10}h`;
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Same layout as the GPA calculator: subjects and study time on the left, the plan on the right. */
export const StudyPlanner: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([newSubject(), newSubject()]);
  const [start, setStart] = useState(todayInput);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [perDay, setPerDay] = useState('3');
  const [revision, setRevision] = useState('1');
  const update = (id: string, patch: Partial<Subject>) => setSubjects((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const toggle = (day: number) => setWeekdays((list) => (list.includes(day) ? list.filter((item) => item !== day) : [...list, day]));

  const plan = useMemo(
    () => buildStudyPlan({
      subjects: subjects.map((item) => ({ name: item.name, examDate: item.examDate, hoursNeeded: Number(item.hours) })),
      startDate: start, studyWeekdays: weekdays, hoursPerDay: Number(perDay), revisionDays: Number(revision) || 0,
    }),
    [subjects, start, weekdays, perDay, revision],
  );
  const text = planToText(plan);

  const starters = STARTERS.study;
  const sameDays = (a: number[], b: number[]) => a.length === b.length && a.every((day) => b.includes(day));
  const activeStarter = starters.find((s) => sameDays(s.weekdays, weekdays) && s.perDay === perDay && s.revision === revision)?.id ?? '';
  const pickStarter = (id: string) => { const s = starters.find((item) => item.id === id); if (s) { setWeekdays([...s.weekdays]); setPerDay(s.perDay); setRevision(s.revision); } };
  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="Quick start" summary={starterSummary(starters, activeStarter)} openAlways openOnDesktop rememberAs="study-start">
          <StarterChoices starters={starters} active={activeStarter} onPick={pickStarter} />
        </MakerSection>
        <MakerSection step={2} title="Your subjects" summary={`${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`} openAlways openOnDesktop rememberAs="study-subjects">
          <p className="text-xs text-slate-600">Add each subject with its exam date and the hours of study it still needs. The plan fills your study days, giving the most time to whatever is most urgent.</p>
          <div className="mt-3 space-y-2">
            {subjects.map((item, index) => (
              <div key={item.id} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_8.5rem_4.5rem_auto]">
                <RowInput label={`Subject ${index + 1} name`} placeholder={`Subject ${index + 1}`} value={item.name} onChange={(event) => update(item.id, { name: event.target.value })} />
                <RowInput label={`Subject ${index + 1} exam date`} type="date" value={item.examDate} onChange={(event) => update(item.id, { examDate: event.target.value })} />
                <RowInput label={`Subject ${index + 1} hours needed`} inputMode="decimal" placeholder="Hours" value={item.hours} onChange={(event) => update(item.id, { hours: event.target.value })} />
                <RowButton label={`Remove subject ${index + 1}`} onClick={() => setSubjects((list) => (list.length > 1 ? list.filter((row) => row.id !== item.id) : list))}>Remove</RowButton>
              </div>
            ))}
          </div>
          <div className="mt-3"><RowButton onClick={() => setSubjects((list) => [...list, newSubject()])}>Add a subject</RowButton></div>
        </MakerSection>

        <MakerSection step={3} title="When you can study" summary={`${perDay}h a day · ${weekdays.length} days a week`} openOnDesktop rememberAs="study-time">
          <InputGrid>
            <DateField label="Start studying on" value={start} onChange={setStart} />
            <NumberField label="Hours you can study per day" value={perDay} onChange={setPerDay} step="0.5" />
            <NumberField label="Finish new material this many days before each exam" value={revision} onChange={setRevision} hint="The days left before the exam are for revision" />
          </InputGrid>
          <div className="mt-3" role="group" aria-label="Days you can study">
            <p className="text-xs font-semibold text-slate-700">Days you can study</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {DAYS.map((label, day) => (
                <button key={label} type="button" aria-pressed={weekdays.includes(day)} onClick={() => toggle(day)} className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ${weekdays.includes(day) ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>{label}</button>
              ))}
            </div>
          </div>
        </MakerSection>
        <ToolNotes folded items={['The plan is a starting point: it spreads hours evenly by urgency and does not know your lessons, breaks or how hard each topic is. Adjust it as you go, and keep the last days before each exam for revision and rest.']} />
      </>}
      panel={
        <ResultPanel title="Your plan" status={plan.days.length > 0 ? `${plan.days.length} study days` : undefined} extras={<CalcFooter />}>
          {plan.days.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-xs leading-relaxed text-slate-600">Add at least one subject with an exam date and the hours needed, and pick the days you can study, to see your plan.</p>
          ) : (
            <>
              <StatGrid>
                <Stat tone="strong" label="Hours planned" value={hoursText(plan.totalHours)} />
                <Stat label="Study days" value={String(plan.days.length)} />
                <Stat tone={plan.feasible ? 'good' : 'plain'} label="Does it fit?" value={plan.feasible ? 'Yes, every subject is covered' : 'Not fully'} />
              </StatGrid>
              {plan.shortfalls.length > 0 && (
                <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  Not enough days before the exam for: {plan.shortfalls.map((item) => `${item.subject} (${hoursText(item.missingHours)} short)`).join(', ')}. Add study days, raise your hours per day, or reduce the hours needed.
                </p>
              )}
              {/* The day list scrolls inside the panel, so a long plan does not push Copy and Print out of view. */}
              <div className="mt-4 max-h-[min(26rem,50vh)] overflow-auto rounded-lg border border-slate-100 lg:max-h-[calc(100vh-24rem)] print:max-h-none print:overflow-visible" tabIndex={0} aria-label="Day by day study plan">
                <table className="w-full min-w-[20rem] text-left text-sm">
                  <caption className="sr-only">Day by day study plan</caption>
                  <thead className="sticky top-0 bg-white"><tr className="border-b border-slate-200 text-xs text-slate-600"><th scope="col" className="px-2 py-2 pr-3">Day</th><th scope="col" className="px-2 py-2">Study</th></tr></thead>
                  <tbody>
                    {plan.days.map((day) => (
                      <tr key={day.date} className="border-b border-slate-100 align-top">
                        <th scope="row" className="whitespace-nowrap px-2 py-2 pr-3 font-semibold text-slate-800">{longDate(day.date)}</th>
                        <td className="px-2 py-2 text-slate-800">{day.slots.map((slot) => `${slot.subject} ${hoursText(slot.hours)}`).join(' · ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ResultActions summary={text} />
            </>
          )}
        </ResultPanel>
      }
    />
  );
};

export default StudyPlanner;
