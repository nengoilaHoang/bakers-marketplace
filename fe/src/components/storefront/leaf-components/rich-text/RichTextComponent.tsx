import { useOptionalStorefrontLayoutContext } from '@/hooks/storefront/useStorefrontLayoutContext';
import { RichTextLeafComponent } from '@/types/layout-component/leaf-component';
import { getBaseLayoutClassesAndStyle } from '@/utils/layoutClasses';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import CanvasNodeWrapper from '../../canvas/CanvasNodeWrapper';
import { NodeRendererMode } from '../../NodeRenderer';
import RichTextEditor from './RichTextEditor';

type CompositeComponentProps = {
  component: RichTextLeafComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const RichTextComponent = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: CompositeComponentProps) => {
  const t = useTranslations('storefront.render');
  const [openEditor, setOpenEditor] = useState(false);
  const [previewWidth, setPreviewWidth] = useState<number | undefined>(
    undefined,
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const layoutCtx = useOptionalStorefrontLayoutContext();
  const previewLayout = useMemo(
    () => getBaseLayoutClassesAndStyle(component.config),
    [component.config],
  );
  // const lastClickTime = useRef(0);
  // const THRESHOLD_MS = 400;
  const richTextBody =
    typeof component.config.content.body === 'string'
      ? component.config.content.body
      : '';

  // const handleClick = () => {
  //   const now = Date.now();
  //   const timeSinceLastClick = now - lastClickTime.current;

  //   if (timeSinceLastClick < THRESHOLD_MS) {
  //     lastClickTime.current = 0;
  //     setOpenEditor(() => true);
  //   } else {
  //     lastClickTime.current = now;
  //   }
  // };

  const isEditor = mode === NodeRendererMode.Editor;

  const handleDoubleClick = () => {
    const parentEl = contentRef.current?.parentElement;
    if (parentEl) {
      setPreviewWidth(Math.round(parentEl.getBoundingClientRect().width));
    }
    setOpenEditor(() => true);
  };

  const handleOnClose = () => {
    setOpenEditor(() => false);
  };

  const handleOnSave = (newContent: string) => {
    layoutCtx?.updateComponent(component.id, 'config.content.body', newContent);
    setOpenEditor(false);
  };

  const editorProps = {
    'aria-label': t('richTextAria'),
    'aria-expanded': openEditor,
    onDoubleClick: handleDoubleClick,
  };

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      className='wrap-break-word'
      {...(isEditor && editorProps)}
    >
      {isEditor && openEditor && (
        <RichTextEditor
          isOpen={openEditor}
          content={richTextBody}
          previewClassName={previewLayout?.[0]}
          previewStyle={previewLayout?.[1]}
          previewWidth={previewWidth}
          onClose={handleOnClose}
          onSave={handleOnSave}
        />
      )}

      <div
        ref={contentRef}
        className='rich-text-content max-h-full max-w-full wrap-break-word whitespace-pre-wrap overflow-hidden'
        dangerouslySetInnerHTML={{
          __html: richTextBody,
        }}
      />
    </CanvasNodeWrapper>
  );
};

export default RichTextComponent;
