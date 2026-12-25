import React, { useContext, useLayoutEffect } from 'react';
import { HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useToolContent } from '../../locales/contentLoader';
import { AccordionList } from './AccordionList';
import { FoldToggle } from './FoldToggle';
import { useGuideLook } from './GuideLookTrial';
import { GuideRegistryContext } from './guideRegistry';
import { useArticleSections } from './ToolArticle';
import { LinkedText } from './LinkedText';
import { linkPieces } from '../../lib/toolLinks';
import { useWidePageClass } from '../../lib/ui/pageWidth';

export interface GuideStep {
  title: string;
  description: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

interface ToolGuideProps {
  toolName: string;
  steps?: GuideStep[];
  faqs: GuideFaq[];
  appearance?: 'standard' | 'workshop';
  contentLanguage?: string;
}

export const ToolGuide: React.FC<ToolGuideProps> = ({
  toolName,
  steps = [],
  faqs,
  appearance = 'workshop',
  contentLanguage = 'en',
}) => {
  const widePage = useWidePageClass();
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const guideId = pathname.replace(/^\/|\/$/g, '');
  const { steps: localizedSteps } = useToolContent(guideId);
  const hasLocalizedSteps = localizedSteps !== undefined;
  const displayedSteps = localizedSteps
    ? localizedSteps.map((_, index) => ({
      title: t(`guideSteps.${guideId}.${index}.0`),
      description: t(`guideSteps.${guideId}.${index}.1`),
    }))
    : steps;
  const stepsLanguage = hasLocalizedSteps ? i18n.language : contentLanguage;
  const isWorkshop = appearance === 'workshop';
  const look = useGuideLook();
  const articleSections = useArticleSections(guideId);
  const { setGuideShowsArticle, wide: wideGuide = false, full: fullGuide = false } = useContext(GuideRegistryContext);
  // Other tools named in the text are linked once; the tool's own page is never linked to itself.
  const seen = new Set<string>();
  const showsArticle = isWorkshop && articleSections.length > 0;
  // Tell the layout this guide lists the written sections, so they are not shown a second time.
  useLayoutEffect(() => {
    setGuideShowsArticle(showsArticle);
    return () => setGuideShowsArticle(false);
  }, [showsArticle, setGuideShowsArticle]);
  if (isWorkshop) {
    const items = [
      ...articleSections.map((section) => ({
        key: `article-${section.heading}`,
        title: section.heading,
        level: 2 as const,
        children: <>{section.paragraphs.map((paragraph) => <p key={paragraph}><LinkedText pieces={linkPieces(paragraph, { auto: true, seen, exclude: pathname })} /></p>)}</>,
      })),
      ...faqs.map((faq) => ({
        key: `faq-${faq.question}`,
        title: faq.question,
        level: 3 as const,
        children: <p><LinkedText pieces={linkPieces(faq.answer, { auto: true, seen, exclude: pathname })} /></p>,
      })),
    ];
    const articleItems = items.filter((item) => item.level === 2);
    const questionItems = items.filter((item) => item.level === 3);
    // One column: steps (three across when wide, four steps in one row on a wide page), then the accordion, then the privacy note.
    return (
      <div className={`@container mx-auto w-full ${fullGuide ? 'max-w-[96vw]' : wideGuide ? widePage : 'max-w-3xl'}`}>
        <div className="space-y-5">
          {displayedSteps.length > 0 && (
            <section aria-label={t('howToUse')} className="space-y-2">
              <h2 className="px-1 text-lg font-bold tracking-tight text-stone-900">{t('howToUse')}</h2>
              {look === 'surface' ? (
                // B: the steps share one white card, split by thin lines instead of four separate boxes.
                <ol lang={stepsLanguage} className={`grid divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white @xl:grid-cols-3 @xl:divide-x @xl:divide-y-0 ${displayedSteps.length === 4 ? "@3xl:grid-cols-4" : ""}`}>
                  {displayedSteps.map((step, index) => (
                    <li key={step.title} className="p-5">
                      <p className="flex items-center gap-2.5 text-sm font-extrabold text-stone-900"><span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-800">{index + 1}</span>{step.title}</p>
                      <p className="mt-2 text-[13px] leading-6 text-stone-600">{step.description}</p>
                    </li>
                  ))}
                </ol>
              ) : look === 'stepper' ? (
                // C: a step line: orange numbers joined by a thin line across the top, no boxes, on the page background.
                <ol lang={stepsLanguage} className={`grid gap-6 @xl:grid-cols-3 @xl:gap-5 ${displayedSteps.length === 4 ? "@3xl:grid-cols-4" : ""}`}>
                  {displayedSteps.map((step, index) => (
                    <li key={step.title} className="relative">
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-700 text-sm font-bold text-white">{index + 1}</span>
                        {index < displayedSteps.length - 1 && <span aria-hidden="true" className="hidden h-px flex-1 bg-orange-200 @xl:block" />}
                      </div>
                      <p className="mt-3 text-sm font-extrabold text-stone-900">{step.title}</p>
                      <p className="mt-1 text-[13px] leading-6 text-stone-600">{step.description}</p>
                    </li>
                  ))}
                </ol>
              ) : (
              <ol lang={stepsLanguage} className={`grid gap-3 @xl:grid-cols-3 ${displayedSteps.length === 4 ? "@3xl:grid-cols-4" : ""}`}>
                {displayedSteps.map((step, index) => (
                  // The number and title share the top line; the description runs below from the card's left edge, under the
                  // number, so narrow cards are not indented by the number's width (25 Dec).
                  <li key={step.title} className="rounded-xl border border-stone-200 bg-white p-4">
                    <p className="flex items-start gap-2.5 text-sm font-extrabold text-stone-900">
                      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">{index + 1}</span>
                      <span className="pt-0.5">{step.title}</span>
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{step.description}</p>
                  </li>
                ))}
              </ol>
              )}
            </section>
          )}
          {look === 'stepper' && items.length > 0 && (
            <>
              {articleItems.length > 0 && (
                <section aria-label={t('guideAndQuestions', { defaultValue: 'About this tool and questions' })} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="px-1 text-lg font-bold tracking-tight text-stone-900">{t('aboutThisTool', { defaultValue: 'About this tool' })}</h2>
                    <FoldToggle />
                  </div>
                  <AccordionList items={articleItems} lang={contentLanguage} columns={wideGuide} />
                </section>
              )}
              {questionItems.length > 0 && (
                <section aria-label={t('commonQuestions', { defaultValue: 'Common questions' })} className="space-y-2">
                  <h2 className="px-1 text-lg font-bold tracking-tight text-stone-900">{t('commonQuestions', { defaultValue: 'Common questions' })}</h2>
                  <AccordionList items={questionItems} lang={contentLanguage} surface />
                </section>
              )}
            </>
          )}
          {look !== 'stepper' && items.length > 0 && (
            <section aria-label={t('guideAndQuestions', { defaultValue: 'About this tool and questions' })} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="px-1 text-lg font-bold tracking-tight text-stone-900">{t('guideAndQuestions', { defaultValue: 'About this tool and questions' })}</h2>
                <FoldToggle />
              </div>
              <AccordionList items={items} lang={contentLanguage} columns={wideGuide} surface={look === 'surface'} />
            </section>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className={`space-y-6 ${isWorkshop ? '' : 'border-t border-slate-200 pt-6'}`}>
      {/* 3-Step Instructional Guide */}
      <section className="space-y-3">
        <h2 className={`text-sm font-bold uppercase tracking-wider ${isWorkshop ? 'text-stone-700' : 'text-slate-700'}`}>
          {t('howToUse')} {toolName}
        </h2>
        <div lang={stepsLanguage} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {displayedSteps.map((step, idx) => (
            <div
              key={idx}
              className={`space-y-1 rounded-xl border p-3.5 ${isWorkshop ? 'border-stone-200 bg-[var(--theme-surface)]' : 'border-slate-200/80 bg-slate-50'}`}
            >
              <div className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${isWorkshop ? 'bg-orange-100 text-orange-800' : 'bg-indigo-100 text-indigo-700'}`}>
                {idx + 1}
              </div>
              <h3 className={`pt-1 text-sm font-semibold ${isWorkshop ? 'text-stone-900' : 'text-slate-900'}`}>{step.title}</h3>
              <p className={`text-xs leading-relaxed ${isWorkshop ? 'text-stone-600' : 'text-slate-600'}`}>{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="space-y-3">
        <div className="flex items-center space-x-1.5">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <h2 className={`text-sm font-bold ${isWorkshop ? 'text-stone-800' : 'text-slate-800'}`}>Frequently Asked Questions</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className={`space-y-1 rounded-xl border p-3.5 shadow-2xs ${isWorkshop ? 'border-stone-200 bg-[var(--theme-surface)]' : 'border-slate-200 bg-white'}`}
            >
              <h3 className={`text-sm font-semibold ${isWorkshop ? 'text-stone-800' : 'text-slate-800'}`}>{faq.question}</h3>
              <p className={`text-xs leading-relaxed ${isWorkshop ? 'text-stone-600' : 'text-slate-600'}`}>{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};