# 🎨 Mediaverse Styles

Design tokens for Mediaverse. The source of truth is **Figma variables** (Dark and Light themes); this repo turns them into code for CSS, iOS and Android with **Style Dictionary 5**.

## 🧱 Three tiers

```
Tier 1  Primitive   color/grey/800 = #181818
           ↑
Tier 2  Semantic    color/fill/inverse = {color.grey.200} (Dark) / {color.grey.800} (Light)
           ↑
Tier 3  Component   button/filled/background = {color.fill.inverse}
```

- **Primitives** hold raw values. They are not used directly in designs or apps.
- **Semantic** tokens name a role (`text/primary`, `surface/field`) and are the only tier with themes.
- **Component** tokens name a part of one component. They have no modes: they point to semantic tokens, so they follow Dark / Light automatically. Today: Button, Icon button, Vertical button.

Screens use semantic tokens. Components use component tokens, so a component can be tuned without touching other components.

## ▶️ Usage

Requires Node.js 22 or newer.

```bash
npm ci
npm run lint    # check the tokens (Terrazzo), both themes
npm run build   # generate build/ (Style Dictionary)
```

Generated files are written to `build/`. Do not edit them by hand: change the variables in Figma, export, and rebuild.
A GitHub Action runs the lint and the build on every pull request. It fails if a check fails or if `build/` is out of date.

## ✅ Token checks (Terrazzo)

[Terrazzo](https://terrazzo.app) checks the tokens before they are built; Style Dictionary still generates every output. The rules live in `lint/rules.js` and run once per theme, because the Dark and Light files use the same token names.

| Check | Rule | What it catches |
|---|---|---|
| **Contrast** | `a11y/min-contrast` | 55 foreground / background pairs, checked in Dark and Light: 4.5:1 for text, 3:1 for large text, icons, borders and indicators (WCAG 2.2 AA). Disabled states are exempt and not listed |
| **Naming** | `core/consistent-naming` | Names must be kebab-case (`on-field-secondary`). Text styles keep their Figma names (`typography.body.extra large.fontSize`) |
| **Descriptions** | `core/descriptions` | Every semantic, component and gradient token needs a description |
| **Duplicates** | `core/duplicate-values` | Two primitive colors with the same value |
| **Types** | `core/required-type`, `core/valid-color` | Every token has a `$type`; colors are valid |

When a pair fails, the output names it:

```
✗ light:
  lint:a11y/min-contrast: color.text.tertiary on color.surface.base failed; expected 4.5, got 2.52 (AA)
```

**Adding a pair:** when a new text/background combination is designed, add it to `contrastPairs` in `lint/rules.js`.

**Not checked yet:** the export writes hex colors and unitless px numbers, while the DTCG 2025.10 format uses objects (`{ "value": 16, "unit": "px" }`). Until the export moves to that format, `core/valid-dimension` is off and `a11y/min-font-size` cannot run. Translucent colors (`text-overlay/*`) are not checked, because Terrazzo does not blend alpha with the background.

## 🧩 Figma setup

Every single value lives in a **variable**. **Styles** only bundle variables into something a designer applies in one click.

| Figma | Content |
|---|---|
| Variables · **Primitives** | Raw colors (grey scale, red, alpha). Hidden from publishing |
| Variables · **Semantic** (modes Dark, Light) | Role-based colors, e.g. `text/primary`, `surface/field`. Names describe the role, never the theme |
| Variables · **Typography** | Font family, font styles, font sizes, line heights |
| Variables · **Layout** | Spacing, radius, grid columns / gutter / margin |
| Variables · **Components** (one mode) | Component tokens, e.g. `button/filled/background → color/fill/inverse`, `button/radius → radius/full` |
| **Text styles** | Font family, style, size and line height bound to Typography variables (letter spacing is set per style) |
| **Grid styles** | Columns, gutter and margin bound to Layout variables |
| **Gradient styles** | `gradient/*`, every stop bound to a `color/scrim/*` variable |

There are no color styles: colors are applied as variables, so a frame switches theme by setting the Semantic mode.

## 🔄 Updating tokens from Figma

1. Change the variables in Figma (collections **Primitives**, **Semantic** with modes Dark / Light, **Typography**, **Layout**, **Components**).
2. Export them as DTCG JSON into `tokens/`, one file per collection and mode (see below). Keep the aliases as references like `{color.grey.800}`, not hex values.
3. On a new branch, run `npm run build`, and open a pull request. The diff shows exactly which tokens changed.

Automatic sync from Figma needs the Figma Variables REST API, which is only available on the Enterprise plan, so the export is a manual step.

## 🗂 Token files

| File | Figma source | Content |
|---|---|---|
| `tokens/primitives.json` | Primitives collection | Raw colors: grey scale, red, alpha. Not used directly in designs |
| `tokens/semantic.dark.json` | Semantic collection, Dark mode | Role-based colors pointing to primitives, e.g. `text/primary → {color.grey.200}` |
| `tokens/semantic.light.json` | Semantic collection, Light mode | The same names with Light values, e.g. `text/primary → {color.grey.800}` |
| `tokens/typography.json` | Typography collection + text styles | Font family, sizes, line heights, and one group per text style |
| `tokens/layout.json` | Layout collection | Spacing, radius, grid columns / gutter / margin |
| `tokens/components.json` | Components collection | Component tokens; values reference semantic and layout tokens |
| `tokens/gradient.json` | Gradient paint styles | Scrim gradients; the stops reference `color/scrim/*` |

Both semantic files must contain the same token names. Developers use one name, the platform picks the theme.

## 📦 Output

| Folder | For | Files |
|---|---|---|
| `build/css/` | Web | `tokens.css` (all tokens, Dark theme on `:root`), `theme-light.css` (`[data-theme="light"]`), `theme-dark.css` (`[data-theme="dark"]`), `typography.css` (one class per text style) |
| `build/scss/` | Sass projects (optional) | `_tokens.scss`: one `$variable` per token pointing at the CSS variable, one `@mixin` per text style |
| `build/web/` | React, any JS / TS | `tokens.js` + `tokens.d.ts`: typed token tree whose values are CSS variables, `setTheme()` |
| `build/ios/` | iOS | `Colors.xcassets` (every color with a Dark appearance), `MediaverseColor.swift` (SwiftUI `Color` + `UIColor`), `MediaverseSize.swift` |
| `build/android/` | Android XML views | `values/colors.xml` (Light), `values-night/colors.xml` (Dark), `values/dimens.xml`, `values/letter_spacing.xml` |
| `build/android-compose/` | Jetpack Compose | `MediaverseDarkColors.kt`, `MediaverseLightColors.kt`, `MediaverseDimensions.kt` |
| `build/json/` | Docs and other tools | `tokens.dark.json`, `tokens.light.json` (resolved values) |

### Themes per platform

- **Web**: load `tokens.css` and `theme-light.css`, then switch with `<html data-theme="light">`. The Light file only redefines the semantic colors and points them at the primitives, e.g. `--color-text-primary: var(--color-grey-800)`. Component colors point at semantic ones (`--button-filled-background: var(--color-fill-inverse)`) and are repeated in each theme file, so they also switch correctly inside a nested `data-theme` section (CSS resolves `var()` where a variable is declared). (The build warns that the theme files reference tokens outside the file; that is intended.)
- **iOS**: add `Colors.xcassets` to the app. `MediaverseColor.textPrimary` and `MediaverseColor.buttonFilledBackground` follow the system appearance automatically.
- **Android**: copy the `values` and `values-night` folders into `res/`. `@color/color_text_primary` follows the system dark mode automatically.
- **Compose**: pick `MediaverseDarkColors` or `MediaverseLightColors` with `isSystemInDarkTheme()`.

### Text styles on the web

Use the classes from `typography.css`, e.g. `class="font-body-large"`. They include letter spacing and text case, which the CSS `font` shorthand cannot hold.

## ⚛️ React

The package works in any React app (Vite, Next.js, Create React App). It is not published to npm; install it from GitHub:

```bash
npm install github:anastasiiawebdev/mediaverse_styles
```

**1. Global styles**, once in the app entry (`main.tsx`, or `app/layout.tsx` in Next.js):

```ts
import '@mediaverse/tokens/css';            // all tokens, Dark on :root
import '@mediaverse/tokens/css/light';      // [data-theme="light"]
import '@mediaverse/tokens/css/typography'; // .font-body-large, …
```

**2. Component styles** with CSS Modules (or plain CSS, styled-components, emotion: anything that reads CSS variables):

```css
/* Button.module.css */
.filled {
  background: var(--button-filled-background);
  color: var(--button-filled-label);
  border-radius: var(--button-radius);
  padding-block: var(--button-padding-y);
}
.filled:hover { background: var(--button-filled-background-hover); }
.filled:focus-visible { outline: 2px solid var(--button-focus-ring); }
```

```tsx
import styles from './Button.module.css';

export function Button({ children }: { children: React.ReactNode }) {
  return <button className={`${styles.filled} font-label-large`}>{children}</button>;
}
```

**3. Tokens in TypeScript** with autocomplete. Values are CSS variables, so they follow the theme:

```tsx
import { tokens } from '@mediaverse/tokens';

<div style={{ background: tokens.color.surface.overlay, borderRadius: tokens.radius['8'] }} />
```

**4. Theme switching** with a small hook:

```tsx
import { useEffect, useState } from 'react';
import { setTheme, type Theme } from '@mediaverse/tokens';

export function useTheme(initial: Theme = 'dark') {
  const [theme, set] = useState<Theme>(initial);
  useEffect(() => setTheme(theme), [theme]);
  return [theme, set] as const;
}
```

Changing `data-theme` on `<html>` restyles the whole page in the browser; React does not re-render components for it. In Next.js, render `<html data-theme="…">` on the server (from a cookie), so the page does not flash Dark before switching.

**Sass users:** `@use '@mediaverse/tokens/scss' as tokens;` gives `tokens.$button-filled-background` and text-style mixins like `@include tokens.font-body-large;`.

**Tailwind:** not generated yet. A preset that maps class names to these CSS variables (e.g. `bg-button-filled-background`) can be added if the project uses Tailwind.

## 📖 Storybook

A React `Button` built from the component tokens, documented in Storybook.

```bash
npm run build            # Storybook reads the generated CSS and JS from build/
npm run storybook        # http://localhost:6006
npm run build-storybook  # static site in storybook-static/
```

| Story | Shows |
|---|---|
| Filled, Outlined, Without Icon, Disabled, Full Width | Each variant with controls for label, icon, style and state |
| All States | Every Style × State combination, like the Figma component set |
| Dark And Light | The state matrix in both themes side by side |
| Tokens | The `button/*` component tokens with swatches |

- **Theme switch**: the toolbar's *Theme* menu sets `data-theme` on `<html>`, the same switch an app uses.
- **Accessibility**: the a11y panel runs axe on every story. Both themes currently report no violations.
- **Files**: `components/Button/` (component, CSS Module, stories), `components/icons/PenIcon.tsx` (exported from Figma), `.storybook/` (config, theme switch).

The component uses only `--button-*` tokens. One value is not a token yet: side padding. Figma uses a fixed 343px width without side padding; in code the width follows the label, so the CSS falls back to `spacing/24` until a `button/padding-x` token exists.

## 📏 Units

Figma exports sizes as unitless **px** numbers. Each platform gets its native unit:

| Value | CSS | iOS | Android |
|---|---|---|---|
| Font size, line height | `px` | pt (`CGFloat`) | `sp` (scales with the user's font-size setting) |
| Letter spacing | `px` | pt (`CGFloat`) | `em`, relative to the font size (0.09px on 18px text → `0.005`) |
| Other sizes | `px` | pt (`CGFloat`) | `dp` |

Text properties with their default value (`fontStyle: normal`, `textCase: none`, `textDecoration: none`) are left out of the platform files. `build/json/` keeps everything.

## 🛠 Project structure

```
tokens/                       # Source tokens exported from Figma variables (DTCG format)
scripts/build.js              # Runs Style Dictionary once per theme, writes the iOS asset catalog
scripts/transform.js          # Custom preprocessor, transforms and formats
components/                   # React components using the tokens, with Storybook stories
.storybook/                   # Storybook config and Dark/Light theme switch
lint/                         # Terrazzo lint: rules.js (shared rules, contrast pairs), one config per theme, run.js
.github/workflows/build.yml   # CI: lint + build check
build/                        # Generated output (committed)
```

Custom hooks in `scripts/transform.js`:

- **Preprocessor** `figma/typography`: marks font sizes and line heights for `sp`, computes letter spacing in `em`
- **Transforms**: sizes to `px` for CSS, gradients → `linear-gradient(...)`, letter spacing → Compose `.em`
- **Formats**: CSS typography classes, Android letter-spacing floats
