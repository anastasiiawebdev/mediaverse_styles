// Runs the Terrazzo lint once per theme and names the token pair in contrast
// errors (Terrazzo only prints "Pair 7 failed"). Usage: npm run lint
import { spawnSync } from 'node:child_process';
import { contrastPairs } from './rules.js';

const THEMES = ['dark', 'light'];
const label = (n) => {
  const p = contrastPairs[n - 1];
  return p ? `${p.foreground} on ${p.background}${p.largeText ? ' (3:1)' : ''}` : `pair ${n}`;
};

let failed = false;
for (const theme of THEMES) {
  const run = spawnSync('npx', ['tz', 'check', '--config', `lint/${theme}.config.js`, '--quiet'], { encoding: 'utf8' });
  const output = `${run.stdout}${run.stderr}`
    .split('\n')
    .filter((line) => line.trim() && !line.includes('Node 22.0 and older'))
    .map((line) => line.replace(/^✗\s+/, ''))
    .map((line) => line.replace(/Pair (\d+) failed/, (_, n) => `${label(Number(n))} failed`));
  const unique = [...new Set(output)];
  if (run.status === 0) {
    console.log(`✔︎ ${theme}: all checks passed (${contrastPairs.length} contrast pairs)`);
  } else {
    failed = true;
    console.log(`✗ ${theme}:\n${unique.map((l) => `  ${l}`).join('\n')}`);
  }
}
process.exit(failed ? 1 : 0);
