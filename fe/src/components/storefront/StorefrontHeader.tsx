import LanguageSwitch from '@/components/ui/LanguageSwitch';
import Icon from '@/components/ui/Icon';
import type { StorefrontNavPage } from '@/hooks/storefront/StorefrontRenderContext';
import { useCart } from '@/hooks/useCart';
import { cn } from '@/lib/cn';
import type { BrandPublicView } from '@/types/brand';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';

type StorefrontHeaderProps = {
  brand: BrandPublicView;
  basePath: string;
  navPages: StorefrontNavPage[];
};

type NavLink = { id: string; label: string; href: string };

// Where each page of the active release is reached on the live store.
// The PRODUCT page needs a product slug, so it is opened from product cards instead.
function toNavLinks(
  navPages: StorefrontNavPage[],
  basePath: string,
): NavLink[] {
  const links: NavLink[] = [];
  const seen = new Set<string>();
  // Home first, then the product list, then the other pages in release order.
  const rank = (type: StorefrontNavPage['type']) =>
    type === 'HOME' ? 0 : type === 'COLLECTION' ? 1 : 2;
  const ordered = [...navPages].sort((x, y) => rank(x.type) - rank(y.type));
  for (const page of ordered) {
    let href: string | null;
    if (page.type === 'HOME') href = basePath;
    else if (page.type === 'COLLECTION') href = `${basePath}/products`;
    else if (page.type === 'PRODUCT') href = null;
    else href = `${basePath}/${page.slug.replace(/^\/+|\/+$/g, '')}`;
    if (!href || seen.has(href)) continue;
    seen.add(href);
    links.push({ id: page.id, label: page.name, href });
  }
  return links;
}

function isActiveLink(href: string, basePath: string, currentPath: string) {
  if (href === basePath) return currentPath === basePath;
  // The product list also covers /collections/<slug> and /products/<slug>.
  if (href === `${basePath}/products`) {
    return (
      currentPath.startsWith(`${basePath}/products`) ||
      currentPath.startsWith(`${basePath}/collections`)
    );
  }
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

/**
 * Store header on the live storefront: shop name, the release's pages, a way back
 * to the marketplace and the shared cart. Colours and fonts follow the vendor theme.
 */
export default function StorefrontHeader({
  brand,
  basePath,
  navPages,
}: StorefrontHeaderProps) {
  const t = useTranslations('storefront.header');
  const router = useRouter();
  const { count } = useCart();
  const currentPath = decodeURIComponent(
    router.asPath.split(/[?#]/)[0].replace(/\/+$/, ''),
  );
  const decodedBase = decodeURIComponent(basePath);
  const links = toNavLinks(navPages, basePath);
  const cartLabel = count > 0 ? t('cartWithCount', { count }) : t('cart');

  const navItems = links.map((link) => {
    const active = isActiveLink(
      decodeURIComponent(link.href),
      decodedBase,
      currentPath,
    );
    return (
      <Link
        key={link.id}
        href={link.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'shrink-0 whitespace-nowrap py-1 text-body-sm underline-offset-8 transition-colors hover:text-(--color-text-primary)',
          active
            ? 'font-semibold text-(--color-text-primary) underline decoration-primary decoration-2'
            : 'text-(--color-text-secondary)',
        )}
      >
        {link.label}
      </Link>
    );
  });

  return (
    <header className='sticky top-0 z-40 border-b border-border bg-(--color-background,var(--color-page))'>
      <div className='mx-auto flex max-w-page items-center gap-6 px-4 py-3 md:px-8'>
        <Link href={basePath} className='flex min-w-0 items-center gap-3'>
          {brand.logoUrl && (
            <Image
              unoptimized
              src={brand.logoUrl}
              alt=''
              width={40}
              height={40}
              className='size-10 shrink-0 rounded-full object-cover'
            />
          )}
          <span className='truncate font-heading text-h5 font-semibold text-(--color-text-primary)'>
            {brand.name}
          </span>
        </Link>

        <nav
          aria-label={t('navAria', { name: brand.name })}
          className='hidden flex-1 items-center gap-6 lg:flex'
        >
          {navItems}
        </nav>

        <div className='ml-auto flex shrink-0 items-center gap-2 sm:gap-4'>
          <LanguageSwitch />
          <Link
            href='/'
            className='hidden text-meta font-medium uppercase text-(--color-text-secondary) hover:text-(--color-text-primary) sm:inline'
          >
            Bakers Marketplace
          </Link>
          <Link
            href='/cart'
            aria-label={cartLabel}
            className='relative grid size-10 place-items-center rounded-full text-(--color-text-primary) hover:bg-(--color-surface) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          >
            <Icon name='cart' className='size-6' />
            {count > 0 && (
              <span
                aria-hidden
                className='absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-micro font-semibold text-(--color-primary-foreground)'
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Phones and tablets: the page links scroll sideways under the shop name. */}
      {links.length > 0 && (
        <nav
          aria-label={t('navAria', { name: brand.name })}
          className='flex gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:gap-6 md:px-8 lg:hidden'
        >
          {navItems}
        </nav>
      )}
    </header>
  );
}
