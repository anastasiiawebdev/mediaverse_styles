import type { Preview } from '@storybook/react-vite';
import { useEffect } from 'react';

// The generated token CSS: every token on :root (Dark), plus the theme files.
import '../build/css/tokens.css';
import '../build/css/theme-dark.css';
import '../build/css/theme-light.css';
import '../build/css/typography.css';
import './preview.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Mediaverse theme (Figma Semantic mode)',
      toolbar: {
        title: 'Theme',
        icon: 'contrast',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' }
        ],
        dynamicTitle: true
      }
    }
  },
  initialGlobals: { theme: 'dark' },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme ?? 'dark';
      // Same switch an app uses: data-theme on <html>
      useEffect(() => {
        document.documentElement.dataset.theme = theme;
      }, [theme]);
      return <Story />;
    }
  ],
  parameters: {
    backgrounds: { disable: true }, // the page background comes from surface/base
    controls: { expanded: true },
    // Accessibility panel: axe checks every story. 'error' makes violations fail automated story tests (when added).
    a11y: { test: 'error' }
  }
};

export default preview;
