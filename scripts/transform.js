// Custom Style Dictionary hooks for the Mediaverse tokens.
//
// Tokens are exported from Figma variables in DTCG format ($type / $value).
// Sizes are unitless pixel numbers, so platforms that use the built-in
// rem-based size transforms set `basePxFontSize: 1` to keep them 1:1 with Figma.

const val = (token) => token.$value ?? token.value;
const typeOf = (token) => token.$type ?? token.type;
const original = (token) => token.original.$value ?? token.original.value;

// ---------- filters ----------
export const isColor = (token) => typeOf(token) === 'color';
export const isSize = (token) => ['dimension', 'fontSize'].includes(typeOf(token));
export const isSemantic = (token) => token.filePath.includes('semantic.');
export const isComponent = (token) => token.filePath.includes('components.json');
export const isTypography = (token) => token.path[0] === 'typography';
export const isLetterSpacing = (token) => isTypography(token) && token.path.at(-1) === 'letterSpacing';

// Every text style lists all text properties, most of them with the default
// value. Skip the defaults so the platform files stay readable.
const TEXT_DEFAULTS = { fontStyle: 'normal', textCase: 'none', textDecoration: 'none' };
export const isUseful = (token) => {
  const key = token.path.at(-1);
  return !(isTypography(token) && key in TEXT_DEFAULTS && original(token) === TEXT_DEFAULTS[key]);
};

// In CSS, keep `var(--…)` references for plain values. Composite values
// (gradients) are written resolved.
export const referenceStrings = (token) => typeof original(token) === 'string';

// ---------- helpers ----------
const TEXT_TRANSFORM = { upper: 'uppercase', uppercase: 'uppercase', lower: 'lowercase', lowercase: 'lowercase', title: 'capitalize', capitalize: 'capitalize' };

// Web output uses px, matching Figma 1:1. Zero stays unitless.
const px = (value) => (Number(value) === 0 ? '0' : `${value}px`);
const round = (n) => Number(n.toFixed(4));

const resolve = (dictionary, value) => {
  const match = typeof value === 'string' && value.match(/^\{(.+)\}$/);
  if (!match) return value;
  const target = match[1].split('.').reduce((node, key) => node?.[key], dictionary);
  return resolve(dictionary, target?.$value ?? target?.value);
};

// Calls fn for every text style (a group with fontSize, lineHeight, … tokens).
const eachTextStyle = (node, fn) => {
  if (!node || typeof node !== 'object' || '$value' in node) return;
  if (node.fontSize && '$value' in node.fontSize) return fn(node);
  Object.values(node).forEach((child) => eachTextStyle(child, fn));
};

export const hooks = {
  preprocessors: {
    'figma/typography': (dictionary) => {
      // Font sizes and line heights grow with the user's font-size setting, so
      // Android and Compose emit them in `sp`, not `dp`.
      const markFontSize = (group) => Object.values(group ?? {}).forEach((token) => { token.$type = 'fontSize'; });
      markFontSize(dictionary.font?.size);
      markFontSize(dictionary.font?.['line-height']);

      eachTextStyle(dictionary.typography, (style) => {
        style.fontSize.$type = 'fontSize';
        style.lineHeight.$type = 'fontSize';
        // Android letter spacing is relative to the font size (em), not dp.
        const fontSize = resolve(dictionary, style.fontSize.$value);
        style.letterSpacing.letterSpacingEm = round(style.letterSpacing.$value / fontSize);
      });
      return dictionary;
    }
  },

  transforms: {
    // Figma px number -> CSS px: 36 -> 36px, 0 -> 0
    'size/px-web': {
      type: 'value',
      filter: isSize,
      transform: (token) => px(val(token))
    },

    // Compose letter spacing in em: 0.09px on 18px text -> 0.005.em
    'size/compose/letterSpacingEm': {
      type: 'value',
      filter: isLetterSpacing,
      transform: (token) => `${token.letterSpacingEm}.em`
    },

    // DTCG gradient (array of stops) -> linear-gradient(...)
    'gradient/css': {
      type: 'value',
      transitive: true,
      filter: (token) => typeOf(token) === 'gradient',
      transform: (token) => {
        const { rotation = 180 } = token.$extensions?.['com.mediaverse.gradient'] ?? {};
        const stops = val(token).map((s) => `${s.color} ${Math.round(s.position * 100)}%`);
        return `linear-gradient(${rotation}deg, ${stops.join(', ')})`;
      }
    }
  },

  formats: {
    // One CSS class per Figma text style: font shorthand + letter spacing + text case.
    'css/typography-classes': ({ dictionary }) => {
      const styles = new Map();
      for (const token of dictionary.allTokens) {
        const key = token.path.slice(0, -1).join('-').replace(/\s+/g, '-');
        if (!styles.has(key)) styles.set(key, {});
        styles.get(key)[token.path.at(-1)] = { value: val(token), original: original(token) };
      }
      const rules = [...styles].map(([name, s]) => {
        const family = String(s.fontFamily.value).replace(/^'|'$/g, '');
        const declarations = [`font: ${s.fontStyle.value} ${s.fontWeight.value} ${s.fontSize.value}/${s.lineHeight.value} '${family}', sans-serif;`];
        if (Number(s.letterSpacing.original)) declarations.push(`letter-spacing: ${s.letterSpacing.value};`);
        if (TEXT_TRANSFORM[s.textCase.value]) declarations.push(`text-transform: ${TEXT_TRANSFORM[s.textCase.value]};`);
        if (s.textDecoration.value !== 'none') declarations.push(`text-decoration: ${s.textDecoration.value};`);
        return `.${name.replace(/^typography-/, 'font-')} {\n${declarations.map((d) => `  ${d}`).join('\n')}\n}`;
      });
      return `/**\n * Do not edit directly, this file was auto-generated.\n */\n\n${rules.join('\n\n')}\n`;
    },

    // Android letter spacing is a unitless float (em), which the built-in
    // `android/resources` format would write as an invalid <dimen>.
    'android/letter-spacing': ({ dictionary }) => `<?xml version="1.0" encoding="UTF-8"?>

<!--
  Do not edit directly, this file was auto-generated.
  Letter spacing in em (relative to the font size), for android:letterSpacing.
-->
<resources>
${dictionary.allTokens
  .map((token) => `  <item name="${token.name}" format="float" type="dimen">${token.letterSpacingEm}</item>`)
  .join('\n')}
</resources>
`
  }
};
