import Icon from '@/components/ui/Icon';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import useDebouncedCallback from '@/hooks/useDebounceCallback';
import { cn } from '@/lib/cn';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const ComponentSearchProvider = ({
  children,
}: {
  children: (props: {
    results: string[];
    currentComponentId: string | null;
  }) => React.ReactNode;
}) => {
  const t = useTranslations('storefront.canvas');
  const { state } = useStorefrontLayoutContext();
  const components = Object.values(state.components);

  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [displaySearchBar, setDisplaySearchBar] = useState(false);

  const currentComponentId = results[currentIndex] ?? null;

  const handleSearch = (searchTerm: string) => {
    const trimmedQuery = searchTerm.trim().toLowerCase();
    if (!trimmedQuery) {
      setResults([]);
      setCurrentIndex(0);
      return;
    }

    const nextResults = components
      .filter((c) => c.name.toLowerCase().includes(trimmedQuery))
      .map((c) => c.id)
      .filter(Boolean);

    setResults(nextResults);
    setCurrentIndex(0);
  };

  const handlePrev = () => {
    if (results.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + results.length) % results.length);
  };

  const handleNext = () => {
    if (results.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % results.length);
  };

  const handleClose = () => {
    setQuery('');
    setResults([]);
    setCurrentIndex(0);
    setDisplaySearchBar(false);
  };

  const debouncedSearch = useDebouncedCallback(handleSearch, 400);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextQuery = e.target.value;
    setQuery(nextQuery);
    debouncedSearch(nextQuery);
  };

  useEffect(() => {
    if (displaySearchBar) {
      inputRef.current?.focus();
    }
  }, [displaySearchBar]);

  useEffect(() => {
    if (displaySearchBar) return;

    const display = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (
        isEditingField ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.key.length !== 1
      ) {
        return;
      }

      e.preventDefault();
      setDisplaySearchBar(true);
      setQuery(e.key);
      debouncedSearch(e.key);
    };

    document.addEventListener('keydown', display);
    return () => {
      document.removeEventListener('keydown', display);
    };
  }, [displaySearchBar, debouncedSearch]);

  return (
    <>
      {createPortal(
        <div className='fixed top-1/12 left-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2'>
          <div
            className={cn(
              'flex items-center gap-1 w-full rounded-lg border border-border bg-highlight-soft/70 px-2.5 py-1 focus-within:border-ink focus-within:bg-surface focus-within:ring-1 focus-within:ring-ink',
              displaySearchBar ? '' : 'hidden',
            )}
          >
            <input
              ref={inputRef}
              type='text'
              placeholder={t('searchPlaceholder')}
              value={query}
              onChange={handleChange}
              onBlur={() => handleSearch(query)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch(query);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  handlePrev();
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  handleNext();
                } else if (e.key === 'Escape') {
                  handleClose();
                }
              }}
              className={cn(
                'w-full bg-transparent text-sm text-ink placeholder:text-placeholder focus:outline-none focus:ring-0',
              )}
            />
            {query.trim() && (
              <span className='shrink-0 px-1 text-xs tabular-nums text-ink-subtle select-none'>
                {results.length > 0
                  ? `${currentIndex + 1}/${results.length}`
                  : '0/0'}
              </span>
            )}
            <button
              type='button'
              onClick={handlePrev}
              disabled={results.length === 0}
              aria-label={t('previousResult')}
              className='shrink-0 rounded-md p-1.5 text-ink-muted transition hover:bg-highlight hover:text-ink disabled:pointer-events-none disabled:opacity-40'
            >
              <Icon name='chevron-up' className='size-3.5' />
            </button>
            <button
              type='button'
              onClick={handleNext}
              disabled={results.length === 0}
              aria-label={t('nextResult')}
              className='shrink-0 rounded-md p-1.5 text-ink-muted transition hover:bg-highlight hover:text-ink disabled:pointer-events-none disabled:opacity-40'
            >
              <Icon name='chevron-down' className='size-3.5' />
            </button>
            <button
              type='button'
              onClick={() => handleSearch(query)}
              aria-label={t('search')}
              className='shrink-0 rounded-md p-1.5 text-ink-muted transition hover:bg-highlight hover:text-ink'
            >
              <Icon name='search' className='size-3.5' />
            </button>
            <button
              type='button'
              onClick={handleClose}
              aria-label={t('closeSearch')}
              className='shrink-0 rounded-md p-1.5 text-ink-muted transition hover:bg-highlight hover:text-ink'
            >
              <Icon name='close' className='size-3.5' />
            </button>
          </div>
        </div>,
        document.body,
      )}
      {children({ results, currentComponentId })}
    </>
  );
};

export default ComponentSearchProvider;
