import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageMetadata } from '../components/common/PageMetadata';
import { PromiseTags } from '../components/common/PromiseTags';
import { ToolIcon } from '../components/common/ToolIcon';
import { ART_TONE, TopicArt } from '../components/common/TopicArt';
import { HomeToolCard } from '../components/home/HomeVariantTools';
import { COLLECTIONS } from '../config/homeSections';
import { TOOLS, type ToolItem } from '../config/tools';
import { getTopics } from '../config/topics';
import { hubForTool } from '../lib/hubForTool';
import { getToolCopy } from '../lib/localizedTool';
import type { Hub } from '../content/hubs';
import { HUB_EXTRAS } from '../content/hubExtras';
import { HUB_FAQS } from '../content/hubFaqs';
import { LinkedText } from '../components/common/LinkedText';
import { linkPieces } from '../lib/toolLinks';
import { hubGuides } from '../content/hubGuides';
import { HERO_TILES } from '../config/heroTiles';
import { HOME_COLLECTION_CARD, HOME_COLLECTION_SOLID, getNewToolIds } from '../lib/homePageVariants';
import { WIDE_PAGE } from '../lib/ui/pageWidth';

const BY_ID = new Map(TOOLS.map((tool) => [tool.id, tool]));

/** The tools of one collection, in the order the home page lists them. */
export const hubTools = (hub: Hub): ToolItem[] => (COLLECTIONS.find((collection) => collection.id === hub.collection)?.tools ?? [])
  .map((id) => BY_ID.get(id)).filter((tool): tool is ToolItem => Boolean(tool && tool.isAvailable));

const heading = 'text-xl font-bold tracking-tight text-stone-900';
const card = 'rounded-xl border border-stone-200 bg-white shadow-sm';
const textLink = 'font-semibold text-orange-800 underline underline-offset-2 hover:text-orange-900';

/** One topic: a band in the brand colour with the topic's drawing, every tool straight away, then the task table, ideas, text, guides and questions. */
export const HubPage: React.FC<{ hub: Hub }> = ({ hub }) => {
  const { t, i18n } = useTranslation();
  // Pages kept off the home page (one paper size, one sheet, one use of a bigger tool). The footer no longer lists every tool, so this is where people find them.
  const morePages = useMemo(() => (getTopics().find((topic) => topic.id === 'other')?.tools ?? []).filter((tool) => hubForTool(tool.id)?.path === hub.path), [hub]);
  const tools = useMemo(() => hubTools(hub), [hub]);
  const extras = HUB_EXTRAS[hub.path];
  const [intro, ...rest] = hub.sections;
  const faqSet = HUB_FAQS[hub.path];
  // Each tool is linked once in the running text of this page; the table, the guides and the tool list link on their own.
  const seen = new Set<string>();
  const guides = useMemo(() => hubGuides(hub), [hub]);
  const related = (faqSet?.related ?? []).map((path) => HERO_TILES.find((tile) => tile.to === path)).filter((tile): tile is NonNullable<typeof tile> => Boolean(tile));
  const newIds = useMemo(() => getNewToolIds(), []);
  return (
    <div lang="en" className="info-page-content min-h-full bg-[var(--theme-background)] pb-14">
      <PageMetadata title={hub.title} description={hub.description} />
      <header className="bg-orange-800 pb-24 pt-6 sm:pt-8">
        <div className={`mx-auto grid ${WIDE_PAGE} items-center gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_17rem]`}>
          <div className="min-w-0">
            <Link to="/" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-orange-50 hover:text-white hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t('allTools')}</Link>
            <h1 className="mt-2 text-balance text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-4xl sm:leading-[1.15]">{hub.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-orange-50 sm:text-base">{hub.subtitle}</p>
            <PromiseTags className="mt-4" onDark />
          </div>
          <div className={`hidden rounded-2xl p-4 lg:block ${ART_TONE[hub.collection] ?? ''}`}><TopicArt topic={hub.collection} className="h-auto w-full" /></div>
        </div>
      </header>

      <div className={`mx-auto ${WIDE_PAGE} space-y-10 px-4`}>
        {tools.length > 0 && (
          <section id="all-tools" className="-mt-18 scroll-mt-20">
            <h2 className="mb-3 text-lg font-bold tracking-tight text-white">{tools.length === 1 ? '1 tool' : `All ${tools.length} tools`}</h2>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{tools.map((tool) => <HomeToolCard key={tool.id} tool={tool} compact isNew={newIds.has(tool.id)} />)}</div>
            {morePages.length > 0 && (
              <details open={morePages.length <= 8} className="group mt-3 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-stone-800 [&::-webkit-details-marker]:hidden">
                  {morePages.length === 1 ? '1 more page' : `${morePages.length} more pages`} for one special use
                  <ChevronDown className="h-4 w-4 shrink-0 text-stone-500 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
                  {morePages.map((tool) => <li key={tool.id}><Link to={tool.path} className="text-stone-700 hover:text-orange-800 hover:underline">{getToolCopy(tool, i18n.language).title.split(':')[0]}</Link></li>)}
                </ul>
              </details>
            )}
          </section>
        )}

        {extras && extras.tasks.length > 0 && (
          <section className="space-y-3">
            <h2 className={heading}>What can I do here?</h2>
            <div className={`overflow-hidden ${card}`}>
              <table className="w-full text-left text-sm leading-5">
                <thead className="sr-only sm:table-header-group sm:not-sr-only">
                  <tr className="border-b border-stone-200 bg-stone-50 text-sm font-semibold text-stone-700">
                    <th className="w-[36%] px-4 py-2.5">I want to</th><th className="w-[24%] px-4 py-2.5">Use</th><th className="px-4 py-2.5">What you get</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {extras.tasks.map((row) => {
                    const tool = BY_ID.get(row.tool);
                    return (
                      <tr key={row.task} className="block px-4 py-2.5 hover:bg-stone-50 sm:table-row sm:px-0 sm:py-0">
                        <td className="block font-semibold text-stone-900 sm:table-cell sm:px-4 sm:py-2.5">{row.task}</td>
                        <td className="block py-0.5 sm:table-cell sm:px-4 sm:py-2.5">{tool ? <Link to={`${tool.path}${row.option ? `#${row.option}` : ''}`} className={textLink}>{row.name}</Link> : row.name}</td>
                        <td className="block text-stone-600 sm:table-cell sm:px-4 sm:py-2.5">{row.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {extras && extras.situations.length > 0 && (
          <section className="space-y-3">
            <h2 className={heading}>Ideas for your situation</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {extras.situations.map((item) => (
                <div key={item.who} className={`p-4 sm:last:odd:col-span-2 ${card}`}>
                  <h3 className="text-base font-bold text-stone-900">{item.who}</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-700"><LinkedText pieces={linkPieces(item.text, { auto: true, seen })} /></p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className={`grid gap-8 p-5 text-sm leading-7 text-stone-700 sm:p-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12 ${card}`}>
          {intro && (
            <section className="space-y-3">
              <h2 className={heading}>{intro.heading}</h2>
              {intro.paragraphs.map((paragraph) => <p key={paragraph}><LinkedText pieces={linkPieces(paragraph, { auto: true, seen })} /></p>)}
            </section>
          )}
          <div className="space-y-6">
            {rest.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-lg font-bold tracking-tight text-stone-900">{section.heading}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph}><LinkedText pieces={linkPieces(paragraph, { auto: true, seen })} /></p>)}
              </section>
            ))}
          </div>
        </div>

        {guides.length > 0 && (
          <section className="space-y-3">
            <h2 className={heading}>How-to guides</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map((guide) => (
                <li key={guide.slug} className={`p-4 ${card}`}>
                  <Link to={`/guides/${guide.slug}`} className="text-sm font-bold leading-5 text-stone-900 hover:text-orange-800 hover:underline">{guide.title}</Link>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{guide.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faqSet && (
          <section className="space-y-3">
            <h2 className={heading}>Common questions</h2>
            <div className={`divide-y divide-stone-200 ${card}`}>
              {faqSet.faqs.map((item) => (
                <details key={item.q} className="group px-4">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-semibold text-stone-900 hover:text-orange-800 [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown className="h-4 w-4 shrink-0 text-stone-500 transition group-open:rotate-180" aria-hidden="true" /></summary>
                  <p className="max-w-4xl pb-4 text-sm leading-6 text-stone-700"><LinkedText text={item.a} /></p>
                </details>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="space-y-3">
            <h2 className={heading}>Related topics</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((tile) => (
                <Link key={tile.to} to={tile.to} className={`flex min-h-14 items-center gap-3 rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-stone-900 shadow-sm transition hover:shadow-md ${HOME_COLLECTION_CARD[tile.collection]}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${HOME_COLLECTION_SOLID[tile.collection]}`}><ToolIcon name={COLLECTIONS.find((group) => group.id === tile.collection)?.icon ?? 'layers'} className="h-4 w-4" /></span>
                  {tile.label}
                </Link>
              ))}
            </div>
          </section>
        )}

        <p className="text-sm leading-6 text-stone-600">
          See also <Link to="/guides" className={textLink}>how-to guides</Link> and{' '}
          <Link to="/why-trust-us" className={textLink}>why you can trust these tools</Link>.
        </p>
      </div>
    </div>
  );
};

export default HubPage;
