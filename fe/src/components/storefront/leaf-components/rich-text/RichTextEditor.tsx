import VendorStorefrontContext from '@/hooks/storefront/VendorStorefrontContext';
import { cn } from '@/lib/cn';
import { buildThemeStyle } from '@/utils/buildThemeStyle';
import { HistoryExtension } from '@lexical/history';
import { $generateHtmlFromNodes } from '@lexical/html';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import { HeadingNode, RichTextExtension } from '@lexical/rich-text';
import {
  $isTextNode,
  defineExtension,
  DOMConversionMap,
  DOMExportOutput,
  DOMExportOutputMap,
  isHTMLElement,
  Klass,
  ParagraphNode,
  TextNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';
import { parseAllowedColor, parseAllowedFontSize } from './helpers/styleConfig';
import EditorCapturePlugin from './plugins/EditorCapturePlugin';
import HtmlInitialPlugin from './plugins/HtmlInitialPlugin';
import ToolbarPlugin from './plugins/ToolbarPlugin';

const removeClassesExportDOM = (
  editor: LexicalEditor,
  target: LexicalNode,
): DOMExportOutput => {
  const output = target.exportDOM(editor);
  if (output && isHTMLElement(output.element)) {
    for (const el of [
      output.element,
      ...output.element.querySelectorAll('[class]'),
    ]) {
      el.removeAttribute('class');
    }
  }
  return output;
};

const exportMap: DOMExportOutputMap = new Map<
  Klass<LexicalNode>,
  (editor: LexicalEditor, target: LexicalNode) => DOMExportOutput
>([
  [ParagraphNode, removeClassesExportDOM],
  [TextNode, removeClassesExportDOM],
  [HeadingNode, removeClassesExportDOM],
]);

const getExtraStyles = (element: HTMLElement): string => {
  let extraStyles = '';
  const fontSize = parseAllowedFontSize(element.style.fontSize);
  const bgColor = parseAllowedColor(element.style.backgroundColor);
  const color = parseAllowedColor(element.style.color);
  if (fontSize !== '') {
    extraStyles += `font-size: ${fontSize}; `;
  }
  if (bgColor !== '') {
    extraStyles += `background-color: ${bgColor}; `;
  }
  if (color !== '') {
    extraStyles += `color: ${color}; `;
  }
  return extraStyles;
};

const constructImportMap = (): DOMConversionMap => {
  const importMap: DOMConversionMap = {};

  // Need to call getType() to ensure TextNode.importDOM is populated
  TextNode.getType();
  const importDOMFn = TextNode.importDOM;

  for (const [tag, fn] of Object.entries(
    importDOMFn ? importDOMFn() || {} : {},
  )) {
    importMap[tag] = (importNode) => {
      const importer = fn(importNode);
      if (!importer) {
        return null;
      }
      return {
        ...importer,
        conversion: (element) => {
          const output = importer.conversion(element);
          if (
            output?.forChild === undefined ||
            output.after !== undefined ||
            output.node !== null
          ) {
            return output;
          }
          const extraStyles = getExtraStyles(element);
          if (extraStyles) {
            const { forChild } = output;
            return {
              ...output,
              forChild: (child, parent) => {
                const textNode = forChild(child, parent);
                if ($isTextNode(textNode)) {
                  textNode.setStyle(textNode.getStyle() + extraStyles);
                }
                return textNode;
              },
            };
          }
          return output;
        },
      };
    };
  }

  return importMap;
};

const baseHeadingClasses = [
  'font-[family-name:var(--font-heading)]',
  'font-[number:var(--font-heading-weight)]',
  'leading-[var(--font-heading-line-height)]',
  'tracking-[var(--font-heading-letter-spacing)]',
].join(' ');

const editorTheme = {
  heading: {
    h1: `${baseHeadingClasses} text-[length:var(--text-h1)]`,
    h2: `${baseHeadingClasses} text-[length:var(--text-h2)]`,
    h3: `${baseHeadingClasses} text-[length:var(--text-h3)]`,
    h4: `${baseHeadingClasses} text-[length:var(--text-h4)]`,
  },
  text: {
    bold: 'font-bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
    underlineStrikethrough: '[text-decoration-line:underline_line-through]',
  },
};

const emptySubscribe = () => () => {};

const RichTextEditor = ({
  isOpen,
  content,
  previewClassName,
  previewStyle,
  previewWidth,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  content: string;
  previewClassName?: string;
  previewStyle?: CSSProperties;
  previewWidth?: number;
  onClose: () => void;
  onSave: (content: string) => void;
}) => {
  const t = useTranslations('storefront.render');
  const vendorCtx = useContext(VendorStorefrontContext);
  const themeSettings = vendorCtx?.currentRelease?.themeSettings;
  const themeStyle = useMemo(
    () => buildThemeStyle(themeSettings),
    [themeSettings],
  );

  const placeholder = t('richTextPlaceholder');
  const extension = useMemo(
    () =>
      defineExtension({
        name: 'RichText Editor',
        dependencies: [RichTextExtension, HistoryExtension],
        nodes: [ParagraphNode, TextNode, HeadingNode],
        theme: editorTheme,
        html: {
          export: exportMap,
          import: constructImportMap(),
        },
        onError(error: Error) {
          console.log(error);
        },
      }),
    [],
  );

  const editorRef = useRef<LexicalEditor | null>(null);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSave = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.read(() => {
      const htmlString = $generateHtmlFromNodes(editor, null);
      onSave(htmlString);
    });
  };

  if (!isOpen || !isClient) return null;

  return createPortal(
    <div
      data-theme='dashboard'
      data-storefront-view
      className='fixed inset-0 z-50 flex h-screen w-screen items-center justify-center bg-black/50'
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className='flex min-h-[200px] max-h-[90vh] min-w-[320px] max-w-[90vw] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm'>
        <LexicalExtensionComposer
          extension={extension}
          contentEditable={
            <div
              data-storefront-theme
              style={themeStyle}
              className='flex max-h-[65vh] justify-center overflow-auto bg-(--color-background,var(--color-page)) text-(--color-text-primary,var(--color-ink)) p-4'
            >
              <div
                className={cn(
                  'rich-text-content relative max-w-full shrink-0',
                  previewClassName || 'p-3',
                )}
                style={{
                  ...previewStyle,
                  width: previewWidth ? `${previewWidth}px` : '600px',
                  height: 'auto',
                  minHeight: '150px',
                }}
              >
                <ContentEditable
                  className='outline-none w-full min-h-37.5 wrap-break-word whitespace-pre-wrap'
                  aria-placeholder={placeholder}
                  placeholder={
                    <div className='pointer-events-none absolute top-3 left-3 text-sm text-ink-subtle'>
                      {placeholder}
                    </div>
                  }
                ></ContentEditable>
              </div>
            </div>
          }
        >
          <HtmlInitialPlugin initialHtml={content}></HtmlInitialPlugin>
          <div className='-order-1 border-b border-line bg-highlight-soft p-1'>
            <ToolbarPlugin></ToolbarPlugin>
          </div>
          <EditorCapturePlugin editorRef={editorRef}></EditorCapturePlugin>
        </LexicalExtensionComposer>
        <div className='flex justify-end gap-2 border-t border-line bg-highlight-soft p-2'>
          <button
            type='button'
            onClick={onClose}
            className='rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface-soft'
          >
            {t('close')}
          </button>
          <button
            type='button'
            onClick={handleSave}
            className='rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white hover:bg-ink-muted'
          >
            {t('save')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default RichTextEditor;
