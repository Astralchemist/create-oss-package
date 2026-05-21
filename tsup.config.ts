import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node18',
  clean: true,
  splitting: false,
  shims: false,
  bundle: true,
  minify: false,
  banner: { js: '#!/usr/bin/env node' },
});
