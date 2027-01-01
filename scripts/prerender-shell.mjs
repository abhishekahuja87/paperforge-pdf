/**
 * Writes a static HTML page for every route after `vite build`.
 *
 * Each page is dist/index.html with its own <title>, description, canonical and social tags,
 * plus a plain-HTML copy of the page text (heading, steps, FAQs and links to every tool)
 * inside <div id="root">. React replaces that content as soon as the app loads, so visitors
 * get the normal app while crawlers that do not run JavaScript get real content.
 *
 * Input:  dist/index.html (from `vite build`) and dist-ssr/shellData.js (from
 *         `vite build --ssr src/prerender/shellData.ts --outDir dist-ssr`).
 * Output: dist/<route>/index.html for every route; the home page content is written to dist/index.html.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = process.env.PRERENDER_DIST_DIR ?? join(root, 'dist');
const ssrDir = process.env.PRERENDER_SSR_DIR ?? join(root, 'dist-ssr');

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const ROOT_PLACEHOLDER = '<div id="root"></div>';

/** Replace the first match of `pattern` and fail loudly if the template no longer contains it. */
function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`index.html template is missing ${label}`);
  return html.replace(pattern, () => replacement);
}

/** The list of pages Google may show (src/config/googlePages.ts) must name real pages, and a topic page is open only when one of its tools is. */
function checkGooglePages(pages, { OPEN_SITE_PAGES, OPEN_TOOLS, OPEN_TOPICS }) {
  const byPath = new Map(pages.map((page) => [page.path, page]));
  const tools = Object.keys(OPEN_TOOLS);
  const problems = [...tools, ...OPEN_TOPICS, ...OPEN_SITE_PAGES].filter((path) => !byPath.has(path)).map((path) => `${path} is not a page`);
  const needed = new Set(tools.map((path) => byPath.get(path)?.parent?.path).filter(Boolean));
  for (const path of needed) if (!OPEN_TOPICS.includes(path)) problems.push(`add the topic page ${path} to OPEN_TOPICS, one of its tools is open`);
  for (const path of OPEN_TOPICS) if (!needed.has(path)) problems.push(`take ${path} out of OPEN_TOPICS, none of its tools is open`);
  if (problems.length > 0) throw new Error(`src/config/googlePages.ts: ${problems.join('; ')}`);
}

function withHead(template, page, site, pageTitleOf, open) {
  const pageTitle = page.kind === 'home' ? null : pageTitleOf(page.title, site.shortName);
  const canonical = new URL(page.path, site.url).toString();
  const description = escapeHtml(page.description);
  let html = template;
  if (pageTitle) {
    const title = escapeHtml(pageTitle);
    html = replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`, '<title>');
    html = replaceOnce(html, /<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${description}" />`, 'meta description');
    html = replaceOnce(html, /<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${title}" />`, 'og:title');
    html = replaceOnce(html, /<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${description}" />`, 'og:description');
    html = replaceOnce(html, /<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${title}" />`, 'twitter:title');
    html = replaceOnce(html, /<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${description}" />`, 'twitter:description');
  }
  // A page kept out of Google says noindex and advertises no canonical address, the same as PageMetadata does in the app.
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*"\s*\/>/, open ? `<link rel="canonical" href="${escapeHtml(canonical)}" />` : '', 'canonical link');
  html = replaceOnce(html, /<meta name="robots" content="[^"]*"\s*\/>/, `<meta name="robots" content="${open ? 'index, follow' : 'noindex, follow'}" />`, 'meta robots');
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeHtml(canonical)}" />`, 'og:url');
  // A page with a how-to video is shared with the picture of that video.
  const video = page.jsonLd?.find((item) => item['@type'] === 'VideoObject');
  if (video) {
    const picture = escapeHtml(video.thumbnailUrl[0]);
    html = replaceOnce(html, /<meta property="og:image" content="[^"]*"\s*\/>/, `<meta property="og:image" content="${picture}" />`, 'og:image');
    html = replaceOnce(html, /<meta property="og:image:width" content="[^"]*"\s*\/>/, '<meta property="og:image:width" content="1280" />', 'og:image:width');
    html = replaceOnce(html, /<meta property="og:image:height" content="[^"]*"\s*\/>/, '<meta property="og:image:height" content="720" />', 'og:image:height');
    html = replaceOnce(html, /<meta property="og:image:alt" content="[^"]*"\s*\/>/, `<meta property="og:image:alt" content="${escapeHtml(video.name)}" />`, 'og:image:alt');
    html = replaceOnce(html, /<meta name="twitter:image" content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${picture}" />`, 'twitter:image');
  }
  if (page.jsonLd?.length) {
    // Escape "<" so page text can never close the script element.
    const json = JSON.stringify(page.jsonLd).replaceAll('<', '\\u003c');
    html = replaceOnce(html, /<\/head>/, `<script type="application/ld+json" id="page-jsonld">${json}</script></head>`, '</head>');
  }
  return html;
}

const SHELL_STYLE = `<style>
.prerender-shell{max-width:56rem;margin:0 auto;padding:1.5rem 1rem 3rem;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1c1917}
.prerender-shell a{color:#c2410c}
.prerender-shell h1{font-size:2rem;line-height:1.15;margin:1rem 0 .5rem}
.prerender-shell h2{font-size:1.25rem;margin:1.75rem 0 .5rem}
.prerender-shell h3{font-size:1rem;margin:1rem 0 .25rem}
.prerender-shell ul{padding-left:1.25rem}
.prerender-shell li{margin:.35rem 0}
</style>`;

function linkList(links) {
  return `<ul>${links.map((link) => `<li><a href="${escapeHtml(link.path)}">${escapeHtml(link.title)}</a>${link.description ? ` &ndash; ${escapeHtml(link.description)}` : ''}</li>`).join('')}</ul>`;
}

function shellBody(page, groups, text, site) {
  const parts = [
    SHELL_STYLE,
    `<div class="prerender-shell">`,
    `<header><p><a href="/"><strong>${escapeHtml(site.name)}</strong></a></p></header>`,
    `<main>`,
    ...(page.parent ? [`<p><a href="${escapeHtml(page.parent.path)}">All ${page.parent.count} ${escapeHtml(page.parent.label)}</a></p>`] : []),
    `<h1>${escapeHtml(page.heading)}</h1>`,
    `<p>${escapeHtml(page.subtitle)}</p>`,
  ];

  if (page.kind === 'info' && page.description && page.description !== page.subtitle) {
    parts.push(`<p>${escapeHtml(page.description)}</p>`);
  }

  if (page.kind === 'tool') {
    parts.push(`<p>${escapeHtml(text.localProcessing)}</p>`);
  }

  for (const section of page.article ?? []) {
    parts.push(`<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>`);
  }

  if (page.steps.length > 0) {
    parts.push(`<section><h2>${escapeHtml(text.howToUse)}</h2><ol>${page.steps
      .map((step) => `<li><strong>${escapeHtml(step.title)}</strong> &ndash; ${escapeHtml(step.description)}</li>`)
      .join('')}</ol></section>`);
  }

  if (page.faqs.length > 0) {
    parts.push(`<section><h2>${escapeHtml(text.questions)}</h2>${page.faqs
      .map((faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`)
      .join('')}</section>`);
  }

  if (page.credits) {
    const { title, line, sources, howWeCheck, report } = page.credits;
    parts.push(`<section><h2>${escapeHtml(title)}</h2><p>${escapeHtml(line)}</p>${sources.length === 0 ? '' : `<ul>${sources
      .map((source) => `<li>${escapeHtml(source.use)}: ${source.url ? `<a href="${escapeHtml(source.url)}" rel="noopener">${escapeHtml(source.name)}</a>` : escapeHtml(source.name)}</li>`)
      .join('')}</ul>`}<p><a href="/editorial-policy">${escapeHtml(howWeCheck)}</a> &middot; <a href="/contact">${escapeHtml(report)}</a></p></section>`);
  }

  parts.push(`</main>`);
  parts.push(`<nav aria-label="More tools">`);
  parts.push(`<h2>More tools</h2>`);
  // Only this page's topic, the list of topics and the company pages. Listing every tool with its
  // description on every page made each static page mostly the same text.
  const topicPath = page.parent?.path ?? page.path;
  for (const group of groups) {
    const show = group.showOn === 'all' || group.showOn === topicPath || group.showOn === `only:${page.path}`;
    if (show) parts.push(`<h3>${escapeHtml(group.name)}</h3>${linkList(group.links.map((link) => ({ ...link, description: '' })))}`);
  }
  parts.push(`<h3>${escapeHtml(text.company)}</h3>`);
  parts.push(linkList([
    ...(page.path === '/guides' ? [] : [{ path: '/guides', title: 'Guides', description: '' }]),
    { path: '/about', title: text.about, description: '' },
    { path: '/free-no-limits', title: 'Free, no limits', description: '' },
    { path: '/offline-website-version', title: 'Offline website version', description: '' },
    { path: '/whats-new', title: text.whatsNew, description: '' },
    { path: '/editorial-policy', title: text.editorialPolicy, description: '' },
    { path: '/why-trust-us', title: text.whyTrustUs || 'Why trust us', description: '' },
    { path: '/contact', title: text.contact, description: '' },
    { path: '/privacy', title: text.privacyPolicy, description: '' },
    { path: '/terms', title: text.terms, description: '' },
  ]));
  parts.push(`</nav></div>`);
  return parts.join('');
}

async function loadShellData() {
  const files = await readdir(ssrDir);
  const entry = files.find((name) => /^shellData\.(m?js)$/.test(name));
  if (!entry) throw new Error(`shellData build output not found in ${ssrDir}`);
  return import(pathToFileURL(join(ssrDir, entry)).href);
}

async function main() {
  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  if (!template.includes(ROOT_PLACEHOLDER)) {
    throw new Error(`dist/index.html does not contain ${ROOT_PLACEHOLDER}; was it already processed?`);
  }

  const data = await loadShellData();
  const { getShellPages, getShellGroups, SHELL_SITE, SHELL_TEXT, REDIRECTS, isOpenToGoogle, pageTitle: pageTitleOf } = data;
  const pages = getShellPages();
  checkGooglePages(pages, data);
  const groups = getShellGroups();

  let written = 0;
  for (const page of pages) {
    const html = withHead(template, page, SHELL_SITE, pageTitleOf, isOpenToGoogle(page.path))
      .replace(ROOT_PLACEHOLDER, () => `<div id="root">${shellBody(page, groups, SHELL_TEXT, SHELL_SITE)}</div>`);
    const target = page.path === '/'
      ? join(distDir, 'index.html')
      : join(distDir, page.path.replace(/^\//, ''), 'index.html');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, html, 'utf8');
    // Also write /route.html. Some hosts (AWS Amplify) serve /route from route.html and would
    // otherwise redirect to /route/ (a different URL from the canonical one).
    if (page.path !== '/') {
      await writeFile(join(distDir, `${page.path.replace(/^\//, '')}.html`), html, 'utf8');
    }
    written += 1;
  }
  // Old addresses (src/config/redirects.ts): a tiny page that points search engines and visitors to the new one.
  const realPaths = new Set(pages.map((page) => page.path));
  for (const [from, to] of Object.entries(REDIRECTS)) {
    if (realPaths.has(from)) throw new Error(`redirect source ${from} is still a real page`);
    const [page, option] = to.split('#');
    if (!realPaths.has(page)) throw new Error(`redirect ${from} points to ${to}, which is not a page`);
    const url = escapeHtml(new URL(page, SHELL_SITE.url).toString());
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${escapeHtml(to)}"><script>location.replace(${JSON.stringify(page)} + location.search + ${option ? JSON.stringify(`#${option}`) : 'location.hash'})</script></head><body><p>This page has moved to <a href="${escapeHtml(to)}">${url}</a>.</p></body></html>`;
    const name = from.replace(/^\//, '');
    await mkdir(join(distDir, name), { recursive: true });
    await writeFile(join(distDir, name, 'index.html'), html, 'utf8');
    await writeFile(join(distDir, `${name}.html`), html, 'utf8');
  }
  // The sitemap is built from the same page list, so it can never drift from the real pages.
  // Pages kept out of Google (src/config/googlePages.ts) are left out.
  // <lastmod> is written only where the updates log records a real change; pages without one say nothing rather than guess.
  const openPages = pages.filter((page) => isOpenToGoogle(page.path));
  const entries = openPages.map((page) => `  <url><loc>${escapeHtml(new URL(page.path, SHELL_SITE.url).toString())}</loc>${page.lastmod ? `<lastmod>${page.lastmod}</lastmod>` : ''}</url>`);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
  await writeFile(join(distDir, 'sitemap.xml'), sitemap, 'utf8');
  console.log(`prerender-shell: wrote ${written} static pages and sitemap.xml (${entries.length} URLs, ${openPages.filter((page) => page.lastmod).length} with lastmod; ${pages.length - openPages.length} pages kept out of Google) to ${distDir}`);
}

main().catch((error) => {
  console.error(`prerender-shell failed: ${error.message}`);
  process.exit(1);
});
