import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'filled' | 'outlined';

/** Visual states that Storybook can show without hovering or clicking. */
export type ButtonForcedState = 'hovered' | 'focused' | 'pressed';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Figma: Style. Filled for the main action (Play), Outlined for secondary ones (More info). */
  variant?: ButtonVariant;
  /** Figma: Icon + Change icon. A 24px icon in front of the label; it takes the label's color. */
  icon?: ReactNode;
  /** Stretch to the parent's width (like Fill in Figma auto layout). */
  fullWidth?: boolean;
  /**
   * Shows a state as if the user were interacting. Only for documentation and
   * visual tests; in an app, hover, focus and pressed come from the browser.
   */
  forcedState?: ButtonForcedState;
  children: ReactNode;
}

/**
 * Mediaverse Button. Every color, radius and spacing value is a component
 * token (`--button-*`), which points to a semantic token, so it follows
 * Dark / Light automatically.
 */
export function Button({ variant = 'filled', icon, fullWidth = false, forcedState, className, children, type = 'button', ...rest }: ButtonProps) {
  const classes = [
    styles.button,
    styles[variant],
    fullWidth && styles.fullWidth,
    forcedState && styles[`is-${forcedState}`],
    className
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <span className={styles.label}>{children}</span>
    </button>
  );
}
