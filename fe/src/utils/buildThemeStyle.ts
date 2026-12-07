import type { ThemeSettings } from '@/types/theme-settings';
import type { CSSProperties } from 'react';
import { fontStack } from './themeFonts';

export function buildThemeStyle(
  themeSettings?: ThemeSettings | null,
): CSSProperties {
  if (!themeSettings) return {};
  const { colorPalette, typography } = themeSettings;

  return {
    '--color-background': colorPalette.colorBackground,
    '--color-surface': colorPalette.colorSurface,
    '--color-border': colorPalette.colorBorder,
    '--color-text-primary': colorPalette.colorTextPrimary,
    '--color-text-secondary': colorPalette.colorTextSecondary,
    '--color-primary': colorPalette.colorPrimary,
    '--color-primary-foreground': colorPalette.colorPrimaryForeground,
    '--color-secondary': colorPalette.colorSecondary,
    '--color-secondary-foreground': colorPalette.colorSecondaryForeground,
    '--color-accent': colorPalette.colorAccent,
    '--color-accent-foreground': colorPalette.colorAccentForeground,
    '--font-heading': fontStack(typography.headingFont),
    '--font-body': fontStack(typography.bodyFont),
    '--font-heading-weight': typography.headingWeight,
    '--font-body-weight': typography.bodyWeight,
    '--font-heading-line-height': typography.headingLineHeight,
    '--font-body-line-height': typography.bodyLineHeight,
    '--font-heading-letter-spacing': `${typography.headingLetterSpacing}em`,
    '--font-body-letter-spacing': `${typography.bodyLetterSpacing}em`,
    fontFamily: fontStack(typography.bodyFont),
    fontWeight: typography.bodyWeight,
    lineHeight: typography.bodyLineHeight,
    letterSpacing: `${typography.bodyLetterSpacing}em`,
  } as CSSProperties;
}

// Palette tokens picked in the inspector are stored by name (e.g. 'colorAccent');
// map them to the theme CSS variable so the canvas and the live store follow the palette.
const PALETTE_TOKEN_VARS: Record<string, string> = {
  colorBackground: '--color-background',
  colorSurface: '--color-surface',
  colorBorder: '--color-border',
  colorTextPrimary: '--color-text-primary',
  colorTextSecondary: '--color-text-secondary',
  colorPrimary: '--color-primary',
  colorPrimaryForeground: '--color-primary-foreground',
  colorSecondary: '--color-secondary',
  colorSecondaryForeground: '--color-secondary-foreground',
  colorAccent: '--color-accent',
  colorAccentForeground: '--color-accent-foreground',
};

export function resolveThemeColor(value?: string | null): string | undefined {
  if (!value) return undefined;
  const cssVar = PALETTE_TOKEN_VARS[value];
  return cssVar ? `var(${cssVar})` : value;
}
