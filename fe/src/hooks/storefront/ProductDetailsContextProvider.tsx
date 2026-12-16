import { ApiError } from '@/lib/api';
import { getProductBySlug } from '@/services/products';
import type { Product } from '@/types/product';
import { useTranslations } from 'next-intl';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type ProductDetailsContextValue = {
  product: Product | null;
  isLoading: boolean;
  error: string | null;
};

const ProductDetailsContext = createContext<ProductDetailsContextValue | null>(
  null,
);

type ProductDetailsContextProviderProps = Readonly<{
  product?: Product | null;
  slug?: string;
  children: ReactNode;
}>;

export function ProductDetailsContextProvider({
  product: initialProduct,
  slug,
  children,
}: ProductDetailsContextProviderProps) {
  const t = useTranslations('storefront.product');
  // error: the server's message, or true when there is none (shown as a fallback in the current language)
  const [fetched, setFetched] = useState<{
    slug: string;
    product: Product | null;
    error: string | true | null;
  } | null>(null);

  const shouldFetch = Boolean(slug && initialProduct === undefined);

  useEffect(() => {
    if (!shouldFetch || !slug) return;
    let ignore = false;

    getProductBySlug(slug)
      .then(({ data }) => {
        if (!ignore) {
          setFetched({ slug, product: data, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          setFetched({
            slug,
            product: null,
            error: err instanceof ApiError ? err.message : true,
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [shouldFetch, slug]);

  const currentFetch = shouldFetch && fetched?.slug === slug ? fetched : null;
  const value: ProductDetailsContextValue = useMemo(
    () => ({
      product: initialProduct ?? currentFetch?.product ?? null,
      isLoading: shouldFetch && !currentFetch,
      error:
        currentFetch?.error === true
          ? t('loadFailed')
          : (currentFetch?.error ?? null),
    }),
    [currentFetch, initialProduct, shouldFetch, t],
  );

  return (
    <ProductDetailsContext.Provider value={value}>
      {children}
    </ProductDetailsContext.Provider>
  );
}

export function useProductDetails() {
  const context = useContext(ProductDetailsContext);
  if (!context) {
    throw new Error(
      'useProductDetails must be used within a ProductDetailsContextProvider',
    );
  }
  return context;
}

export function useOptionalProductDetails() {
  return useContext(ProductDetailsContext);
}
