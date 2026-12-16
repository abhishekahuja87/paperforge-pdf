import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HERO_TAGS } from '../../config/heroTiles';

/** The small "what to expect" tags (free, no set-up, nothing uploaded...) with a link that explains why. Used on the home hero and the topic pages. */
export const PromiseTags: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useTranslation();
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-stone-700 ${className}`} aria-label={t('homeTags', { defaultValue: 'What to expect' })}>
      {HERO_TAGS.map((text) => <li key={text} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />{text}</li>)}
      <li><Link to="/free-no-limits" className="font-semibold text-orange-800 underline underline-offset-4 hover:text-orange-900">{t('homeTagsMore', { defaultValue: 'Why is it free?' })}</Link></li>
    </ul>
  );
};
