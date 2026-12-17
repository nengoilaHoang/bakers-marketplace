import { useOptionalStorefrontRenderContext } from '@/hooks/storefront/useStorefrontRenderContext';
import { cn } from '@/lib/cn';
import { DeviceBreakpoint } from '@/types/canvas';
import {
  ButtonBaseConfig,
  ButtonLeafComponent,
  ButtonSize,
  ButtonStyle,
} from '@/types/layout-component/leaf-component/button';
import { FlattenComponent } from '@/utils/flattenLayout';
import {
  getBaseLayoutClassesAndStyle,
  resolveResponsiveValue,
} from '@/utils/layoutClasses';
import Link from 'next/link';
import React, { CSSProperties, useCallback, useMemo } from 'react';
import CanvasNodeWrapper from '../../canvas/CanvasNodeWrapper';
import { NodeRendererMode } from '../../NodeRenderer';

export type ButtonRenderConfig =
  | ButtonBaseConfig
  | Omit<ButtonBaseConfig, 'url' | 'target'>;

export type ButtonBaseProps = {
  config: ButtonRenderConfig;
  mode?: NodeRendererMode;
  /**
   * When false (e.g. inside CanvasNodeWrapper), skips applying
   * getBaseLayoutClassesAndStyle because the wrapper already applies it.
   */
  applyLayoutStyle?: boolean;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
};

type ButtonComponentProps = {
  component: ButtonLeafComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const BUTTON_STYLE_CLASSES: Record<ButtonStyle, string> = {
  solid: 'shadow-xs hover:opacity-90 active:opacity-85',
  outline:
    'bg-transparent border border-current hover:bg-current/10 active:bg-current/15',
  ghost:
    'bg-transparent border border-transparent underline-offset-4 hover:underline hover:bg-current/10 active:bg-current/15',
};

// Height, text and gap per size. Horizontal padding lives in BUTTON_SIZE_PADDING_X so
// the button's own Padding Left/Right setting can replace it.
const BUTTON_SIZE_CLASSES: Record<
  DeviceBreakpoint,
  Record<ButtonSize, string>
> = {
  mobile: {
    sm: 'h-7 text-[11px] gap-1',
    md: 'h-8 text-xs gap-1.5',
    lg: 'h-9 text-sm gap-2',
  },
  tablet: {
    sm: 'md:h-8 md:text-xs md:gap-1.5',
    md: 'md:h-9 md:text-sm md:gap-1.5',
    lg: 'md:h-11 md:text-sm md:gap-2',
  },
  desktop: {
    sm: 'lg:h-9 lg:text-xs lg:gap-1.5',
    md: 'lg:h-11 lg:text-sm lg:gap-2',
    lg: 'lg:h-12 lg:text-base lg:gap-2.5',
  },
};

const BUTTON_SIZE_PADDING_X: Record<
  'left' | 'right',
  Record<DeviceBreakpoint, Record<ButtonSize, string>>
> = {
  left: {
    mobile: { sm: 'pl-3', md: 'pl-4', lg: 'pl-5' },
    tablet: { sm: 'md:pl-3.5', md: 'md:pl-5', lg: 'md:pl-6' },
    desktop: { sm: 'lg:pl-4', md: 'lg:pl-6', lg: 'lg:pl-8' },
  },
  right: {
    mobile: { sm: 'pr-3', md: 'pr-4', lg: 'pr-5' },
    tablet: { sm: 'md:pr-3.5', md: 'md:pr-5', lg: 'md:pr-6' },
    desktop: { sm: 'lg:pr-4', md: 'lg:pr-6', lg: 'lg:pr-8' },
  },
};

/**
 * Reusable storefront button renderer supporting both link (`ButtonBaseConfig`)
 * and action (`Omit<ButtonBaseConfig, 'url' | 'target'>`) configurations.
 */
export const ButtonBase = ({
  config,
  mode = NodeRendererMode.Active,
  applyLayoutStyle = true,
  className,
  style: styleOverride,
  disabled = false,
  type = 'button',
  onClick,
}: ButtonBaseProps) => {
  const isEditor = mode === NodeRendererMode.Editor;
  const renderCtx = useOptionalStorefrontRenderContext();

  const { label, style: buttonStyle = 'solid', size, borderRadius } = config;

  const hasUrl = 'url' in config && config.url !== undefined;
  const url = hasUrl ? config.url : undefined;
  const target = 'target' in config ? (config.target ?? '_self') : '_self';

  const resolvedHref = useMemo(() => {
    if (!url) return '#';
    if (url.startsWith('/') && renderCtx?.basePath) {
      return url === '/' ? renderCtx.basePath : `${renderCtx.basePath}${url}`;
    }
    return url;
  }, [renderCtx?.basePath, url]);

  const handleClickCapture = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!isEditor) return;

      const isMod = e.ctrlKey || e.metaKey || e.altKey;
      if (!isMod) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [isEditor],
  );

  const padding = 'padding' in config ? config.padding : undefined;
  const sizeClasses = useMemo(() => {
    const sizes: Record<DeviceBreakpoint, ButtonSize> = {
      desktop: resolveResponsiveValue(size, 'desktop') ?? 'md',
      tablet: resolveResponsiveValue(size, 'tablet') ?? 'md',
      mobile: resolveResponsiveValue(size, 'mobile') ?? 'md',
    };
    const breakpoints: DeviceBreakpoint[] = ['mobile', 'tablet', 'desktop'];
    const classes = breakpoints.map((bp) => BUTTON_SIZE_CLASSES[bp][sizes[bp]]);

    // A side with its own padding setting uses that (applied with the layout classes);
    // when the wrapper applies the layout, the size keeps its padding inside it.
    for (const side of ['left', 'right'] as const) {
      if (applyLayoutStyle && padding?.[side] !== undefined) continue;
      classes.push(
        ...breakpoints.map((bp) => BUTTON_SIZE_PADDING_X[side][bp][sizes[bp]]),
      );
    }

    return classes.join(' ');
  }, [applyLayoutStyle, padding, size]);

  const [layoutClassName, layoutStyle] = useMemo(() => {
    if (!applyLayoutStyle) return ['', {} as CSSProperties];
    return (
      getBaseLayoutClassesAndStyle(config as FlattenComponent['config']) ?? [
        '',
        {} as CSSProperties,
      ]
    );
  }, [applyLayoutStyle, config]);

  if (!label?.trim()) return null;

  const sharedClassName = cn(
    'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap select-none',
    'outline-none focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
    borderRadius === undefined && 'rounded-md',
    isEditor
      ? 'transition-[top,right,bottom,left,opacity,background-color] duration-150 ease-in-out'
      : 'transition-all duration-150 ease-in-out',
    sizeClasses,
    layoutClassName,
    BUTTON_STYLE_CLASSES[buttonStyle],
    className,
  );

  const sharedStyle: CSSProperties = {
    ...layoutStyle,
    ...(buttonStyle !== 'solid' ? { backgroundColor: 'transparent' } : {}),
    ...styleOverride,
  };

  if (hasUrl && !onClick) {
    return (
      <Link
        href={resolvedHref}
        target={target}
        rel={target === '_blank' ? 'noopener noreferrer' : undefined}
        tabIndex={isEditor ? -1 : undefined}
        onClickCapture={handleClickCapture}
        onAuxClickCapture={handleClickCapture}
        className={sharedClassName}
        style={sharedStyle}
      >
        {label}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={sharedClassName}
      style={sharedStyle}
    >
      {label}
    </button>
  );
};

/**
 * This component can be used to render in any other component that contains buttons.
 */
const ButtonComponent = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: ButtonComponentProps) => {
  const buttonStyle = component.config.style ?? 'solid';

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      className={cn(
        'inline-flex',
        component.config.borderRadius === undefined && 'rounded-md',
        BUTTON_STYLE_CLASSES[buttonStyle],
      )}
      style={
        buttonStyle !== 'solid' ? { backgroundColor: 'transparent' } : undefined
      }
    >
      <ButtonBase
        config={component.config}
        mode={mode}
        applyLayoutStyle={false}
        className='h-full w-full'
      />
    </CanvasNodeWrapper>
  );
};

export default ButtonComponent;
