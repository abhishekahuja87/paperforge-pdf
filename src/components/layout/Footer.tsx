import React from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../config/site';
import { getListedTopics, topicNameKey } from '../../config/topics';
import { HUBS } from '../../content/hubs';
import { useTranslation } from 'react-i18next';
import { useFocusMode } from '../../lib/focusMode';
import { WIDE_PAGE } from '../../lib/ui/pageWidth';

/** Company links, one link for each topic page and the brand line. Never a link for every tool: that list was longer than most pages' own text (30 Dec). */
export const Footer: React.FC = () => {
  const { t } = useTranslation();
  const { active: focusActive } = useFocusMode();
  const topics = getListedTopics().flatMap((topic) => { const hub = HUBS.find((entry) => entry.collection === topic.id); return hub ? [{ id: topic.id, path: hub.path }] : []; });

  const linkClass = 'transition hover:text-white';

  if (focusActive) return null;

  return (
    <footer className="print:hidden bg-stone-900 text-stone-300 text-sm border-t border-stone-800 mt-auto">
      <div className={`${WIDE_PAGE} mx-auto px-4 py-8 space-y-5`}>
        {/* Company links: always visible, compact */}
        <nav aria-label={t('company')} className="flex flex-wrap justify-center gap-x-5 gap-y-2.5 sm:justify-start">
          <Link to="/guides" className={linkClass}>{t('guides')}</Link>
          <Link to="/about" className={linkClass}>{t('about')}</Link>
          <Link to="/contact" className={linkClass}>{t('contact')}</Link>
          <Link to="/privacy" className={linkClass}>{t('privacyPolicy')}</Link>
          <Link to="/terms" className={linkClass}>{t('terms')}</Link>
          <Link to="/whats-new" className={linkClass}>{t('whatsNew')}</Link>
          <Link to="/editorial-policy" className={linkClass}>{t('editorialPolicy')}</Link>
          <Link to="/free-no-limits" className={linkClass}>{t('freeNoLimits', { defaultValue: 'Free, no limits' })}</Link>
          <Link to="/offline-website-version" className={linkClass}>{t('offlineVersion', { defaultValue: 'Offline website version' })}</Link>
          <Link to="/why-trust-us" className={linkClass}>{t('whyTrustUs', { defaultValue: 'Why trust us' })}</Link>
          <Link to="/contact" className="font-bold text-orange-300 transition hover:text-orange-200">{t('requestShort')}</Link>
        </nav>

        <nav aria-label={t('footerNav')} className="flex flex-wrap justify-center gap-x-5 gap-y-2.5 border-t border-stone-700/70 pt-5 sm:justify-start">
          <Link to="/" className={`font-semibold text-stone-200 ${linkClass}`}>{t('allTools')}</Link>
          {topics.map((topic) => <Link key={topic.id} to={topic.path} className={linkClass}>{t(topicNameKey(topic.id))}</Link>)}
        </nav>

        <p className="text-center text-xs text-stone-400 sm:text-left">
          <span className="font-bold text-stone-200">{siteConfig.name}</span> &copy; {new Date().getFullYear()} &middot; {siteConfig.location}
          <span className="hidden sm:inline"> &middot; {t('networkNote')}</span>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
