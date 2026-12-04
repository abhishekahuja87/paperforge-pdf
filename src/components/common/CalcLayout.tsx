import React from 'react';
import { CalcFooter } from './CalcKit';
import { KEPT_NOTE } from './KeptTool';
import { MakerSection } from './MakerSection';
import { ToolNotes } from './ToolNotes';
import { DevLayout, ResultPanel } from '../tools/devtools/DevLayout';

export interface CalcStep {
  title: string;
  /** What the step holds, shown while it is closed (on a phone). */
  summary: string;
  children: React.ReactNode;
  /** Optional extras stay closed on every screen; everything else is open on a laptop. */
  closed?: boolean;
}

interface Props {
  /** Short name used to remember which steps were opened, for example "sip". */
  id: string;
  inputsTitle?: string;
  inputsSummary: string;
  inputs: React.ReactNode;
  /** More numbered steps after the inputs: tables, optional extras. Leave out the ones that have nothing to show. */
  steps?: (CalcStep | false | null | undefined)[];
  /** Small print for Good to know, at the end of the steps. */
  notes?: React.ReactNode[];
  /** The Clear saved button from `withKept(..., { inPanel: true })`, for calculators that keep what was typed. */
  clearSaved?: React.ReactNode;
  /** The figures (or the line that says what to enter), at the top of the panel. */
  result: React.ReactNode;
  /** Copy summary and Print, under the figures. */
  actions?: React.ReactNode;
  /** The figures and the full table, for Full screen. */
  large?: React.ReactNode;
  largeTitle?: string;
}

/**
 * The page of a money calculator, the same layout as the EMI calculator and the developer tools: numbered steps on the
 * left (the inputs open everywhere; the rest open on a laptop and closed with a summary on a phone), Good to know at the
 * end, and on the right a sticky Live result panel with the figures, Copy and Print, Clear saved and the estimate line.
 * On a phone the inputs come first and the result follows the steps.
 */
export const CalcLayout: React.FC<Props> = ({ id, inputsTitle = 'Your numbers', inputsSummary, inputs, steps = [], notes = [], clearSaved, result, actions, large, largeTitle }) => {
  const shown = steps.filter((step): step is CalcStep => Boolean(step));
  return (
    <DevLayout
      options={(
        <>
          <MakerSection step={1} title={inputsTitle} summary={inputsSummary} openAlways openOnDesktop rememberAs={`${id}-inputs`}>{inputs}</MakerSection>
          {shown.map((step, index) => (
            <MakerSection key={step.title} step={index + 2} title={step.title} summary={step.summary} openOnDesktop={!step.closed} rememberAs={`${id}-${index + 2}`}>{step.children}</MakerSection>
          ))}
          <ToolNotes folded items={[...notes, clearSaved ? KEPT_NOTE : null]} />
        </>
      )}
      panel={(
        <ResultPanel
          large={large ? <div className="rounded-xl bg-white p-3">{large}</div> : undefined}
          largeTitle={largeTitle}
          actions={actions}
          extras={<>{clearSaved && <div className="flex flex-wrap gap-2 print:hidden">{clearSaved}</div>}<CalcFooter /></>}
        >
          {result}
        </ResultPanel>
      )}
    />
  );
};

export default CalcLayout;
