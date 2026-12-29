import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { siteConfig } from '../../config/site';
import { isOpenToGoogle } from '../../config/googlePages';
import { pageTitle } from '../../lib/seo/pageTitle';

interface PageMetadataProps {
  title: string;
  description: string;
  /** Ask search engines not to index this page (used by the 404 page). Pages missing from config/googlePages.ts get it by themselves. */
  noindex?: boolean;
  /** schema.org data for this page, written as one JSON-LD script (see src/lib/structuredData.ts). */
  jsonLd?: unknown;
}

function setMetaContent(selector: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    const [attribute, value] = selector.match(/(name|property)="([^"]+)"/)?.slice(1) ?? [];
    if (attribute && value) element.setAttribute(attribute, value);
    document.head.appendChild(element);
  }
  element.content = content;
}

export const PageMetadata: React.FC<PageMetadataProps> = ({ title, description, noindex: askedNoindex = false, jsonLd }) => {
  const { pathname } = useLocation();
  const noindex = askedNoindex || !isOpenToGoogle(pathname);

  useEffect(() => {
    const fullTitle = pageTitle(title, siteConfig.shortName);
    if (noindex) {
      // Pages kept out of search results should not advertise a canonical address.
      document.head.querySelector('link[rel="canonical"]')?.remove();
    }
    const canonicalUrl = new URL(pathname, siteConfig.url).toString();
    document.title = fullTitle;
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[property="og:title"]', fullTitle);
    setMetaContent('meta[property="og:description"]', description);
    setMetaContent('meta[property="og:url"]', canonicalUrl);
    setMetaContent('meta[name="twitter:title"]', fullTitle);
    setMetaContent('meta[name="twitter:description"]', description);

    if (!noindex) {
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
    }
  }, [description, noindex, pathname, title]);

  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    if (!jsonLdText) return undefined;
    // The static page written at build time uses the same id, so the app replaces it instead of duplicating it.
    let script = document.head.querySelector<HTMLScriptElement>('script#page-jsonld');
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'page-jsonld';
      document.head.appendChild(script);
    }
    script.textContent = jsonLdText;
    return () => script?.remove();
  }, [jsonLdText]);

  useEffect(() => {
    // Always written, because the static page a visit starts on may carry the other value.
    setMetaContent('meta[name="robots"]', noindex ? 'noindex, follow' : 'index, follow');
  }, [noindex]);

  return null;
};
