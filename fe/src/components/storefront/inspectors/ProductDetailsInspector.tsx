import { ProductDetailsCommerceComponent } from '@/types/layout-component/commerce-component';
import ProductDetailsActionsSection from '../config-sections/product-details/ProductDetailsActionsSection';
import ProductDetailsContentSection from '../config-sections/product-details/ProductDetailsContentSection';
import ProductDetailsGallerySection from '../config-sections/product-details/ProductDetailsGallerySection';
import ProductDetailsLayoutSection from '../config-sections/product-details/ProductDetailsLayoutSection';
import { InspectorProps } from './registry';

export type ProductDetailsSectionId =
  | 'product-details-layout'
  | 'product-details-gallery'
  | 'product-details-content'
  | 'product-details-actions';

type ProductDetailsInspectorProps =
  InspectorProps<ProductDetailsCommerceComponent>;

const ProductDetailsInspector = ({
  component,
  openSections,
  toggleSection,
  onUpdate,
  onActiveSectionChange,
  getSectionZIndex,
  currentBp,
}: ProductDetailsInspectorProps) => {
  const { config } = component;

  return (
    <>
      <ProductDetailsLayoutSection
        isOpen={Boolean(openSections['product-details-layout'])}
        toggleSection={() => toggleSection('product-details-layout')}
        layout={config.layout}
        mediaPosition={config.mediaPosition}
        splitRatio={config.splitRatio}
        gap={config.gap}
        stickyDetails={config.stickyDetails}
        currentBp={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'product-details-layout' : null)
        }
        zIndex={getSectionZIndex('product-details-layout')}
      />
      <ProductDetailsGallerySection
        isOpen={Boolean(openSections['product-details-gallery'])}
        toggleSection={() => toggleSection('product-details-gallery')}
        gallery={config.gallery}
        currentBp={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'product-details-gallery' : null)
        }
        zIndex={getSectionZIndex('product-details-gallery')}
      />
      <ProductDetailsContentSection
        isOpen={Boolean(openSections['product-details-content'])}
        toggleSection={() => toggleSection('product-details-content')}
        content={config.content}
        currentBp={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'product-details-content' : null)
        }
        zIndex={getSectionZIndex('product-details-content')}
      />
      <ProductDetailsActionsSection
        isOpen={Boolean(openSections['product-details-actions'])}
        toggleSection={() => toggleSection('product-details-actions')}
        actions={config.actions}
        currentBp={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'product-details-actions' : null)
        }
        zIndex={getSectionZIndex('product-details-actions')}
      />
    </>
  );
};

export default ProductDetailsInspector;
