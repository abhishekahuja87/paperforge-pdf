import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fieldClass, NumberField } from '../../common/FieldKit';
import { LargeView } from '../../common/LargeView';
import { mediaSecond } from '../media/MediaLayout';
import { joinSummary } from '../../../lib/ui/summary';
import { MAX_DIGITS } from '../../../lib/omr/layout';
import type { Mark } from '../../../lib/omr/scan';
import type { Graded } from '../../../lib/omr/grade';
import { AnswerButtons, MarkedPicture, type Entry } from './SheetPictures';
import ui from '../../../locales/packs/omrgrader.ui.en.json';

const fill = (text: string, values: Record<string, string | number>) => Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, String(value)), text);
const turn = 'inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-40';

interface Props {
  entry: Entry; marks: Mark[]; roll: string; name: string | undefined; graded: Graded | null; answerKey: number[]; options: number;
  onRoll: (roll: string) => void; onFix: (question: number, value: number) => void; onRemove: () => void; onClose: () => void;
  /** Missing at the first or the last sheet. */
  onPrevious?: () => void; onNext?: () => void;
}

/** One marked sheet over the whole window, in the shared full screen view: Close, Previous and Next stay in the bar at the top. */
export const SheetView: React.FC<Props> = ({ entry, marks, roll, name, graded, answerKey, options, onRoll, onFix, onRemove, onClose, onPrevious, onNext }) => {
  const [question, setQuestion] = useState(1), at = Math.min(question, marks.length) - 1;
  return (
    <LargeView title={joinSummary(roll, name, graded && fill(ui.scoreLine, { score: graded.score, total: graded.total, percent: graded.percent }))} onClose={onClose}
      actions={<><button type="button" onClick={onPrevious} disabled={!onPrevious} aria-label={ui.previous} title={ui.previous} className={turn}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button><button type="button" onClick={onNext} disabled={!onNext} aria-label={ui.next} title={ui.next} className={turn}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button></>}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="space-y-3 rounded-xl bg-white p-4 lg:sticky lg:top-0">
          {name && <p className="text-sm font-bold text-slate-900">{name}</p>}
          <label className="block text-xs font-semibold text-slate-700">{ui.rollLabel}<input type="text" inputMode="numeric" maxLength={MAX_DIGITS} value={roll} onChange={(event) => onRoll(event.target.value)} className={fieldClass} /></label>
          {graded && <p className="text-xs text-slate-700">{fill(ui.countsLine, { right: graded.right, wrong: graded.wrong, blank: graded.blank, multiple: graded.multiple })}</p>}
          <div className="space-y-3 border-t border-slate-200 pt-3">
            <p className="text-xs font-semibold text-slate-700">{ui.tapToChange}</p>
            <NumberField label={ui.question} value={at + 1} min={1} max={marks.length} onChange={setQuestion} />
            <AnswerButtons label={fill(ui.answer, { n: at + 1 })} options={options} mark={marks[at]!} blank={ui.left} onPick={(value) => onFix(at, value)} />
          </div>
          <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">{graded ? ui.legend : ui.noKey}</p>
          <button type="button" onClick={onRemove} className={`${mediaSecond} w-full`}>{ui.removeSheet}</button>
        </div>
        <MarkedPicture entry={entry} verdict={graded?.verdict ?? null} answerKey={answerKey} marks={marks} label={fill(ui.sheetOf, { name: name || roll })} onTap={(q, o) => { setQuestion(q + 1); onFix(q, marks[q]!.chosen === o ? -1 : o); }} />
      </div>
    </LargeView>
  );
};
