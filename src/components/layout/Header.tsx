import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { HeaderToolsMenu } from './HeaderToolsMenu';
import { useTranslation } from 'react-i18next';
import { changeAppLanguage, languages } from '../../i18n';
import { useFocusMode } from '../../lib/focusMode';
import { useWidePageClass } from '../../lib/ui/pageWidth';
import { TOOLS } from '../../config/tools';

const TOOL_IDS = new Set(TOOLS.map((tool) => tool.id));

export const Header: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  // The tool list is built the first time someone opens the menu, never before: 390 closed links on every page made each page mostly the same text.
  const [menuUsed, setMenuUsed] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { active: focusActive, setFocus, toolPage } = useFocusMode();
  const { pathname } = useLocation();
  // On a tool page the logo and menu line up with the wide page's left and right edges (25 Dec). Known tool addresses
  // get it from the first paint; any other page showing ToolLayout gets it once the layout says so.
  const widePage = useWidePageClass();
  const headerWidth = toolPage || TOOL_IDS.has(pathname.replace(/^\/+|\/+$/g, '')) ? widePage : 'max-w-7xl';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (focusActive) {
    return (
      <header className="print:hidden sticky top-0 z-50 border-b border-stone-200 bg-[var(--theme-surface)]/95 backdrop-blur-md">
        {/* Same height and logo as the normal header, so the page does not jump and a pinned preview keeps its place. */}
        <div className={`mx-auto flex h-14 ${headerWidth} items-center justify-between px-4`}>
          <Link to="/" aria-label={siteConfig.name} className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
            <span className="hidden text-lg font-bold tracking-tight text-stone-900 sm:inline">{siteConfig.shortName}</span>
          </Link>
          <button type="button" onClick={() => setFocus(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900 focus-visible:outline-2 focus-visible:outline-orange-600">
            {t('exitFocus', { defaultValue: 'Exit focus' })} (Esc)
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="print:hidden sticky top-0 z-50 bg-[var(--theme-surface)]/95 backdrop-blur-md border-b border-stone-200">
      <div className={`${headerWidth} mx-auto px-4 h-14 flex items-center justify-between`}>
        <Link to="/" aria-label={siteConfig.name} className="flex items-center space-x-2 group">
          <div className="w-8 h-8 rounded-lg bg-orange-700 flex items-center justify-center text-white shadow-sm">
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
          </div>
          <span className="hidden sm:inline font-bold text-lg tracking-tight text-stone-900">
            {siteConfig.shortName}
          </span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-5 text-sm font-medium text-stone-600">
          <Link to="/" className="hidden sm:inline hover:text-orange-700 transition text-sm font-medium">
            {t('allTools')}
          </Link>

          <Link to="/guides" className="hidden sm:inline hover:text-orange-700 transition text-sm font-medium">
            {t('guides')}
          </Link>

          <div className="sm:relative" ref={dropdownRef}>
            <button
              onClick={() => { setMenuUsed(true); setIsDropdownOpen(!isDropdownOpen); }}
              aria-expanded={isDropdownOpen}
              aria-controls="explore-tools-menu"
              className="flex items-center space-x-1 hover:text-orange-700 transition py-2 text-sm font-medium"
            >
              <span className="max-w-32 truncate sm:max-w-none">{t('exploreTools')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <div id="explore-tools-menu" hidden={!isDropdownOpen} className="absolute inset-x-4 top-full z-50 max-h-[75vh] overflow-y-auto overscroll-contain rounded-xl border border-stone-200 bg-[var(--theme-surface)] p-2 shadow-xl sm:inset-x-auto sm:right-0 sm:mt-2 sm:max-h-[calc(100vh-5rem)] sm:w-72">
              {menuUsed && <HeaderToolsMenu onNavigate={() => setIsDropdownOpen(false)} />}
            </div>
          </div>
          {languages.length > 1 && (
            <label>
              <span className="sr-only">{t('language')}</span>
              <select
                value={i18n.language}
                onChange={(event) => { void changeAppLanguage(event.target.value); }}
                className="max-w-24 rounded-lg border border-stone-200 bg-white px-1.5 py-1.5 text-xs font-semibold text-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 sm:max-w-none"
              >
                {languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select>
            </label>
          )}
        </nav>
      </div>
      {i18n.language !== 'en' && (
        <p className="border-t border-orange-100 bg-orange-50 px-4 py-1 text-center text-xs text-orange-900">
          {t('languageNotice')}
        </p>
      )}
    </header>
  );
};