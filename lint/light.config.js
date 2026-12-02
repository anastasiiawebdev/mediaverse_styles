// Terrazzo lint for the Light theme. Run with: npm run lint
import { defineConfig } from '@terrazzo/cli';
import { rules, tokenFiles } from './rules.js';

export default defineConfig({
  tokens: tokenFiles('light'),
  outDir: './.terrazzo/',
  plugins: [],
  lint: { rules }
});
