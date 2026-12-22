import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** src/i18n.ts loads the other languages on demand. In one file those loads would be packed in (about 460 KB) though the sample is English only. */
function skipOtherLanguages(): Plugin {
  const empty = '\0empty-locale';
  return {
    name: 'skip-other-languages',
    enforce: 'pre',
    resolveId: (id) => (/\/locales\/(hi|es|fr|de|zh-CN)\.json$/.test(id) ? empty : null),
    load: (id) => (id === empty ? 'export default {}' : null),
  };
}

/**
 * Builds the one-file offline sample (standalone/image-resizer.html) into dist-standalone.
 * Everything is kept in one script and one style sheet so scripts/build-sample.mjs can put both inside the HTML file.
 * Run through `pnpm run build:sample`, not on its own.
 */
export default defineConfig({
  plugins: [skipOtherLanguages(), react(), tailwindcss()],
  publicDir: false,
  build: {
    outDir: 'dist-standalone',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: 'standalone/image-resizer.html',
      output: { inlineDynamicImports: true },
    },
  },
});
