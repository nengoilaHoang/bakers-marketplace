import { useTranslations } from 'next-intl';
import Link from 'next/link';

import StockStatusBadge from '@/components/stock/StockStatusBadge';
import Badge from '@/components/ui/Badge';
import Button, { ButtonLink } from '@/components/ui/Button';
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
  const tc = useTranslations('common.actions');
  const { formatMoney } = useFormat();
  return (
    <Table caption={t('caption')} stack>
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
              <Td className='lg:min-w-48'>
                <Link
                  href={`/vendors/products/${product.id}`}
                  className='font-medium text-ink hover:underline max-lg:text-body max-lg:font-semibold'
                >
                  {product.title}
                </Link>
                <p className='text-caption text-ink-muted'>
                  {product.slug} · {product.unit}
                </p>
              </Td>
              <Td label={t('price')} align='right' className='whitespace-nowrap'>
                {formatMoney(product.unitPrice, product.currency)}
              </Td>
              <Td label={t('cost')} align='right' className='whitespace-nowrap text-ink-muted'>
                {formatMoney(product.unitCost, product.currency)}
              </Td>
              <Td label={t('stock')} align='right'>
                <div className='flex flex-col items-end gap-1'>
                  <span className='font-semibold whitespace-nowrap'>
                    {stock} <span className='font-normal text-ink-muted'>{product.unit}</span>
                  </span>
                  <StockStatusBadge status={status} />
                </div>
              </Td>
              <Td label={t('tags')}>
                {product.tags.length === 0 ? (
                  <span className='text-ink-subtle'>—</span>
                ) : (
                  <div className='flex flex-wrap gap-1 max-lg:justify-end'>
                    {product.tags.map((tag) => (
                      <Badge key={tag.id} tone='neutral'>
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </Td>
              <Td label={t('collections')} className='text-ink-muted'>
                {product.collections.map((collection) => collection.name).join(', ') || (
                  <span className='text-ink-subtle'>—</span>
                )}
              </Td>
              {onDelete && (
                <Td align='right'>
                  <div className='flex justify-end gap-1 max-lg:hidden'>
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
                  {/* Điện thoại (hàng thành thẻ): hai nút có chữ, chia đôi bề ngang cho dễ bấm */}
                  <div className='grid grid-cols-2 gap-2 pt-1 lg:hidden'>
                    <ButtonLink
                      href={`/vendors/products/${product.id}/edit`}
                      variant='outline'
                      aria-label={t('edit', { title: product.title })}
                    >
                      <Icon name='edit' className='size-4' />
                      {tc('edit')}
                    </ButtonLink>
                    <Button
                      variant='danger'
                      aria-label={t('delete', { title: product.title })}
                      disabled={deletingId === product.id}
                      onClick={() => onDelete(product)}
                    >
                      <Icon name='trash' className='size-4' />
                      {tc('delete')}
                    </Button>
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
