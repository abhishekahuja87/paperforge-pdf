/**
 * Builders for schema.org JSON-LD. Plain data only (no React or browser APIs), because the same
 * functions run in the browser (PageMetadata) and at build time (src/prerender/shellData.ts).
 */
import { siteConfig } from '../config/site';
import { TOOL_VIDEOS } from '../config/toolVideos';

export type JsonLd = Record<string, unknown>;

const publisher = { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url };

/** The how-to video of a tool page, so search engines know it is there and where the file is. */
function buildVideoJsonLd(path: string): JsonLd[] {
  const video = TOOL_VIDEOS[path]; if (!video) return [];
  const file = (ending: string) => new URL(`/videos/${video.name}${ending}`, siteConfig.url).toString();
  return [{
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: [file('-thumb.jpg')],
    uploadDate: video.uploaded,
    duration: `PT${video.seconds}S`,
    contentUrl: file('-wide.mp4'),
    ...(video.youtubeId ? { embedUrl: `https://www.youtube.com/embed/${video.youtubeId}` } : {}),
    isFamilyFriendly: true,
    inLanguage: 'en',
    publisher,
  }];
}

/** WebApplication plus breadcrumb data for one tool page. When the tool belongs to a section page, the breadcrumb is Home > section > tool. */
export function buildToolJsonLd(page: { name: string; description: string; path: string }, parent?: { name: string; path: string } | null): JsonLd[] {
  const url = new URL(page.path, siteConfig.url).toString();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: page.name,
      url,
      description: page.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (web browser)',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      publisher,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: new URL('/', siteConfig.url).toString() },
        ...(parent ? [{ '@type': 'ListItem', position: 2, name: parent.name, item: new URL(parent.path, siteConfig.url).toString() }] : []),
        { '@type': 'ListItem', position: parent ? 3 : 2, name: page.name, item: url },
      ],
    },
    ...buildVideoJsonLd(page.path),
  ];
}

/** WebSite data for the home page. */
export function buildHomeJsonLd(): JsonLd[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteConfig.name,
      url: new URL('/', siteConfig.url).toString(),
      description: siteConfig.description,
      inLanguage: 'en',
      publisher,
    },
  ];
}
