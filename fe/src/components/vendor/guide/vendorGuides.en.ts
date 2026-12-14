import type { VendorGuide } from './vendorGuides';

// English version of vendorGuides.vi.ts: same ids, videos and timestamps (checked by components/vendor/help/__tests__/contentParity.test.ts).
export const VENDOR_GUIDES_EN: readonly VendorGuide[] = [
  {
    id: 'tao-cua-hang',
    title: 'Set up your storefront',
    description:
      'Newly approved shops already have an empty storefront. This video goes from start to finish: set your logo and domain, pick colors and fonts, drag in a cover image, an intro and a product list, then open the storefront as a customer would.',
    duration: '3 min',
    src: '/videos/storefront-tutorial.mp4',
    poster: '/videos/storefront-tutorial-poster.jpg',
    chapters: [
      { at: 6.7, title: 'Logo and domain' },
      { at: 24.7, title: 'Colors and fonts' },
      { at: 46.7, title: 'Open the page editor, add a cover image' },
      { at: 64.7, title: 'Change the cover image, text and button' },
      { at: 99.7, title: 'Add an intro section' },
      { at: 119.7, title: 'Add a product list' },
      { at: 142.7, title: 'Preview on mobile and save' },
      { at: 165.2, title: 'View the storefront as a customer' },
    ],
  },
];
