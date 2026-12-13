import { useTranslations } from 'next-intl';
import Link from 'next/link';

import StockStatusBadge from '@/components/stock/StockStatusBadge';
import Badge from '@/components/ui/Badge';
import Icon from '@/components/ui/Icon';
import IconButton, { IconLink } from '@/components/ui/IconButton';
import Table, { Td, Th } from '@/components/ui/Table';
import type { Product } from '@/types/product';
import { useFormat } from '@/utils/format';
import { getStockStatus } from '@/utils/stockStatus';

type ProductTableProps = Readonly<{
  products: Product[];
  // Có onDelete thì hiện cột thao tác (sửa / xoá).
  onDelete?: (product: Product) => void;
  deletingId?: string | null;
}>;

// Bảng sản phẩm của vendor: tên, giá, tồn kho, tag, bộ sưu tập.
export default function ProductTable({ products, onDelete, deletingId }: ProductTableProps) {
  const t = useTranslations('vendor.productTable');
  const { formatMoney } = useFormat();
  return (
    <Table caption={t('caption')}>
      <thead>
        <tr>
          <Th>{t('product')}</Th>
          <Th align='right'>{t('price')}</Th>
          <Th align='right'>{t('cost')}</Th>
          <Th align='right'>{t('stock')}</Th>
          <Th>{t('tags')}</Th>
          <Th>{t('collections')}</Th>
          {onDelete && (
            <Th>
              <span className='sr-only'>{t('actions')}</span>
            </Th>
          )}
        </tr>
      </thead>
      <tbody>
        {products.map((product) => {
          const stock = product.stock?.stock ?? 0;
          const status = getStockStatus(stock, product.stock?.alerts ?? []);

          return (
            <tr key={product.id} className='hover:bg-surface-soft/60'>
              <Td className='min-w-56'>
                <Link
                  href={`/vendors/products/${product.id}`}
                  className='font-medium text-ink hover:underline'
                >
                  {product.title}
                </Link>
                <p className='text-caption text-ink-muted'>
                  {product.slug} · {product.unit}
                </p>
              </Td>
              <Td align='right' className='whitespace-nowrap'>
                {formatMoney(product.unitPrice, product.currency)}
              </Td>
              <Td align='right' className='whitespace-nowrap text-ink-muted'>
                {formatMoney(product.unitCost, product.currency)}
              </Td>
              <Td align='right'>
                <div className='flex flex-col items-end gap-1'>
                  <span className='font-semibold whitespace-nowrap'>
                    {stock} <span className='font-normal text-ink-muted'>{product.unit}</span>
                  </span>
                  <StockStatusBadge status={status} />
                </div>
              </Td>
              <Td>
                {product.tags.length === 0 ? (
                  <span className='text-ink-subtle'>—</span>
                ) : (
                  <div className='flex flex-wrap gap-1'>
                    {product.tags.map((tag) => (
                      <Badge key={tag.id} tone='neutral'>
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </Td>
              <Td className='text-ink-muted'>
                {product.collections.map((collection) => collection.name).join(', ') || (
                  <span className='text-ink-subtle'>—</span>
                )}
              </Td>
              {onDelete && (
                <Td align='right'>
                  <div className='flex justify-end gap-1'>
                    <IconLink
                      href={`/vendors/products/${product.id}/edit`}
                      label={t('edit', { title: product.title })}
                      variant='ghost'
                      size='sm'
                    >
                      <Icon name='edit' className='size-4' />
                    </IconLink>
                    <IconButton
                      label={t('delete', { title: product.title })}
                      variant='ghost'
                      size='sm'
                      disabled={deletingId === product.id}
                      onClick={() => onDelete(product)}
                    >
                      <Icon name='trash' className='size-4 text-danger' />
                    </IconButton>
                  </div>
                </Td>
              )}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
