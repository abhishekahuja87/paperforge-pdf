/**
 * Entry of the one-file offline sample of the Image resizer (see scripts/build-sample.mjs).
 * It shows the same ImageResizer component as the website, with its text and styles, and nothing else:
 * no router, no ads, no analytics and no service worker, so the file opens by double-click and makes no network requests.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import '../i18n';
import theme from '../config/theme.json';
import { ImageResizer } from '../components/tools/ImageResizer';

for (const [name, value] of Object.entries(theme)) {
  document.documentElement.style.setProperty(`--theme-${name}`, value);
}

const OFFLINE_PAGE = 'https://www.mydailyutils.in/offline-website-version';

function Sample() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 text-slate-800">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Offline sample from MyDailyUtils</p>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Image resizer</h1>
        <p className="text-sm leading-6 text-slate-600">
          This one file works with no internet. Switch your Wi-Fi off, choose a photo and resize it. The photo is handled on this computer and is never uploaded.
        </p>
      </header>
      <ImageResizer />
      <footer className="border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600">
        This is one tool. The offline website version can include all the tools you need, on one computer or on your own server.{' '}
        <a href={OFFLINE_PAGE} className="font-semibold text-indigo-700 underline" target="_blank" rel="noreferrer">Ask for it</a>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sample />
  </StrictMode>,
);
