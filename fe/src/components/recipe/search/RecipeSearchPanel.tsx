import { useTranslations } from 'next-intl';
import { useCallback, useId, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import type { RecipeSearchMatchMode } from '@/types/recipe';

import FilterDropdown, { type FilterOption } from './FilterDropdown';

type RecipeSearchPanelProps = {
  initialQuery?: string;
  initialTools?: string[];
  initialIngredients?: string[];
  initialMatchMode?: RecipeSearchMatchMode;
};

type T = ReturnType<typeof useTranslations<'community.recipeSearch.panel'>>;

// Giá trị gửi lên BE; nhãn dịch lúc render (key trong community.recipeSearch.panel.tools / ingredients)
const TOOL_VALUES = [
  'oven',
  'mixer',
  'stand-mixer',
  'scale',
  'cake-pan',
  'whisk',
  'spatula',
  'rolling-pin',
  'air-fryer',
  'other',
] as const;

const INGREDIENT_VALUES = [
  'flour',
  'sugar',
  'egg',
  'butter',
  'milk',
  'chocolate',
  'cream',
  'yeast',
  'baking-powder',
  'vanilla',
  'other',
] as const;

const toolOptionsFor = (t: T): FilterOption[] =>
  TOOL_VALUES.map((value) => ({ value, label: t(`tools.${value}`) }));
const ingredientOptionsFor = (t: T): FilterOption[] =>
  INGREDIENT_VALUES.map((value) => ({ value, label: t(`ingredients.${value}`) }));

// Khớp một phần đứng đầu và là mặc định.
const MATCH_MODES: RecipeSearchMatchMode[] = ['partial', 'complete', 'flexible'];

function matchModeText(value: RecipeSearchMatchMode, t: T) {
  return {
    value,
    title: t(`matchModes.${value}.title`),
    summary: t(`matchModes.${value}.summary`),
    explanation: t(`matchModes.${value}.explanation`),
    example: t(`matchModes.${value}.example`),
  };
}

function normalizeSelection(values: readonly string[], options: readonly { value: string }[]) {
  return options.filter((option) => values.includes('all') || values.includes(option.value)).map((option) => option.value);
}

export default function RecipeSearchPanel({
  initialQuery = '',
  initialTools = [],
  initialIngredients = [],
  initialMatchMode = 'partial',
}: RecipeSearchPanelProps) {
  const t = useTranslations('community.recipeSearch.panel');
  const toolOptions = toolOptionsFor(t);
  const ingredientOptions = ingredientOptionsFor(t);
  const matchModes = MATCH_MODES.map((value) => matchModeText(value, t));
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [tools, setTools] = useState(() => normalizeSelection(initialTools, TOOL_VALUES.map((value) => ({ value }))));
  const [ingredients, setIngredients] = useState(() => normalizeSelection(initialIngredients, INGREDIENT_VALUES.map((value) => ({ value }))));
  const [matchMode, setMatchMode] = useState(initialMatchMode);
  const [openDropdown, setOpenDropdown] = useState<'tools' | 'ingredients' | null>(null);
  const [helpMode, setHelpMode] = useState<RecipeSearchMatchMode | null>(null);
  const help = matchModes.find((mode) => mode.value === helpMode);
  const hasFilters = tools.length > 0 || ingredients.length > 0 || matchMode !== 'partial';
  const changeToolsOpen = useCallback((open: boolean) => {
    setOpenDropdown((current) => open ? 'tools' : current === 'tools' ? null : current);
  }, []);
  const changeIngredientsOpen = useCallback((open: boolean) => {
    setOpenDropdown((current) => open ? 'ingredients' : current === 'ingredients' ? null : current);
  }, []);

  function closeHelp() {
    setHelpMode(null);
    helpTriggerRef.current?.focus();
  }

  return (
    <form
      action='/recipes/search'
      method='get'
      role='search'
      aria-label={t('formLabel')}
      className='rounded-card bg-card p-4 text-ink shadow-lift sm:p-6'
    >
      <div className='flex items-center gap-2 rounded-full border border-border-soft bg-field py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/40'>
        <Icon name='search' className='size-5 text-ink-muted' />
        <label htmlFor={`${id}-query`} className='sr-only'>{t('queryLabel')}</label>
        <input
          ref={searchRef}
          id={`${id}-query`}
          type='search'
          name='q'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('queryPlaceholder')}
          className='h-11 min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-placeholder [&::-webkit-search-cancel-button]:appearance-none'
        />
        {query && (
          <IconButton
            label={t('clearQuery')}
            variant='ghost'
            size='sm'
            onClick={() => { setQuery(''); searchRef.current?.focus(); }}
          >
            <Icon name='close' className='size-4' />
          </IconButton>
        )}
        <Button type='submit'>
          <span>
            {t.rich('submit', { wide: (chunks) => <span className='hidden sm:inline'>{chunks}</span> })}
          </span>
        </Button>
      </div>

      <div className='mt-5 mb-2.5 flex min-h-6 items-center justify-between gap-2'>
        <p className='inline-flex items-center gap-2 text-body-sm font-medium text-ink'>
          <Icon name='filter' className='size-4 text-primary' />
          {t('filterHeading')}
        </p>
        <button
          type='button'
          disabled={!hasFilters}
          onClick={() => { setTools([]); setIngredients([]); setMatchMode('partial'); setOpenDropdown(null); setHelpMode(null); }}
          className='-my-2 inline-flex min-h-10 items-center rounded-full px-3 text-caption font-medium text-ink underline decoration-accent decoration-2 underline-offset-4 outline-none transition-colors hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:text-ink-subtle disabled:no-underline disabled:hover:bg-transparent'
        >
          {t('clearFilters')}
        </button>
      </div>

      <div className='grid gap-3 sm:grid-cols-2'>
        <FilterDropdown name='tools' title={t('toolsTitle')} icon='utensils' options={toolOptions} selected={tools} onChange={setTools} open={openDropdown === 'tools'} onOpenChange={changeToolsOpen} />
        <FilterDropdown name='ingredients' title={t('ingredientsTitle')} icon='wheat' options={ingredientOptions} selected={ingredients} onChange={setIngredients} open={openDropdown === 'ingredients'} onOpenChange={changeIngredientsOpen} />
      </div>

      <fieldset className='mt-4 border-t border-line pt-4'>
        <legend className='sr-only'>{t('matchLegend')}</legend>
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4'>
          <span aria-hidden='true' className='text-body-sm font-medium text-ink'>{t('matchLabel')}</span>
          <div className='grid gap-2 sm:flex sm:flex-wrap'>
            {matchModes.map((mode) => (
              <div
                key={mode.value}
                className={cn(
                  'flex min-h-11 items-center gap-1 rounded-full border py-1 pr-1 pl-4 transition-colors',
                  matchMode === mode.value ? 'border-primary bg-primary-tint' : 'border-line bg-card hover:border-primary-soft hover:bg-primary-tint/50',
                )}
              >
                <label className='flex min-h-9 flex-1 cursor-pointer items-center gap-2 text-body-sm text-ink'>
                  <input type='radio' name='matchMode' value={mode.value} checked={matchMode === mode.value} onChange={() => setMatchMode(mode.value)} aria-describedby={`${id}-${mode.value}-summary`} className='size-4 shrink-0 accent-primary outline-none focus-visible:ring-2 focus-visible:ring-accent' />
                  <span className={matchMode === mode.value ? 'font-medium' : undefined}>{mode.title}</span>
                  <span id={`${id}-${mode.value}-summary`} className='sr-only'>{mode.summary}</span>
                </label>
                <button
                  type='button'
                  aria-label={t('explain', { mode: mode.title.toLowerCase() })}
                  aria-expanded={helpMode === mode.value}
                  aria-controls={`${id}-help`}
                  onClick={(event) => {
                    helpTriggerRef.current = event.currentTarget;
                    setHelpMode((current) => current === mode.value ? null : mode.value);
                    setOpenDropdown(null);
                  }}
                  onKeyDown={(event) => { if (event.key === 'Escape') closeHelp(); }}
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full transition-colors outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent',
                    helpMode === mode.value ? 'text-ink' : 'text-ink-subtle',
                  )}
                >
                  <Icon name='help' className='size-4.5' />
                </button>
              </div>
            ))}
          </div>
        </div>
        {help && (
          <div id={`${id}-help`} role='region' aria-label={t('explain', { mode: help.title.toLowerCase() })} onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); closeHelp(); } }} className='mt-3 flex items-start gap-3 rounded-box border border-line bg-highlight-soft/60 p-4 text-caption text-ink-muted'>
            <div className='min-w-0 flex-1'>
              <p className='text-body-sm font-semibold text-ink'>{help.title} · {help.summary}</p>
              <p className='mt-1'>{help.explanation}</p>
              <p className='mt-1 font-light'>{help.example}</p>
            </div>
            <IconButton label={t('closeExplain')} variant='ghost' size='sm' onClick={closeHelp} className='-mt-1 -mr-1'>
              <Icon name='close' className='size-4' />
            </IconButton>
          </div>
        )}
      </fieldset>
    </form>
  );
}
