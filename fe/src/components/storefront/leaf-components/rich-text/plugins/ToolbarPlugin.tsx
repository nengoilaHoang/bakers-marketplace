import { HistoryExtension } from '@lexical/history';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useExtensionSignalValue } from '@lexical/react/useExtensionSignalValue';
import {
  $createHeadingNode,
  $isHeadingNode,
  type HeadingTagType,
} from '@lexical/rich-text';
import {
  $getSelectionStyleValueForProperty,
  $patchStyleText,
  $setBlocksType,
} from '@lexical/selection';
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  mergeRegister,
  REDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_ALLOWED_FONT_SIZE,
  MIN_ALLOWED_FONT_SIZE,
} from '../helpers/styleConfig';

const DEFAULT_FONT_SIZE = 16;
const FONT_SIZE_STEP = 2;
const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4'] as const;

const Divider = () => {
  return <div className='bg-border mx-2 my-auto shrink-0'></div>;
};

const ToolbarPlugin = () => {
  const t = useTranslations('storefront.richTextToolbar');
  const [editor] = useLexicalComposerContext();
  const toolbarRef = useRef(null);
  const canUndo = useExtensionSignalValue(HistoryExtension, 'canUndo');
  const canRedo = useExtensionSignalValue(HistoryExtension, 'canRedo');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [blockType, setBlockType] = useState<'paragraph' | HeadingTagType>(
    'paragraph',
  );

  const $updateToolbar = useCallback(() => {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        setIsBold(selection.hasFormat('bold'));
        setIsItalic(selection.hasFormat('italic'));
        setIsUnderline(selection.hasFormat('underline'));
        setIsStrikethrough(selection.hasFormat('strikethrough'));

        const anchorNode = selection.anchor.getNode();
        const element =
          anchorNode.getKey() === 'root'
            ? anchorNode
            : anchorNode.getTopLevelElement();
        setBlockType(
          element && $isHeadingNode(element) ? element.getTag() : 'paragraph',
        );

        const rawSize = $getSelectionStyleValueForProperty(
          selection,
          'font-size',
          '',
        );
        let resolvedSize = rawSize;
        if (!resolvedSize) {
          const domElement =
            editor.getElementByKey(anchorNode.getKey()) ??
            (element ? editor.getElementByKey(element.getKey()) : null);
          if (domElement) {
            resolvedSize = window.getComputedStyle(domElement).fontSize;
          }
        }
        const parsedSize = Number.parseFloat(resolvedSize);
        setFontSize(
          Number.isFinite(parsedSize)
            ? Math.round(parsedSize)
            : DEFAULT_FONT_SIZE,
        );
      }
    });
  }, [editor]);

  const applyFontSize = useCallback(
    (nextSize: number) => {
      const clamped = Math.min(
        MAX_ALLOWED_FONT_SIZE,
        Math.max(MIN_ALLOWED_FONT_SIZE, nextSize),
      );
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $patchStyleText(selection, {
            'font-size': `${clamped}px`,
          });
        }
      });
    },
    [editor],
  );

  const toggleHeading = useCallback(
    (headingTag: HeadingTagType) => {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () =>
            blockType === headingTag
              ? $createParagraphNode()
              : $createHeadingNode(headingTag),
          );
        }
      });
    },
    [editor, blockType],
  );

  const preventFocus = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(
          () => {
            $updateToolbar();
          },
          { editor },
        );
      }),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          $updateToolbar();
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor, $updateToolbar]);

  const buttonBaseClasses =
    'w-8 h-8 flex items-center justify-center shrink-0 rounded-0 transition-all duration-100 ' +
    'hover:bg-surface-soft ' +
    'active:bg-line active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] ' +
    'aria-pressed:bg-line aria-pressed:shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] ' +
    'disabled:opacity-40 disabled:pointer-events-none';

  return (
    <div className='flex flex-row' ref={toolbarRef}>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(UNDO_COMMAND, undefined);
          $updateToolbar();
        }}
        disabled={!canUndo}
        aria-disabled={!canUndo}
        aria-label={t('undo')}
        className={buttonBaseClasses}
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          width='16'
          height='16'
          fill='currentColor'
          viewBox='0 0 16 16'
        >
          <path
            fillRule='evenodd'
            d='M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2z'
          />
          <path d='M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466' />
        </svg>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(REDO_COMMAND, undefined);
          $updateToolbar();
        }}
        disabled={!canRedo}
        aria-disabled={!canRedo}
        aria-label={t('redo')}
        className={buttonBaseClasses}
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          width='16'
          height='16'
          fill='currentColor'
          viewBox='0 0 16 16'
        >
          <path
            fillRule='evenodd'
            d='M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z'
          />
          <path d='M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466' />
        </svg>
      </button>
      <Divider />
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold');
        }}
        aria-label={t('bold')}
        aria-pressed={isBold}
        className={buttonBaseClasses}
      >
        <span className='font-bold text-sm font-serif'>B</span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic');
        }}
        aria-label={t('italic')}
        aria-pressed={isItalic}
        className={buttonBaseClasses}
      >
        <span className='text-sm font-serif italic'>I</span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline');
        }}
        aria-label={t('underline')}
        aria-pressed={isUnderline}
        className={buttonBaseClasses}
      >
        <span className='text-sm font-serif underline'>U</span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough');
        }}
        aria-label={t('strikethrough')}
        aria-pressed={isStrikethrough}
        className={buttonBaseClasses}
      >
        <span className='text-sm font-serif line-through'>S</span>
      </button>
      <Divider />
      <button
        type='button'
        onMouseDown={preventFocus}
        onClick={() => applyFontSize(fontSize - FONT_SIZE_STEP)}
        disabled={fontSize <= MIN_ALLOWED_FONT_SIZE}
        aria-label={t('decreaseFontSize')}
        title={t('decreaseFontSize')}
        className={buttonBaseClasses}
      >
        <span className='text-xs font-semibold'>A-</span>
      </button>
      <span className='flex items-center px-1 text-xs tabular-nums text-ink-muted select-none'>
        {fontSize}px
      </span>
      <button
        type='button'
        onMouseDown={preventFocus}
        onClick={() => applyFontSize(fontSize + FONT_SIZE_STEP)}
        disabled={fontSize >= MAX_ALLOWED_FONT_SIZE}
        aria-label={t('increaseFontSize')}
        title={t('increaseFontSize')}
        className={buttonBaseClasses}
      >
        <span className='text-xs font-semibold'>A+</span>
      </button>
      <Divider />
      {HEADING_TAGS.map((tag) => (
        <button
          key={tag}
          type='button'
          onMouseDown={preventFocus}
          onClick={() => toggleHeading(tag)}
          aria-label={t('heading', { level: tag.slice(1) })}
          title={t('heading', { level: tag.slice(1) })}
          aria-pressed={blockType === tag}
          className={buttonBaseClasses}
        >
          <span className='text-xs font-semibold uppercase'>{tag}</span>
        </button>
      ))}
      <Divider />
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'left');
        }}
        aria-label={t('alignLeft')}
        className={buttonBaseClasses}
      >
        <span className='text-black'>
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='16'
            height='16'
            fill='currentColor'
            viewBox='0 0 16 16'
          >
            <path
              fillRule='evenodd'
              d='M2 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5'
            />
          </svg>
        </span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center');
        }}
        aria-label={t('alignCenter')}
        className={buttonBaseClasses}
      >
        <span className='text-black'>
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='16'
            height='16'
            fill='currentColor'
            viewBox='0 0 16 16'
          >
            <path
              fillRule='evenodd'
              d='M4 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-2-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m2-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-2-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5'
            />
          </svg>
        </span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'justify');
        }}
        aria-label={t('alignJustify')}
        aria-pressed={false}
        className={buttonBaseClasses}
      >
        <span className='text-black'>
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='16'
            height='16'
            fill='currentColor'
            viewBox='0 0 16 16'
          >
            <path
              fillRule='evenodd'
              d='M2 12.5a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5'
            />
          </svg>
        </span>
      </button>
      <button
        onMouseDown={preventFocus}
        onClick={() => {
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'right');
        }}
        aria-label={t('alignRight')}
        aria-pressed={false}
        className={buttonBaseClasses}
      >
        <span className='text-black'>
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='16'
            height='16'
            fill='currentColor'
            viewBox='0 0 16 16'
          >
            <path
              fillRule='evenodd'
              d='M6 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-4-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m4-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-4-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5'
            />
          </svg>
        </span>
      </button>
    </div>
  );
};

export default ToolbarPlugin;
