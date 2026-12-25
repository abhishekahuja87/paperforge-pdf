import React, { useEffect, useRef, useState } from 'react';
import { AdBanner } from '../common/AdBanner';
import { PageMetadata } from '../common/PageMetadata';
import { ArrowLeft, Focus } from 'lucide-react';
import { ShareHeaderButtons, ShareMoreMenu, ShareTopLinks, ShareTrialSwitcher, useShareTrial } from '../common/ShareTrial';
import { Link, useLocation } from 'react-router-dom';
import { ToolArticle } from '../common/ToolArticle';
import { RelatedTools } from '../common/RelatedTools';
import { PinToolButton } from '../common/PinToolButton';
import { ADS_CONFIG } from '../../config/ads';
import { PromisePill } from '../common/PromisePill';
import { metaDescription, toolPageTitle } from '../../config/site';
import { buildToolJsonLd } from '../../lib/structuredData';
import { useTranslation } from 'react-i18next';
import { useFocusMode } from '../../lib/focusMode';
import { GuideRegistryContext } from '../common/guideRegistry';
import { hubForTool } from '../../lib/hubForTool';
import { ShareBarContext } from '../common/shareBarContext';
import { ShareToolBar } from '../common/ShareToolBar';
import { PINNED_PAGE, usePinnedPreview, useWidePageClass } from '../../lib/ui/pageWidth';

interface ToolLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  seoContent?: React.ReactNode;
  appearance?: 'standard' | 'workshop';
  wide?: boolean;
  /** Use nearly the whole window width for the page, with a little space each side. */
  full?: boolean;
  /** The guide, questions, article and related tools use the same wide width as the tool (planner pages for now). */
  wideGuide?: boolean;
  contentLanguage?: string;
  controlsLanguage?: string;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  title,
  subtitle,
  children,
  seoContent,
  appearance = 'workshop',
  wide = false,
  full = false,
  wideGuide = false,
  contentLanguage = 'en',
  controlsLanguage = 'en',
}) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isWorkshop = appearance === 'workshop';
  const widePage = useWidePageClass();
  const pinned = usePinnedPreview();
  const shareTrial = useShareTrial(pinned);
  const parent = hubForTool(pathname.replace(/^\/+|\/+$/g, ''));
  const { active: focusOn, setFocus, registerToolPage } = useFocusMode();
  const [guideShowsArticle, setGuideShowsArticle] = useState(false);
  const [hasLinkBar, setHasLinkBar] = useState(false);

  // Tell the focus mode this is a tool page, so only tool pages are ever put into focus.
  useEffect(() => {
    registerToolPage(true);
    return () => registerToolPage(false);
  }, [registerToolPage]);

  // "Collapse all / Expand all" covers every foldable section (article sections and questions) below the tool.
  const foldRef = useRef<HTMLDivElement>(null);
  const [folds, setFolds] = useState({ total: 0, open: 0 });
  useEffect(() => {
    const node = foldRef.current;
    if (!node) return undefined;
    const recount = () => {
      const all = node.querySelectorAll('details');
      setFolds({ total: all.length, open: node.querySelectorAll('details[open]').length });
    };
    recount();
    // "toggle" does not bubble, so listen while it travels down; new sections can appear after content loads.
    node.addEventListener('toggle', recount, true);
    const observer = new MutationObserver(recount);
    observer.observe(node, { childList: true, subtree: true });
    return () => {
      node.removeEventListener('toggle', recount, true);
      observer.disconnect();
    };
  }, [pathname, focusOn]);
  const allOpen = folds.total > 0 && folds.open >= folds.total;
  const toggleAll = () => {
    foldRef.current?.querySelectorAll('details').forEach((item) => { item.open = !allOpen; });
  };

  return (
    <div className={isWorkshop ? 'min-h-full bg-[var(--theme-background)] text-stone-900' : ''}>
      <div className={`mx-auto px-4 ${pinned ? PINNED_PAGE : ''} ${focusOn ? `${full ? 'max-w-[96vw]' : widePage} space-y-2.5 py-3 sm:py-4` : isWorkshop ? `${full ? 'max-w-[96vw]' : widePage} space-y-6 py-8 sm:py-8` : 'max-w-5xl space-y-8 py-8'}`}>
        <PageMetadata
          title={toolPageTitle(title)}
          description={metaDescription(subtitle)}
          jsonLd={buildToolJsonLd({ name: title, description: subtitle, path: pathname }, parent ? { name: parent.label, path: parent.path } : null)}
        />
        {focusOn ? (
          <h1 lang={contentLanguage} className="text-center text-lg font-black tracking-tight text-stone-900 sm:text-xl">{title}</h1>
        ) : isWorkshop ? (
          <header className={`mx-auto w-full space-y-2 ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'}`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Link to={parent?.path ?? '/'} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition hover:text-orange-800 print:hidden">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {parent ? parent.label : t('allTools')}
              </Link>
              <PromisePill toolId={pathname.replace(/^\/+|\/+$/g, '')} />
              {shareTrial === 'links' && <ShareTopLinks title={title} />}
            </div>
            {/* The title may shrink and wrap long words; when it and the buttons do not fit on one line (long titles on a
                phone), the buttons move below it instead of pushing past the screen edge. */}
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <h1 lang={contentLanguage} className="min-w-0 flex-[1_1_14rem] text-2xl font-black leading-tight tracking-[-0.03em] text-stone-900 [overflow-wrap:anywhere] sm:text-3xl">{title}</h1>
              <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
              <PinToolButton path={pathname} />
              {shareTrial === 'buttons' && <ShareHeaderButtons title={title} />}
              <button
                type="button"
                onClick={() => setFocus(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 print:hidden"
              >
                <Focus className="h-3.5 w-3.5" aria-hidden="true" />
                {t('focusMode', { defaultValue: 'Focus mode' })}
              </button>
              {shareTrial === 'menu' && <ShareMoreMenu title={title} />}
              </div>
            </div>
            <p lang={contentLanguage} className="max-w-3xl text-base leading-6 text-stone-600">{subtitle}</p>
          </header>
        ) : (
          <div className="space-y-2 text-center">
            {parent && <Link to={parent.path} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-800 print:hidden"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{parent.label}</Link>}
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
            <p className="mx-auto max-w-2xl text-base text-slate-500">{subtitle}</p>
          </div>
        )}


        {/* Main Tool Functional Area */}
        <div lang={controlsLanguage} className={isWorkshop ? `tool-workshop-controls mx-auto w-full ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'}` : 'w-full'}><ShareBarContext.Provider value={setHasLinkBar}>{children}</ShareBarContext.Provider></div>

        {!focusOn && !hasLinkBar && isWorkshop && shareTrial === 'today' && <div className={`mx-auto w-full ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'}`}><ShareToolBar title={title} /></div>}

        {/* Everything foldable sits in one accordion. A guide lists the written sections together with its
            questions; with no guide, the article shows on its own. */}
        {!focusOn && (
          <GuideRegistryContext.Provider value={{ guideShowsArticle, setGuideShowsArticle, folds: { total: folds.total, allOpen, toggleAll }, wide: wide && wideGuide, full: full && wideGuide }}>
            <div ref={foldRef} className="space-y-6">
              <ToolArticle id={pathname.replace(/^\/+|\/+$/g, '')} />
              {seoContent && (
                <div className={`w-full print:hidden ${isWorkshop ? '' : 'border-t border-slate-200 pt-4'}`}>
                  {seoContent}
                </div>
              )}
              <RelatedTools id={pathname.replace(/^\/+|\/+$/g, '')} />
            </div>
          </GuideRegistryContext.Provider>
        )}
        {!focusOn && !hasLinkBar && isWorkshop && shareTrial === 'end' && <ShareToolBar title={title} />}
        {import.meta.env.DEV && pinned && <ShareTrialSwitcher trial={shareTrial} />}

        {!focusOn && (
        <section
          aria-label={t('advertisements')}
          className="w-full max-w-4xl mx-auto py-4 print:hidden"
        >
          <p className="mb-2 text-center text-xs text-slate-500">
            {t('advertisements')}
          </p>
          <AdBanner slot={ADS_CONFIG.slots.toolBottomBanner} />
        </section>
        )}
      </div>
    </div>
  );
};

export default ToolLayout;