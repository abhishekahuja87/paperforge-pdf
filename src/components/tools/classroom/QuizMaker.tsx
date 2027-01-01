import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardPaste, Copy, Download, FileUp, ListPlus, Play, Plus, Trash2 } from 'lucide-react';
import { MakerSection } from '../../common/MakerSection';
import { ToolNotes } from '../../common/ToolNotes';
import { saveBlob } from '../../../lib/images/canvas';
import { THEME_STYLES } from '../../../lib/screens/themes';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ScreenLayout, ScreenPanel, ShowButton } from '../screens/ScreenLayout';
import {
  DEFAULT_QUIZ_SHOW, MODES, blankQuestion, buildQuizSlides, clampSeconds, emptyQuiz, formatDuration, newKey, parseQuizText, prepareQuiz, quizIssues, quizToText, readQuiz,
  totalSeconds, trueFalseQuestion, withoutImages, type Quiz, type QuizMode, type QuizQuestion, type QuizShow,
} from '../../../lib/classroom/quiz';
import { ThemePicker } from '../shared/ThemePicker';
import { QuizPlayer } from './QuizPlayer';
import { QuizQuestionEditor } from './QuizQuestionEditor';
import { StarterChoices, starterSummary } from '../../common/StarterChoices';
import SAMPLES from '../../../locales/packs/quizsamples.en.json';
import ui from '../../../locales/packs/quizmaker.ui.en.json';

const STORAGE_KEY = 'mdu-quiz-v1';
const FIELD = 'min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100';
const LABEL = 'block space-y-1 text-xs font-bold text-stone-700';
const ORANGE = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500';
const OUTLINE = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-orange-300 bg-white px-4 py-2 text-sm font-bold text-orange-800 hover:bg-orange-50 disabled:opacity-50';

const SHOW_LABELS: Array<[Exclude<keyof QuizShow, 'theme'>, string]> = [
  ['title', 'Quiz name'], ['subject', 'Subject or class'], ['date', 'Date'], ['number', 'Question number'], ['timer', 'Countdown timer'], ['explanation', 'Explanations'],
];

/** The ready quizzes of the Quick start. The first one is what a new visitor sees. */
const sampleQuiz = (id: string): Quiz => {
  const sample = SAMPLES.find((entry) => entry.id === id) ?? SAMPLES[0]!;
  return { ...emptyQuiz(), title: sample.title, subject: sample.subject, questions: sample.questions.map((entry) => ({ key: newKey(), text: entry.text, correct: entry.correct, explanation: entry.explanation, options: entry.options.map((text) => ({ key: newKey(), text })) })) };
};
const sampleOf = (quiz: Quiz): string => SAMPLES.find((sample) => sample.questions.length === quiz.questions.length && sample.questions.every((entry, index) => entry.text === quiz.questions[index]?.text))?.id ?? '';

function loadQuiz(): Quiz {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    // A first visit opens on the sample quiz, so Start works at once.
    return (raw ? readQuiz(JSON.parse(raw)) : null) ?? sampleQuiz('maths');
  } catch {
    return emptyQuiz();
  }
}

const LETTERS = 'ABCDEFGHIJ';

/** A small still picture of one question as the class will see it, for the preview panel. */
const QuizPreview: React.FC<{ quiz: Quiz; index: number; show: QuizShow }> = ({ quiz, index, show }) => {
  const style = THEME_STYLES[show.theme];
  const question = quiz.questions[index];
  if (!question) return <div className={`flex h-full items-center justify-center p-4 text-center text-xs ${style.surface}`}><span className="opacity-80">Add a question to see the quiz.</span></div>;
  const heading = [show.title ? quiz.title.trim() : '', show.subject ? quiz.subject.trim() : ''].filter(Boolean).join(' · ');
  return (
    <div className={`flex h-full flex-col gap-[1.6cqw] p-[3.5cqw] ${style.surface}`}>
      <div className={`flex items-baseline justify-between gap-[2cqw] ${style.muted}`} style={{ fontSize: '2.4cqw' }}>
        <span className="truncate">{heading}</span>
        {show.number && <span className="shrink-0 font-bold">Question {index + 1} of {quiz.questions.length}</span>}
      </div>
      <p className="font-black leading-tight" style={{ fontSize: '4.6cqw' }}>{question.text.trim() || 'Your question'}</p>
      {question.image && <img src={question.image} alt="" className="max-h-[18cqw] self-start rounded object-contain" />}
      <ul className={`mt-auto grid gap-[1.2cqw] ${question.options.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {question.options.map((option, optionIndex) => (
          <li key={option.key} className={`flex items-center gap-[1.5cqw] truncate rounded-[1cqw] border px-[1.6cqw] py-[1cqw] ${style.card}`} style={{ fontSize: '3cqw' }}>
            <span className={`font-black ${style.accent}`}>{LETTERS[optionIndex]}</span>
            <span className="truncate">{option.text.trim() || (option.image ? 'Picture' : '…')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const QuizMaker: React.FC = () => {
  const [quiz, setQuiz] = useState<Quiz>(loadQuiz);
  const [previous, setPrevious] = useState<Quiz | null>(null);
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState<QuizMode>('learn');
  const [show, setShow] = useState<QuizShow>(DEFAULT_QUIZ_SHOW);
  const [seconds, setSeconds] = useState(20);
  const [reveal, setReveal] = useState(8);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [blankCount, setBlankCount] = useState(5);
  const [blankType, setBlankType] = useState<'mcq' | 'tf'>('mcq');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const [playQuiz, setPlayQuiz] = useState<Quiz | null>(null);
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const questionsRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  // On a phone the questions are below the buttons, so bring them into view to show what was added.
  const showQuestions = () => { window.setTimeout(() => questionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(quiz));
    } catch {
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutImages(quiz))); } catch { /* the quiz still works without saving */ }
    }
  }, [quiz]);

  const timing = useMemo(() => ({ seconds: clampSeconds(seconds, 3, 600, 20), reveal: clampSeconds(reveal, 1, 120, 8) }), [seconds, reveal]);
  const issues = useMemo(() => quizIssues(quiz), [quiz]);
  const count = quiz.questions.length;
  const hasPictures = quiz.questions.some((question) => question.image || question.options.some((option) => option.image));
  const close = useCallback(() => setPlayQuiz(null), []);

  const change = (next: Quiz, message: string) => { setPrevious(quiz); setQuiz(next); setNotice(message); };
  const setQuestion = (key: string, question: QuizQuestion) => setQuiz((current) => ({ ...current, questions: current.questions.map((entry) => (entry.key === key ? question : entry)) }));
  const moveQuestion = (index: number, by: -1 | 1) => {
    const target = index + by;
    if (target < 0 || target >= quiz.questions.length) return;
    const next = [...quiz.questions];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    setQuiz({ ...quiz, questions: next });
  };
  const copyQuestion = (index: number) => {
    const source = quiz.questions[index];
    if (!source) return;
    const copy: QuizQuestion = { ...source, key: newKey(), options: source.options.map((option) => ({ ...option, key: newKey() })) };
    const next = [...quiz.questions];
    next.splice(index + 1, 0, copy);
    setQuiz({ ...quiz, questions: next });
    setFreshKey(copy.key);
  };
  const addQuestion = (type: 'mcq' | 'tf') => {
    const question = type === 'tf' ? trueFalseQuestion() : blankQuestion(4);
    setQuiz({ ...quiz, questions: [...quiz.questions, question] });
    setFreshKey(question.key);
  };
  const addBlank = () => {
    const total = clampSeconds(blankCount, 1, 100, 5);
    const made = Array.from({ length: total }, () => (blankType === 'tf' ? trueFalseQuestion() : blankQuestion(4)));
    change({ ...quiz, questions: [...quiz.questions, ...made] }, `Added ${total} empty ${total === 1 ? 'question' : 'questions'}. Fill them in below.`);
    setFreshKey(made[0]?.key ?? null);
    showQuestions();
  };
  const activeSample = sampleOf(quiz);
  const loadSample = (id: string) => { change({ ...sampleQuiz(id), date: quiz.date }, 'The ready quiz is loaded. Change anything below.'); setShown(0); };
  const importPasted = () => {
    const found = parseQuizText(pasted);
    if (found.length === 0) { setNotice('No questions found. Start each question with a number, add options A) B) C) D), then a line like Answer: B.'); return; }
    change({ ...quiz, questions: [...quiz.questions, ...found] }, `Added ${found.length} ${found.length === 1 ? 'question' : 'questions'} from your text. Check the correct answers.`);
    setPasted('');
    setPasteOpen(false);
    showQuestions();
  };
  const clearAll = () => change({ ...quiz, questions: [] }, 'Cleared all questions.');
  const undo = () => { if (previous) setQuiz(previous); setPrevious(null); setNotice('Undone.'); };

  const copy = async (part: 'paper' | 'key') => {
    try {
      await navigator.clipboard.writeText(quizToText(quiz, part));
      setNotice(part === 'paper' ? 'Copied the question paper. Paste it into a document.' : 'Copied the answer key. Paste it into a document.');
    } catch {
      setNotice('Could not copy here. Try again after tapping the page.');
    }
  };
  const saveFile = () => {
    saveBlob(new Blob([JSON.stringify(quiz)], { type: 'application/json' }), `${(quiz.title.trim() || 'quiz').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.quiz.json`);
    setNotice('Saved a quiz file to your downloads. Open it later with "Open a quiz file".');
  };
  const openFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const opened = readQuiz(JSON.parse(await file.text()));
      if (!opened || opened.questions.length === 0) { setNotice('That file is not a quiz saved from this tool.'); return; }
      change(opened, `Opened ${opened.questions.length} ${opened.questions.length === 1 ? 'question' : 'questions'}.`);
    } catch {
      setNotice('That file could not be read as a quiz.');
    }
    if (fileInput.current) fileInput.current.value = '';
  };
  const start = () => setPlayQuiz(prepareQuiz(quiz, { shuffleQuestions, shuffleOptions }));

  const auto = mode !== 'learn';
  const length = auto ? formatDuration(totalSeconds(buildQuizSlides(quiz, mode, timing))) : '';

  const shownIndex = Math.min(shown, Math.max(0, count - 1));
  const label = `Start ${mode === 'learn' ? 'learning' : mode === 'mock' ? 'mock exam' : 'exam'}`;

  return (
    <>
      <ScreenLayout
        options={<>
          <MakerSection step={1} title="Quick start: your quiz" summary={activeSample ? starterSummary(SAMPLES, activeSample) : [quiz.title.trim(), quiz.subject.trim()].filter(Boolean).join(' · ') || 'Name your quiz'} openAlways openOnDesktop rememberAs="quiz-start">
            <div className="space-y-4">
              <StarterChoices starters={SAMPLES} active={activeSample} onPick={loadSample} ownHint="Your own quiz. Pick a ready one to see how it works; Undo brings yours back." />
              <div className="grid gap-3 sm:grid-cols-3">
                <label className={LABEL}>{ui.quizName}<input type="text" value={quiz.title} onChange={(event) => setQuiz({ ...quiz, title: event.target.value })} className={FIELD} /></label>
                <label className={LABEL}>{ui.subjectOrClassOptional}<input type="text" value={quiz.subject} onChange={(event) => setQuiz({ ...quiz, subject: event.target.value })} placeholder={ui.forExampleMathsClass6} className={FIELD} /></label>
                <label className={LABEL}>{ui.date}<input type="date" value={quiz.date} onChange={(event) => setQuiz({ ...quiz, date: event.target.value })} className={FIELD} /></label>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-stone-500">{ui.everyQuestionHas2To}</p>
                <div className="flex flex-wrap items-end gap-2">
                  <label className={LABEL}>{ui.howManyQuestions}<input type="number" inputMode="numeric" min={1} max={100} value={blankCount} onChange={(event) => setBlankCount(Number(event.target.value))} className={`${FIELD} w-28`} /></label>
                  <label className={LABEL}>Type
                    <select value={blankType} onChange={(event) => setBlankType(event.target.value === 'tf' ? 'tf' : 'mcq')} className={`${FIELD} w-48`}>
                      <option value="mcq">{ui.multipleChoice4Options}</option>
                      <option value="tf">{ui.trueOrFalse}</option>
                    </select>
                  </label>
                  <button type="button" onClick={addBlank} className={ORANGE}><ListPlus className="h-4 w-4" aria-hidden="true" />{ui.createQuestions}</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setPasteOpen(!pasteOpen)} aria-expanded={pasteOpen} className={OUTLINE}><ClipboardPaste className="h-4 w-4" aria-hidden="true" />{ui.pasteQuestionsFromADocument}</button>
                  <button type="button" onClick={() => fileInput.current?.click()} className={OUTLINE}><FileUp className="h-4 w-4" aria-hidden="true" />{ui.openAQuizFile}</button>
                  <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => void openFile(event.target.files?.[0])} />
                </div>
                {pasteOpen && (
                  <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <label className={LABEL}>Paste your questions
                      <textarea rows={8} value={pasted} onChange={(event) => setPasted(event.target.value)} placeholder={'1. What is 2 + 3?\nA) 4\nB) 5\nC) 6\nAnswer: B\nExplanation: Two plus three is five.\n\n2. Which is a fruit?\nA) Car\nB) Apple\nAnswer: B'} className={`${FIELD} font-mono text-xs`} />
                    </label>
                    <button type="button" onClick={importPasted} disabled={pasted.trim() === ''} className={ORANGE}>{ui.addTheseQuestions}</button>
                  </div>
                )}
              </div>
              {notice && (
                <p role="status" className="flex flex-wrap items-center gap-3 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-900">
                  {notice}
                  {previous && <button type="button" onClick={undo} className="underline">{ui.undo}</button>}
                </p>
              )}
            </div>
          </MakerSection>

          <div ref={questionsRef} className="scroll-mt-[69px]">
            <MakerSection step={2} title={ui.questions} summary={`${count} ${count === 1 ? 'question' : 'questions'}`} openOnDesktop rememberAs="quiz-questions">
              <div className="space-y-2" aria-label={ui.questions}>
                {count > 0 && <div className="flex justify-end"><button type="button" onClick={clearAll} className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 underline"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" />{ui.clearAll}</button></div>}
                {count === 0 ? (
                  <p className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">{ui.noQuestionsYetUseA}</p>
                ) : (
                  <ol className="space-y-2">
                    {quiz.questions.map((question, index) => (
                      <QuizQuestionEditor
                        key={question.key}
                        question={question}
                        index={index}
                        count={count}
                        startOpen={question.key === freshKey}
                        onChange={(next) => { setQuestion(question.key, next); setShown(index); }}
                        onMove={(by) => moveQuestion(index, by)}
                        onCopy={() => copyQuestion(index)}
                        onRemove={() => change({ ...quiz, questions: quiz.questions.filter((entry) => entry.key !== question.key) }, `Removed question ${index + 1}.`)}
                      />
                    ))}
                  </ol>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => addQuestion('mcq')} className={OUTLINE}><Plus className="h-4 w-4" aria-hidden="true" />{ui.addAQuestion}</button>
                  <button type="button" onClick={() => addQuestion('tf')} className={OUTLINE}><Plus className="h-4 w-4" aria-hidden="true" />{ui.addATrueOrFalse}</button>
                </div>
              </div>
            </MakerSection>
          </div>

          <MakerSection step={3} title={ui.howToPlay} summary={`${MODES.find((entry) => entry.id === mode)?.label ?? ''}${auto ? ` · ${timing.seconds} s a question` : ''}${shuffleQuestions ? ' · shuffled' : ''}`} openOnDesktop rememberAs="quiz-play">
            <div className="space-y-4">
              <div role="radiogroup" aria-label={ui.playMode} className="grid gap-2 sm:grid-cols-3">
                {MODES.map((entry) => (
                  <label key={entry.id} className={`cursor-pointer rounded-xl border p-3 transition ${mode === entry.id ? 'border-orange-700 bg-orange-50' : 'border-stone-200 bg-white hover:border-orange-300'}`}>
                    <input type="radio" name="quiz-mode" value={entry.id} checked={mode === entry.id} onChange={() => setMode(entry.id)} className="sr-only" />
                    <span className="block text-sm font-bold text-stone-900">{entry.label}</span>
                    <span className="mt-0.5 block text-xs leading-4 text-stone-600">{entry.blurb}</span>
                  </label>
                ))}
              </div>
              {auto && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={LABEL}>{ui.secondsForEachQuestion}<input type="number" inputMode="numeric" min={3} max={600} value={seconds} onChange={(event) => setSeconds(Number(event.target.value))} className={FIELD} /></label>
                  {mode === 'mock' && <label className={LABEL}>{ui.secondsToShowEachAnswer}<input type="number" inputMode="numeric" min={1} max={120} value={reveal} onChange={(event) => setReveal(Number(event.target.value))} className={FIELD} /></label>}
                </div>
              )}
              <div className="grid items-start gap-4 md:grid-cols-2">
                <div className="grid gap-x-4">
                  {SHOW_LABELS.map(([key, label]) => (
                    <label key={key} className="flex min-h-9 items-center gap-2 text-sm text-stone-800">
                      <input type="checkbox" checked={show[key]} onChange={(event) => setShow({ ...show, [key]: event.target.checked })} className="h-4 w-4 accent-orange-700" />
                      {label}
                    </label>
                  ))}
                  <label className="flex min-h-9 items-center gap-2 text-sm text-stone-800"><input type="checkbox" checked={shuffleQuestions} onChange={(event) => setShuffleQuestions(event.target.checked)} className="h-4 w-4 accent-orange-700" />{ui.shuffleTheQuestions}</label>
                  <label className="flex min-h-9 items-center gap-2 text-sm text-stone-800"><input type="checkbox" checked={shuffleOptions} onChange={(event) => setShuffleOptions(event.target.checked)} className="h-4 w-4 accent-orange-700" />{ui.shuffleTheOptions}</label>
                </div>
                <ThemePicker name="quiz-theme" value={show.theme} onChange={(theme) => setShow({ ...show, theme })} />
              </div>
            </div>
          </MakerSection>
          <ToolNotes folded items={[
            `Your quiz is saved only in this browser${hasPictures ? ' (if the browser is full, pictures may not be kept, so use Save quiz file)' : ''}. Use Save quiz file to keep a copy or move it to another computer.`,
            'The quiz fills the screen and tries to keep it awake; use the arrow keys, space bar or the buttons to move, pause and close.',
          ]} />
        </>}
        panel={(
          <ScreenPanel
            preview={<QuizPreview quiz={quiz} index={shownIndex} show={show} />}
            page={{ index: shownIndex, count, onChange: setShown }}
            summary={count === 0 ? 'Add some questions to start.' : `${count} ${count === 1 ? 'question' : 'questions'}${auto ? `, about ${length} on screen` : ', moves when you click'}.`}
            action={<ShowButton onClick={start} disabled={count === 0 || issues.length > 0} label={label} icon={<Play className="h-4 w-4" aria-hidden="true" />} />}
            extras={(
              <div className="space-y-2">
                {issues.length > 0 && count > 0 && (
                  <ul role="alert" className="list-disc space-y-0.5 rounded-lg bg-amber-50 px-6 py-2 text-xs text-amber-900">{issues.slice(0, 5).map((issue) => <li key={issue}>{issue}</li>)}{issues.length > 5 && <li>And {issues.length - 5} more.</li>}</ul>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void copy('paper')} disabled={count === 0} className={OUTLINE}><Copy className="h-4 w-4" aria-hidden="true" />{ui.copyQuestionPaper}</button>
                  <button type="button" onClick={() => void copy('key')} disabled={count === 0} className={OUTLINE}><Copy className="h-4 w-4" aria-hidden="true" />{ui.copyAnswerKey}</button>
                  <button type="button" onClick={saveFile} disabled={count === 0} className={OUTLINE}><Download className="h-4 w-4" aria-hidden="true" />{ui.saveQuizFile}</button>
                  <ConfirmButton label="Start a new quiz" onConfirm={() => { change(emptyQuiz(), 'Started a new quiz.'); setShown(0); }} disabled={count === 0 && !quiz.title.trim() && !quiz.subject.trim()} />
                </div>
              </div>
            )}
          />
        )}
      />

      {playQuiz && <QuizPlayer quiz={playQuiz} mode={mode} timing={timing} show={show} onClose={close} />}
    </>
  );
};

export default QuizMaker;
