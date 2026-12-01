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
npm run build
```

Generated files are written to `build/`. Do not edit them by hand: change the variables in Figma, export, and rebuild.
A GitHub Action runs the build on every pull request and fails if `build/` is out of date.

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
| `build/scss/` | Angular, any Sass project | `_tokens.scss`: one `$variable` per token pointing at the CSS variable, one `@mixin` per text style |
| `build/web/` | Angular, React, any JS / TS | `tokens.js` + `tokens.d.ts`: typed token tree whose values are CSS variables, `setTheme()` |
| `build/ios/` | iOS | `Colors.xcassets` (every color with a Dark appearance), `MediaverseColor.swift` (SwiftUI `Color` + `UIColor`), `MediaverseSize.swift` |
| `build/android/` | Android XML views | `values/colors.xml` (Light), `values-night/colors.xml` (Dark), `values/dimens.xml`, `values/letter_spacing.xml` |
| `build/android-compose/` | Jetpack Compose | `MediaverseDarkColors.kt`, `MediaverseLightColors.kt`, `MediaverseDimensions.kt` |
| `build/json/` | Docs and other tools | `tokens.dark.json`, `tokens.light.json` (resolved values) |

### Themes per platform

- **Web**: load `tokens.css` and `theme-light.css`, then switch with `<html data-theme="light">`. The Light file only redefines the semantic colors and points them at the primitives, e.g. `--color-text-primary: var(--color-grey-800)`. Component tokens point at semantic ones (`--button-filled-background: var(--color-fill-inverse)`), so they switch too. (The build warns that the theme files reference tokens outside the file; that is intended.)
- **iOS**: add `Colors.xcassets` to the app. `MediaverseColor.textPrimary` and `MediaverseColor.buttonFilledBackground` follow the system appearance automatically.
- **Android**: copy the `values` and `values-night` folders into `res/`. `@color/color_text_primary` follows the system dark mode automatically.
- **Compose**: pick `MediaverseDarkColors` or `MediaverseLightColors` with `isSystemInDarkTheme()`.

### Text styles on the web

Use the classes from `typography.css`, e.g. `class="font-body-large"`. They include letter spacing and text case, which the CSS `font` shorthand cannot hold.

## 🅰️ Angular

The package works in any Angular app. It is not published to npm; install it from GitHub:

```bash
npm install github:anastasiiawebdev/mediaverse_styles
```

**1. Global styles** in `angular.json` (`projects.<app>.architect.build.options.styles`):

```json
"styles": [
  "node_modules/@mediaverse/tokens/build/css/tokens.css",
  "node_modules/@mediaverse/tokens/build/css/theme-light.css",
  "node_modules/@mediaverse/tokens/build/css/typography.css",
  "src/styles.scss"
]
```

**2. Component styles.** CSS variables pass through Angular's view encapsulation, so components can use them directly, or through the SCSS helpers:

```scss
// button.component.scss
@use '@mediaverse/tokens/scss' as tokens;

.filled {
  background: tokens.$button-filled-background;   // = var(--button-filled-background)
  color: tokens.$button-filled-label;
  border-radius: tokens.$button-radius;
  @include tokens.font-label-large;
  &:hover { background: tokens.$button-filled-background-hover; }
  &:focus-visible { outline: 2px solid tokens.$button-focus-ring; }
}
```

If `@use '@mediaverse/tokens/scss'` does not resolve in your Angular version, use the file path: `@use 'node_modules/@mediaverse/tokens/build/scss/tokens' as tokens;`, or add `node_modules` to `stylePreprocessorOptions.includePaths`.

**3. Theme switching** with a service:

```ts
import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { type Theme } from '@mediaverse/tokens';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  readonly theme = signal<Theme>('dark');

  set(theme: Theme) {
    this.theme.set(theme);
    this.doc.documentElement.dataset['theme'] = theme;
  }
}
```

With server-side rendering, set `data-theme` on `<html>` on the server, so the page does not flash Dark before switching.

**4. Tokens in TypeScript** (charts, canvas, inline styles). Values are CSS variables, so they follow the theme:

```ts
import { tokens } from '@mediaverse/tokens';
const lineColor = tokens.color.text.secondary; // 'var(--color-text-secondary)'
```

**Angular Material:** Material components use their own `--mat-sys-*` tokens. To make them follow Mediaverse, map them to these variables in a theme override, e.g. `primary: var(--color-fill-inverse)`, `surface: var(--color-surface-base)`. The mapping needs a design decision per role, so it is not generated yet.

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
.github/workflows/build.yml   # CI build check
build/                        # Generated output (committed)
```

Custom hooks in `scripts/transform.js`:

- **Preprocessor** `figma/typography`: marks font sizes and line heights for `sp`, computes letter spacing in `em`
- **Transforms**: sizes to `px` for CSS, gradients → `linear-gradient(...)`, letter spacing → Compose `.em`
- **Formats**: CSS typography classes, Android letter-spacing floats
