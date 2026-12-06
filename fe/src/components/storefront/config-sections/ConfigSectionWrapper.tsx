import { useEffect, useRef, useState } from 'react';
import { SectionId } from '../ComponentInspector';
import { useInspectorFilter } from './InspectorFilterContext';

type ConfigSectionWrapperProps = {
  id: SectionId;
  title: string;
  description?: string;
  isOpen: boolean;
  onToggle: (id: SectionId) => void;
  children: React.ReactNode;
  zIndex?: number;
};

const ConfigSectionWrapper = ({
  id,
  title,
  description,
  isOpen,
  onToggle,
  children,
  zIndex = 10,
}: ConfigSectionWrapperProps) => {
  const query = useInspectorFilter();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [hasMatchingLabel, setHasMatchingLabel] = useState(true);

  const sectionMatches = Boolean(query) && title.toLowerCase().includes(query);

  useEffect(() => {
    const container = sectionRef.current;
    if (!container) return;

    const labels = Array.from(container.querySelectorAll('label'));

    if (!query) {
      for (const el of container.querySelectorAll<HTMLElement>(
        '[data-inspector-hidden="true"]',
      )) {
        el.classList.remove('hidden');
        delete el.dataset.inspectorHidden;
      }
      queueMicrotask(() => setHasMatchingLabel(true));
      return;
    }

    let anyMatched = false;
    const fieldEls = new Set<HTMLElement>();

    for (const label of labels) {
      const labelMatches =
        label.textContent?.toLowerCase().includes(query) ?? false;
      if (labelMatches) anyMatched = true;

      const fieldEl = label.parentElement?.parentElement;
      const isSingleFieldWrapper =
        fieldEl &&
        !Object.hasOwn(fieldEl.dataset, 'sectionBody') &&
        fieldEl.querySelectorAll('label').length === 1;

      if (isSingleFieldWrapper) {
        fieldEls.add(fieldEl);
        if (!sectionMatches && !labelMatches) {
          fieldEl.classList.add('hidden');
          fieldEl.dataset.inspectorHidden = 'true';
        } else if (fieldEl.dataset.inspectorHidden === 'true') {
          fieldEl.classList.remove('hidden');
          delete fieldEl.dataset.inspectorHidden;
        }
      }
    }

    const fieldList = Array.from(fieldEls);
    const groupContainers = Array.from(
      container.querySelectorAll<HTMLElement>('[data-section-body] div'),
    ).filter(
      (el) =>
        !fieldEls.has(el) &&
        !fieldList.some((field) => field.contains(el)) &&
        el.querySelectorAll('label').length > 0,
    );

    for (const groupEl of groupContainers) {
      const groupLabels = Array.from(groupEl.querySelectorAll('label'));
      const hasVisibleLabel =
        sectionMatches ||
        groupLabels.some(
          (l) =>
            l.parentElement?.parentElement?.dataset.inspectorHidden !== 'true',
        );

      if (!hasVisibleLabel) {
        groupEl.classList.add('hidden');
        groupEl.dataset.inspectorHidden = 'true';
      } else if (groupEl.dataset.inspectorHidden === 'true') {
        groupEl.classList.remove('hidden');
        delete groupEl.dataset.inspectorHidden;
      }
    }

    queueMicrotask(() => setHasMatchingLabel(anyMatched));
  }, [query, sectionMatches, children]);

  const isVisible = !query || sectionMatches || hasMatchingLabel;
  const effectiveOpen = Boolean(query) || isOpen;

  return (
    <div
      ref={sectionRef}
      className={`relative border-b border-line/80 transition-colors ${
        isVisible ? '' : 'hidden'
      }`}
      style={{ zIndex }}
    >
      <button
        type='button'
        onClick={() => onToggle(id)}
        className='flex w-full items-center justify-between text-left hover:bg-highlight-soft transition-colors'
      >
        <span className='text-xs font-semibold uppercase tracking-wide text-ink-muted'>
          {title}
        </span>
        <span
          className={`text-[10px] text-ink-subtle transition-transform duration-200 ease-out select-none ${effectiveOpen ? '-rotate-90' : ''}`.trim()}
        >
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='16'
            height='16'
            fill='currentColor'
            viewBox='0 0 16 16'
          >
            <path d='m3.86 8.753 5.482 4.796c.646.566 1.658.106 1.658-.753V3.204a1 1 0 0 0-1.659-.753l-5.48 4.796a1 1 0 0 0 0 1.506z' />
          </svg>
        </span>
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${effectiveOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] overflow-hidden'}`}
      >
        <div className={`min-w-0 min-h-0`}>
          <div data-section-body className={`pb-4 pt-0 space-y-3`}>
            {description && !query && (
              <p className='text-xs text-ink-muted leading-relaxed'>
                {description}
              </p>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigSectionWrapper;
