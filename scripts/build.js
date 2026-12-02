// Builds the Mediaverse tokens for every theme.
//
//   Tier 1  tokens/primitives.json                              raw values
//   Tier 2  tokens/semantic.dark.json, semantic.light.json      one file per Figma mode
//   Tier 3  tokens/components.json                              component tokens, pointing to tier 2
//           tokens/typography.json, layout.json, gradient.json  shared by all themes
//
// Dark is the default theme. Theme-independent files (sizes, typography,
// gradients) are written once, from the dark build. Colors are written per theme.

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import StyleDictionary from 'style-dictionary';
import { hooks, isColor, isSemantic, isComponent, isSize, isTypography, isLetterSpacing, isUseful, referenceStrings } from './transform.js';

const SHARED = ['tokens/primitives.json', 'tokens/typography.json', 'tokens/layout.json', 'tokens/gradient.json', 'tokens/components.json'];
const THEMES = ['dark', 'light'];
const DEFAULT_THEME = 'dark';
const PACKAGE = 'com.example.tokens'; // TODO: the app's real Kotlin package

const isUsefulSize = (token) => isSize(token) && isUseful(token);
// Colors that apps use: semantic (tier 2) and component (tier 3). Primitives stay internal.
const isThemedColor = (token) => isColor(token) && (isSemantic(token) || isComponent(token));
// Tokens repeated inside each [data-theme] selector. Component colors are repeated too: CSS resolves
// var() where a custom property is declared, so --button-*: var(--color-*) declared only on :root
// would keep the :root theme inside a nested data-theme section.
const isThemeScoped = (token) => isSemantic(token) || (isComponent(token) && isColor(token));
const pascal = (s) => s[0].toUpperCase() + s.slice(1);

const cssTransforms = ['attribute/cti', 'name/kebab', 'size/px-web', 'color/css', 'gradient/css'];
const composeTransforms = ['attribute/cti', 'name/camel', 'color/composeColor', 'size/compose/em', 'size/compose/remToSp', 'size/compose/remToDp', 'size/compose/letterSpacingEm'];

function platforms(theme) {
  const isDefault = theme === DEFAULT_THEME;
  const colorClass = `Mediaverse${pascal(theme)}Colors`;

  const p = {
    css: {
      transforms: cssTransforms,
      buildPath: 'build/css/',
      files: isDefault
        ? [
            // Everything, with the default (dark) theme on :root
            { destination: 'tokens.css', format: 'css/variables', filter: isUseful, options: { selector: ':root', outputReferences: referenceStrings } },
            { destination: 'typography.css', format: 'css/typography-classes', filter: isTypography },
            // Lets a page force Dark (e.g. inside a Light page) or follow the system with a small script
            { destination: `theme-${theme}.css`, format: 'css/variables', filter: isThemeScoped, options: { selector: `[data-theme="${theme}"]`, outputReferences: referenceStrings } }
          ]
        : [
            // Semantic colors change per theme and point at the primitives in tokens.css.
            { destination: `theme-${theme}.css`, format: 'css/variables', filter: isThemeScoped, options: { selector: `[data-theme="${theme}"]`, outputReferences: referenceStrings } }
          ]
    },

    android: {
      transformGroup: 'android',
      basePxFontSize: 1,
      buildPath: 'build/android/',
      files: [
        // Android convention: values/ is light, values-night/ is dark
        { destination: theme === 'light' ? 'values/colors.xml' : 'values-night/colors.xml', format: 'android/resources', filter: isThemedColor, options: { resourceType: 'color' } },
        ...(isDefault
          ? [
              { destination: 'values/dimens.xml', format: 'android/resources', filter: (t) => isUsefulSize(t) && !isLetterSpacing(t), options: { resourceType: 'dimen' } },
              { destination: 'values/letter_spacing.xml', format: 'android/letter-spacing', filter: isLetterSpacing }
            ]
          : [])
      ]
    },

    'android-compose': {
      transforms: composeTransforms,
      basePxFontSize: 1,
      buildPath: 'build/android-compose/',
      files: [
        { destination: `${colorClass}.kt`, format: 'compose/object', filter: isThemedColor, options: { className: colorClass, packageName: PACKAGE } },
        ...(isDefault ? [{ destination: 'MediaverseDimensions.kt', format: 'compose/object', filter: isUsefulSize, options: { className: 'MediaverseDimensions', packageName: PACKAGE } }] : [])
      ]
    },

    json: {
      transforms: ['attribute/cti', 'name/kebab'],
      buildPath: 'build/json/',
      files: [{ destination: `tokens.${theme}.json`, format: 'json/nested' }]
    },

    // Not written by Style Dictionary: read below to build the iOS asset catalog
    'ios-colors': { transforms: ['attribute/cti'] }
  };

  if (isDefault) {
    // Web apps (React): an ES module whose values are the CSS variables, plus SCSS for Sass users
    p.scss = {
      transforms: cssTransforms,
      buildPath: 'build/scss/',
      files: [{ destination: '_tokens.scss', format: 'scss/css-var-references', filter: isUseful }]
    };
    p.web = {
      transforms: cssTransforms,
      buildPath: 'build/web/',
      files: [
        { destination: 'tokens.js', format: 'javascript/css-var-module', filter: isUseful },
        { destination: 'tokens.d.ts', format: 'typescript/css-var-module-declarations', filter: isUseful }
      ]
    };
    p.ios = {
      transformGroup: 'ios-swift',
      basePxFontSize: 1,
      buildPath: 'build/ios/',
      files: [{ destination: 'MediaverseSize.swift', format: 'ios-swift/class.swift', filter: isUsefulSize, options: { className: 'MediaverseSize', import: ['UIKit'] } }]
    };
  }
  return p;
}

// ---------- iOS: one asset-catalog color per semantic token, with a dark appearance ----------
const iosName = (token) => token.path.slice(token.path[0] === 'color' ? 1 : 0).join(' ').replace(/[-\s]+(\w)/g, (_, c) => c.toUpperCase());
const components = (hex) => {
  const h = hex.replace('#', '');
  const ch = (i) => `0x${h.slice(i, i + 2).toUpperCase()}`;
  const alpha = h.length === 8 ? (parseInt(h.slice(6, 8), 16) / 255).toFixed(3) : '1.000';
  return { 'color-space': 'srgb', components: { red: ch(0), green: ch(2), blue: ch(4), alpha } };
};

function writeIosColors(colorsByTheme) {
  const root = 'build/ios/Colors.xcassets';
  mkdirSync(root, { recursive: true });
  const info = { author: 'xcode', version: 1 };
  writeFileSync(`${root}/Contents.json`, JSON.stringify({ info }, null, 2) + '\n');

  const names = [...colorsByTheme.light.keys()];
  for (const name of names) {
    const dir = `${root}/${name}.colorset`;
    mkdirSync(dir, { recursive: true });
    const colors = [
      { idiom: 'universal', color: components(colorsByTheme.light.get(name)) },
      { idiom: 'universal', appearances: [{ appearance: 'luminosity', value: 'dark' }], color: components(colorsByTheme.dark.get(name)) }
    ];
    writeFileSync(`${dir}/Contents.json`, JSON.stringify({ colors, info }, null, 2) + '\n');
  }

  const lines = names.map((n) => `  public static let ${n} = Color("${n}")`);
  const uiLines = names.map((n) => `  public static let ${n} = UIColor(named: "${n}")!`);
  writeFileSync(
    'build/ios/MediaverseColor.swift',
    `//\n// Do not edit directly, this file was auto-generated.\n// Colors live in Colors.xcassets and switch with the system appearance (Light / Dark).\n//\n\nimport SwiftUI\nimport UIKit\n\npublic enum MediaverseColor {\n${lines.join('\n')}\n}\n\npublic enum MediaverseUIColor {\n${uiLines.join('\n')}\n}\n`
  );
}

// ---------- run ----------
rmSync('build', { recursive: true, force: true });
const colorsByTheme = {};

for (const theme of THEMES) {
  const sd = new StyleDictionary({
    source: [...SHARED, `tokens/semantic.${theme}.json`],
    hooks,
    preprocessors: ['figma/typography'],
    platforms: platforms(theme),
    log: { warnings: 'warn', verbosity: 'default', errors: { brokenReferences: 'throw' } }
  });
  for (const platform of Object.keys(sd.platforms)) {
    if (platform !== 'ios-colors') await sd.buildPlatform(platform);
  }

  const { allTokens } = await sd.getPlatformTokens('ios-colors');
  colorsByTheme[theme] = new Map(allTokens.filter(isThemedColor).map((t) => [iosName(t), t.$value]));
}

writeIosColors(colorsByTheme);
console.log('\n✔︎ iOS: build/ios/Colors.xcassets, build/ios/MediaverseColor.swift');
