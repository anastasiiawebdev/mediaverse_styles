// Shared Terrazzo lint rules. lint/dark.config.js and lint/light.config.js run
// them once per theme, because the Dark and Light semantic files use the same
// token names and only one theme can be loaded at a time.
//
// Docs: https://terrazzo.app/docs/linting

// Same files and order as scripts/build.js; the theme file is passed in.
export const tokenFiles = (theme) => [
  './tokens/primitives.json',
  './tokens/typography.json',
  './tokens/layout.json',
  `./tokens/semantic.${theme}.json`,
  './tokens/components.json',
  './tokens/gradient.json'
];

// ---------- contrast pairs (WCAG 2.2 AA) ----------
// Text needs 4.5:1. `largeText: true` lowers the minimum to 3:1, which is also
// the minimum for UI shapes and borders (WCAG 1.4.11), so non-text pairs use it.
// Disabled states are exempt from contrast rules and are not listed.
// Translucent colors (text-overlay/*) are not listed: the check does not blend
// alpha with the background, so the result would be too optimistic.
const text = (foreground, ...backgrounds) => backgrounds.map((background) => ({ foreground, background }));
const large = (foreground, ...backgrounds) => backgrounds.map((background) => ({ foreground, background, largeText: true }));
const ui = large;

const PAGE = ['color.surface.base', 'color.surface.overlay', 'color.surface.raised'];

export const contrastPairs = [
  // Text on page surfaces
  ...text('color.text.primary', ...PAGE),
  ...text('color.text.secondary', ...PAGE),
  ...text('color.text.tertiary', 'color.surface.base', 'color.surface.overlay'),
  ...large('color.text.tertiary', 'color.surface.raised'), // rule: large text only on raised
  ...text('color.text.error', ...PAGE),
  ...text('color.text.primary-hover', 'color.surface.base'),

  // Text on its own surface
  ...text('color.text.on-inverse', 'color.fill.inverse', 'color.fill.inverse-hover'),
  ...text('color.text.on-field', 'color.surface.field'),
  ...text('color.text.on-field-secondary', 'color.surface.field'),
  ...text('color.text.on-field-error', 'color.surface.field'),
  ...text('color.text.on-page', 'color.surface.page'),
  ...text('color.on-media', 'color.scrim.100'),

  // Icons, borders and indicators (3:1)
  ...ui('color.icon.primary', ...PAGE),
  ...ui('color.icon.primary-hover', 'color.surface.base'),
  ...ui('color.icon.on-field', 'color.surface.field'),
  ...ui('color.icon.on-inverse', 'color.fill.inverse'),
  ...ui('color.fill.inverse', 'color.surface.base'),
  ...ui('color.fill.strong', 'color.fill.subtle'),
  ...ui('color.border.strong', ...PAGE),
  ...ui('color.border.default', ...PAGE),
  ...ui('color.border.focus', 'color.surface.base'),

  // Components
  ...text('button.filled.label', 'button.filled.background', 'button.filled.background-hover'),
  ...ui('button.filled.icon', 'button.filled.background', 'button.filled.background-hover'),
  ...ui('button.filled.background', 'color.surface.base'),
  ...text('button.outlined.label', 'color.surface.base'),
  ...text('button.outlined.label-hover', 'color.surface.base'),
  ...ui('button.outlined.icon', 'color.surface.base'),
  ...ui('button.outlined.border', 'color.surface.base'),
  ...ui('button.outlined.border-hover', 'color.surface.base'),
  ...ui('button.focus-ring', 'color.surface.base'),
  ...ui('icon-button.icon', 'color.surface.base', 'icon-button.background-hover'),
  ...ui('icon-button.border', 'color.surface.base'),
  ...ui('icon-button.focus-ring', 'color.surface.base'),
  ...text('vertical-button.label', 'color.surface.base', 'vertical-button.background-pressed'),
  ...ui('vertical-button.icon', 'color.surface.base', 'vertical-button.background-pressed'),
  ...ui('vertical-button.focus-ring', 'color.surface.base')
];

// ---------- naming ----------
// kebab-case segments (`on-field-secondary`, `2xl`). Text styles keep the Figma
// names with spaces (`typography.body.extra large`) and camelCase properties
// (`fontSize`), which match the Figma text style panel.
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const STYLE_NAME = /^[a-z0-9]+( [a-z0-9]+)*$/;
const CAMEL = /^[a-z]+([A-Z][a-z]+)*$/;
const isValidName = (id) => {
  const parts = id.split('.');
  if (parts[0] === 'typography') {
    return parts.slice(1, -1).every((p) => STYLE_NAME.test(p)) && CAMEL.test(parts.at(-1));
  }
  if (parts[0] === 'gradient') return parts.slice(1).every((p) => STYLE_NAME.test(p));
  return parts.every((p) => KEBAB.test(p));
};

const PRIMITIVE_COLORS = ['color.grey.*', 'color.red.*', 'color.black', 'color.alpha.*'];
const NOT_PRIMITIVE_COLORS = [
  'color.text.**', 'color.surface.**', 'color.fill.**', 'color.icon.**', 'color.border.**', 'color.on-media',
  'color.text-overlay.**', 'color.media-overlay.**', 'color.scrim.**',
  'button.**', 'icon-button.**', 'vertical-button.**', 'gradient.**',
  'font.**', 'spacing.**', 'radius.**', 'grid.**', 'typography.**'
];

export const rules = {
  // Accessibility
  'a11y/min-contrast': ['error', { level: 'AA', pairs: contrastPairs }],
  // Not enabled: 'a11y/min-font-size' only reads DTCG typography tokens with
  // units ({ "value": 8, "unit": "px" }). Turn it on after the format migration.

  // Structure
  'core/required-type': 'error',
  // Terrazzo reports a token when the custom function returns true, so it returns "is invalid"
  'core/consistent-naming': ['error', { format: (id) => !isValidName(id) }],
  // Tokens people pick from (semantic, component, gradient) must say what they are for.
  // Globs use "." as separator: `*` is one level, `**` any depth.
  'core/descriptions': ['error', { ignore: [...PRIMITIVE_COLORS, 'font.**', 'spacing.**', 'radius.**', 'grid.**', 'typography.**'] }],
  // Two primitive colors with the same value are almost always a mistake (see grey/400 vs grey/500).
  // Only primitives are checked: semantic and component tokens point to the same primitive on purpose.
  'core/duplicate-values': ['error', { ignore: NOT_PRIMITIVE_COLORS }],

  // Format: today's export writes hex colors and unitless px numbers. Accept them
  // until the export moves to the DTCG 2025.10 object format.
  'core/valid-color': ['error', { legacyFormat: true }],
  'core/valid-dimension': 'off'
};
