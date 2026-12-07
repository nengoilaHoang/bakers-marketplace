import type { FontType, ThemeSettings } from '@/types/theme-settings';

// Weight axis each Google family offers (css2 API rejects weights a family lacks).
const GOOGLE_FONT_WEIGHTS: Partial<Record<FontType, string>> = {
  Inter: '100..900',
  Geist: '100..900',
  'Plus Jakarta Sans': '200..800',
  Manrope: '200..800',
  Figtree: '300..900',
  'DM Sans': '100..900',
  Roboto: '100..900',
  'Open Sans': '300..800',
  Outfit: '100..900',
  Lexend: '100..900',
  Montserrat: '100..900',
  Poppins: '100;200;300;400;500;600;700;800;900',
  'Space Grotesk': '300..700',
  'Bricolage Grotesque': '200..800',
  Syne: '400..800',
  Epilogue: '100..900',
  'Albert Sans': '100..900',
  'Instrument Serif': '400',
  'Playfair Display': '400..900',
  'DM Serif Display': '400',
  Fraunces: '100..900',
  Merriweather: '300..900',
  Newsreader: '200..800',
  'Bodoni Moda': '400..900',
  Lora: '400..700',
  'JetBrains Mono': '100..800',
  'Fira Code': '300..700',
  'Geist Mono': '100..900',
  'Space Mono': '400;700',
  'IBM Plex Mono': '100;200;300;400;500;600;700',
  'Source Code Pro': '200..900',
};

const SERIF_FONTS = new Set<string>([
  'Times New Roman',
  'Times',
  'Georgia',
  'Garamond',
  'Cambria',
  'Baskerville',
  'Palatino',
  'Palatino Linotype',
  'Book Antiqua',
  'Didot',
  'Bodoni MT',
  'Constantia',
  'Big Caslon',
  'Copperplate',
  'Instrument Serif',
  'Playfair Display',
  'DM Serif Display',
  'Fraunces',
  'Merriweather',
  'Newsreader',
  'Bodoni Moda',
  'Lora',
]);

const MONO_FONTS = new Set<string>([
  'Courier New',
  'Courier',
  'Lucida Console',
  'Monaco',
  'Consolas',
  'Menlo',
  'Andale Mono',
  'JetBrains Mono',
  'Fira Code',
  'Geist Mono',
  'Space Mono',
  'IBM Plex Mono',
  'Source Code Pro',
]);

const CURSIVE_FONTS = new Set<string>([
  'Comic Sans MS',
  'Brush Script MT',
  'Papyrus',
]);

/** CSS font-family stack with a generic fallback, so a missing font never drops to Times. */
export function fontStack(font?: string | null): string | undefined {
  if (!font) return undefined;
  let generic = 'sans-serif';
  if (SERIF_FONTS.has(font)) generic = 'serif';
  else if (MONO_FONTS.has(font)) generic = 'monospace';
  else if (CURSIVE_FONTS.has(font)) generic = 'cursive';
  return `"${font}", ${generic}`;
}

/** One Google Fonts stylesheet URL per theme family (separate, so one bad family cannot block the other). */
export function themeFontHrefs(
  themeSettings?: ThemeSettings | null,
): string[] {
  const typography = themeSettings?.typography;
  if (!typography) return [];
  const families = new Set<FontType>([
    typography.headingFont,
    typography.bodyFont,
  ]);
  const hrefs: string[] = [];
  for (const family of families) {
    const weights = GOOGLE_FONT_WEIGHTS[family];
    if (!weights) continue;
    const name = family.replaceAll(' ', '+');
    hrefs.push(
      `https://fonts.googleapis.com/css2?family=${name}:wght@${weights}&display=swap`,
    );
  }
  return hrefs;
}
