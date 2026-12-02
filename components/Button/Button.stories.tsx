import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties, ReactNode } from 'react';
import { tokens } from '../../build/web/tokens.js';
import { PenIcon } from '../icons/PenIcon';
import { Button, type ButtonForcedState, type ButtonVariant } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Primary actions (Play, More info). Figma: **Buttons › Button** (Style × State). ' +
          'Every color, radius and spacing value is a component token (`--button-*`) that points to a semantic token, ' +
          'so the button follows the Dark / Light switch in the toolbar.'
      }
    }
  },
  args: {
    children: 'Label',
    variant: 'filled',
    icon: <PenIcon />,
    disabled: false,
    fullWidth: false
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['filled', 'outlined'] },
    icon: {
      control: 'select',
      options: ['Pen', 'None'],
      mapping: { Pen: <PenIcon />, None: undefined },
      description: 'Figma: Icon + Change icon'
    },
    forcedState: { control: 'select', options: [undefined, 'hovered', 'focused', 'pressed'] },
    children: { control: 'text', description: 'Label' }
  }
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// ---------- single variants ----------
export const Filled: Story = {};

export const Outlined: Story = { args: { variant: 'outlined', children: 'More info' } };

export const WithoutIcon: Story = { args: { icon: undefined, children: 'Play' } };

export const Disabled: Story = { args: { disabled: true } };

export const FullWidth: Story = {
  args: { fullWidth: true },
  decorators: [(Story) => <div style={{ width: 343 }}><Story /></div>],
  parameters: { docs: { description: { story: 'Width 343px, like the mobile component in Figma.' } } }
};

// ---------- all states, like the Figma section ----------
const STATES: { name: string; forced?: ButtonForcedState; disabled?: boolean }[] = [
  { name: 'Enabled' },
  { name: 'Hovered', forced: 'hovered' },
  { name: 'Focused', forced: 'focused' },
  { name: 'Pressed', forced: 'pressed' },
  { name: 'Disabled', disabled: true }
];
const VARIANTS: ButtonVariant[] = ['filled', 'outlined'];

const caption: CSSProperties = {
  font: '400 12px/16px var(--font-family-primary), Arial, sans-serif',
  color: 'var(--color-text-tertiary)'
};

function StateMatrix() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(2, 240px)', gap: '24px 24px', alignItems: 'center' }}>
      <span />
      {VARIANTS.map((v) => <span key={v} style={{ ...caption, textAlign: 'center', textTransform: 'capitalize' }}>{v}</span>)}
      {STATES.map((s) => [
        <span key={s.name} style={caption}>{s.name}</span>,
        ...VARIANTS.map((v) => (
          <Button key={v + s.name} variant={v} icon={<PenIcon />} forcedState={s.forced} disabled={s.disabled} fullWidth>
            Label
          </Button>
        ))
      ])}
    </div>
  );
}

export const AllStates: Story = {
  render: () => <StateMatrix />,
  parameters: {
    docs: { description: { story: 'Every Style × State combination, as in the Figma component set. Hovered, Focused and Pressed are forced for display.' } }
  }
};

// ---------- Dark and Light side by side ----------
function ThemePanel({ theme, children }: { theme: 'dark' | 'light'; children: ReactNode }) {
  return (
    <div data-theme={theme} style={{ background: 'var(--color-surface-base)', padding: 32, borderRadius: 16, display: 'grid', gap: 16 }}>
      <span style={{ ...caption, textTransform: 'capitalize' }}>{theme}</span>
      {children}
    </div>
  );
}

export const DarkAndLight: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      {(['dark', 'light'] as const).map((theme) => (
        <ThemePanel key={theme} theme={theme}>
          <StateMatrix />
        </ThemePanel>
      ))}
    </div>
  ),
  parameters: { layout: 'padded', docs: { description: { story: 'The same component tokens in both themes, independent of the toolbar switch.' } } }
};

// ---------- the component tokens behind the button ----------
type TokenTree = { [key: string]: string | TokenTree };
const flatten = (tree: TokenTree, path: string[] = []): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[[...path, k].join('/'), v] as [string, string]] : flatten(v, [...path, k])));

function TokenTable() {
  const rows = flatten(tokens.button as unknown as TokenTree, ['button']);
  return (
    <table style={{ borderCollapse: 'collapse', font: '400 13px/18px var(--font-family-primary), Arial, sans-serif', color: 'var(--color-text-primary)' }}>
      <thead>
        <tr>{['', 'Token', 'CSS'].map((h) => <th key={h} style={{ ...caption, textAlign: 'left', padding: '8px 16px 8px 0' }}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map(([name, cssVar]) => {
          const isColor = !/radius|gap|padding/.test(name);
          return (
            <tr key={name} style={{ borderTop: '1px solid var(--color-fill-subtle)' }}>
              <td style={{ padding: '8px 16px 8px 0' }}>
                <span style={{ display: 'inline-block', width: 24, height: 24, borderRadius: 6, background: isColor ? cssVar : 'transparent', boxShadow: 'inset 0 0 0 1px var(--color-border-default)' }} />
              </td>
              <td style={{ padding: '8px 16px 8px 0' }}>{name}</td>
              <td style={{ padding: '8px 16px 8px 0', color: 'var(--color-text-secondary)' }}><code>{cssVar}</code></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export const Tokens: Story = {
  render: () => <TokenTable />,
  parameters: { layout: 'padded', docs: { description: { story: 'Component tokens from `build/web/tokens.js`. Swatches follow the toolbar theme.' } } }
};
