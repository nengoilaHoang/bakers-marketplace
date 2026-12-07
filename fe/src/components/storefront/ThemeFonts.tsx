import type { ThemeSettings } from '@/types/theme-settings';
import { themeFontHrefs } from '@/utils/themeFonts';
import Head from 'next/head';

type ThemeFontsProps = Readonly<{
  themeSettings?: ThemeSettings | null;
}>;

/**
 * Loads the storefront theme's Google fonts. The links go into the page head;
 * the editor canvas iframe copies head stylesheets, so it picks them up too.
 */
export default function ThemeFonts({ themeSettings }: ThemeFontsProps) {
  const hrefs = themeFontHrefs(themeSettings);
  if (hrefs.length === 0) return null;
  return (
    <Head>
      <link
        key='storefront-fonts-preconnect'
        rel='preconnect'
        href='https://fonts.gstatic.com'
        crossOrigin='anonymous'
      />
      {hrefs.map((href, idx) => (
        <link
          key={`storefront-font-${idx}`}
          rel='stylesheet'
          href={href}
        />
      ))}
    </Head>
  );
}
