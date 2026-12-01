import { defineConfig } from 'vitest/config';

// base './' : le dossier dist/ fonctionne à n'importe quelle adresse (GitHub Pages, sous-dossier, serveur du client).
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2020', sourcemap: true },
  test: { include: ['tests/unit/**/*.test.ts'] }
});
