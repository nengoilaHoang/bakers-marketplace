// components/storefront/canvas/CanvasNodeWrapper.tsx
import useLayoutComponent from '@/hooks/storefront/useLayoutComponent';
import { cn } from '@/lib/cn';
import { FlattenComponent } from '@/utils/flattenLayout';
import { getBaseLayoutClassesAndStyle } from '@/utils/layoutClasses';
import React, { forwardRef, useCallback, useMemo } from 'react';
import { NodeRendererMode } from '../NodeRenderer';

// Phones: a block set to a fraction of its parent (25/50/75%) is too narrow to read, so it
// takes almost the full row below `sm`; a fixed pixel width never grows past the screen.
// Desktop and tablet keep the configured width.
const getMobileWidthClass = (config: FlattenComponent['config']) => {
  const width = config && 'w' in config ? config.w : undefined;
  if (width === 'sm' || width === 'md' || width === 'lg') return 'max-sm:w-11/12!';
  if (typeof width === 'number') return 'max-md:max-w-full';
  return '';
};

const setRef = <T,>(ref: React.Ref<T> | null | undefined, value: T | null) => {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    (ref as React.RefObject<T | null>).current = value;
  }
};

export interface CanvasNodeWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  mode: NodeRendererMode;
  component: FlattenComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  children: React.ReactNode;
}

const ActiveNodeWrapper = forwardRef<
  HTMLDivElement,
  Omit<
    CanvasNodeWrapperProps,
    'mode' | 'sourceParentId' | 'sourceSlot' | 'onHover'
  >
>(({ component, className, style, children, ...restProps }, ref) => {
  const { baseClasses, baseStyle } = useMemo(() => {
    const result = getBaseLayoutClassesAndStyle(component.config);
    if (!result) {
      return { baseClasses: 'relative min-h-0 min-w-0', baseStyle: {} };
    }
    const [additionalClasses, additionalStyle] = result;
    return {
      baseClasses: `relative min-h-0 min-w-0 ${additionalClasses}`.trim(),
      baseStyle: additionalStyle,
    };
  }, [component.config]);

  return (
    <div
      ref={ref}
      id={component.id}
      className={cn(
        baseClasses,
        getMobileWidthClass(component.config),
        className,
      )}
      style={{ ...baseStyle, ...style }}
      {...restProps}
    >
      {children}
    </div>
  );
});
ActiveNodeWrapper.displayName = 'ActiveNodeWrapper';

const EditorNodeWrapper = forwardRef<HTMLDivElement, CanvasNodeWrapperProps>(
  (
    {
      mode,
      component,
      sourceParentId,
      sourceSlot,
      className,
      style,
      children,
      onClick,
      onDoubleClick,
      ...restProps
    },
    forwardRef,
  ) => {
    const isEditor = mode === NodeRendererMode.Editor;
    const isPreview = mode === NodeRendererMode.Preview;

    const {
      id,
      tabIndex,
      baseClasses,
      baseStyle,
      ref: internalRef,
      isDragging,
      isSelected,
      handleKeyDown,
      handleMouseDown,
      handleFocus,
    } = useLayoutComponent({
      component,
      sourceParentId,
      sourceSlot,
      isPreview,
    });

    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        setRef(internalRef, node);
        setRef(forwardRef, node);
      },
      [forwardRef, internalRef],
    );

    const props = useMemo(
      () => ({
        'data-layout-node': true,
        'aria-busy': isDragging,
        ...(isEditor
          ? {
              'data-source-parent-id': sourceParentId,
              'data-source-slot': sourceSlot,
              'aria-controls': sourceParentId,
              'aria-label': `${component.name} (${component.componentType})`,
              'aria-pressed': isSelected || isDragging,
              tabIndex,
              onKeyDown: handleKeyDown,
              onMouseDown: handleMouseDown,
              onFocus: handleFocus,
              onClick,
              onDoubleClick,
            }
          : {}),
      }),
      [
        component.componentType,
        component.name,
        handleFocus,
        handleKeyDown,
        handleMouseDown,
        isDragging,
        isEditor,
        isSelected,
        onClick,
        onDoubleClick,
        sourceParentId,
        sourceSlot,
        tabIndex,
      ],
    );

    return (
      <div
        ref={setRefs}
        id={id}
        className={cn(
          baseClasses,
          getMobileWidthClass(component.config),
          isEditor && isDragging && 'relative z-50',
          className,
        )}
        style={{ ...baseStyle, ...style }}
        {...restProps}
        {...props}
      >
        {children}
      </div>
    );
  },
);
EditorNodeWrapper.displayName = 'EditorNodeWrapper';

const CanvasNodeWrapper = forwardRef<HTMLDivElement, CanvasNodeWrapperProps>(
  (props, ref) => {
    if (props.mode === NodeRendererMode.Active) {
      const { mode, sourceParentId, sourceSlot, ...rest } = props;
      return <ActiveNodeWrapper ref={ref} {...rest} />;
    }
    return <EditorNodeWrapper ref={ref} {...props} />;
  },
);
CanvasNodeWrapper.displayName = 'CanvasNodeWrapper';

export default CanvasNodeWrapper;
