import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HERO_TAGS } from '../../config/heroTiles';

/** The small "what to expect" tags (free, no set-up, nothing uploaded...) with a link that explains why. Used on the home hero and the topic pages. */
export const PromiseTags: React.FC<{ className?: string; /** White text, for the coloured band on the home page. */ onDark?: boolean }> = ({ className = '', onDark = false }) => {
  const { t } = useTranslation();
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm ${onDark ? 'text-orange-50' : 'text-stone-700'} ${className}`} aria-label={t('homeTags', { defaultValue: 'What to expect' })}>
      {HERO_TAGS.map((text) => <li key={text} className="inline-flex items-center gap-1.5"><Check className={`h-4 w-4 ${onDark ? 'text-orange-200' : 'text-emerald-700'}`} aria-hidden="true" />{text}</li>)}
      <li><Link to="/free-no-limits" className={`font-semibold underline underline-offset-4 ${onDark ? 'text-white hover:text-orange-100' : 'text-orange-800 hover:text-orange-900'}`}>{t('homeTagsMore', { defaultValue: 'Why is it free?' })}</Link></li>
    </ul>
  );
};
