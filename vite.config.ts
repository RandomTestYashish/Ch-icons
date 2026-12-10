import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build` produces a normal static site (Vercel, Netlify, any static host).
// `vite build --mode single` inlines everything into one index.html (used for the
// claude.ai artifact preview, which only allows self-contained pages).
export default defineConfig(({ mode }) => {
  // On Vercel, expose the production URL to the Share button at build time.
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl && !process.env.VITE_PUBLIC_URL) {
    process.env.VITE_PUBLIC_URL = `https://${vercelUrl}`;
  }
  return {
    plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
    build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
  };
});
