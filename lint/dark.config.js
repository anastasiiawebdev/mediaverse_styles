// Terrazzo lint for the Dark theme. Run with: npm run lint
import { defineConfig } from '@terrazzo/cli';
import { rules, tokenFiles } from './rules.js';

export default defineConfig({
  tokens: tokenFiles('dark'),
  outDir: './.terrazzo/',
  plugins: [],
  lint: { rules }
});
