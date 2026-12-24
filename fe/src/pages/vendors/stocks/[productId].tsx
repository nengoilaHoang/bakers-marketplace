import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useState, type FormEvent } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import { LineChart, type LineChartPoint } from '@/components/statistics/LineChart';
import StockStatusBadge from '@/components/stock/StockStatusBadge';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import { ErrorState } from '@/components/ui/ErrorState';
import Field from '@/components/ui/Field';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import useAuth from '@/hooks/user/useAuthContext';
import type { NextPageWithLayout } from '@/pages/_app';
import { productApi } from '@/services/products';
import type { Product } from '@/types/product';
import type { StockAlertType } from '@/types/stock';
import { blockNonNumericKeys } from '@/utils/numericInput';
import {
  STOCK_ALERT_TYPES,
  getStockStatus,
  getThresholdOrderError,
  planAlertChanges,
} from '@/utils/stockStatus';

type AdjustMode = 'set' | 'add' | 'subtract';

type Message = { ok: boolean; text: string };

type ThresholdField = { enabled: boolean; value: string };
type ThresholdForm = Record<StockAlertType, ThresholdField>;

// Nhãn từng cách điều chỉnh: vendor.stocks.detail.adjust.modes.<cách>
const ADJUST_MODES: AdjustMode[] = ['add', 'subtract', 'set'];

function toThresholdForm(product: Product): ThresholdForm {
  const alerts = product.stock?.alerts ?? [];

  return Object.fromEntries(
    STOCK_ALERT_TYPES.map((alertType) => {
      const alert = alerts.find((item) => item.alertType === alertType);
      return [
        alertType,
        {
          enabled: Boolean(alert),
          value: alert ? String(alert.threshold) : '',
        },
      ];
    }),
  ) as ThresholdForm;
}

const StockDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.stocks.detail');
  const ts = useTranslations('vendor.stock');
  const locale = useLocale();
  const router = useRouter();
  const productId =
    typeof router.query.productId === 'string'
      ? router.query.productId
      : undefined;
  const { account } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [stockHistory, setStockHistory] = useState<LineChartPoint[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<AdjustMode>('add');
  const [amount, setAmount] = useState('');
  const [adjustMessage, setAdjustMessage] = useState<Message | null>(null);

  const [thresholds, setThresholds] = useState<ThresholdForm | null>(null);
  const [alertMessage, setAlertMessage] = useState<Message | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    if (!productId) return;

    try {
      const [response, historyRes] = await Promise.all([
        productApi.getById(productId),
        productApi.getStockHistory(productId).catch(() => ({ data: [] })),
      ]);
      setProduct(response.data);
      setThresholds(toThresholdForm(response.data));
      setStockHistory(
        historyRes.data.map((point) => ({
          label: new Date(point.recordedAt).toLocaleDateString(locale, {
            month: 'short',
            day: 'numeric',
          }),
          value: point.stock,
        })),
      );
      setLoadError(null);
    } catch (error) {
      setLoadError((error as Error).message);
    }
  }, [locale, productId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleAdjust(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product) return;

    const value = Number(amount);
    const isValid =
      Number.isInteger(value) && (mode === 'set' ? value >= 0 : value > 0);

    if (!isValid) {
      setAdjustMessage({
        ok: false,
        text: mode === 'set' ? t('adjust.invalidSet') : t('adjust.invalidDelta'),
      });
      return;
    }

    setIsSaving(true);
    setAdjustMessage(null);

    try {
      if (mode === 'set') {
        await productApi.updateStock(product.id, value);
      } else {
        await productApi.adjustStock(
          product.id,
          mode === 'add' ? value : -value,
        );
      }

      setAmount('');
      setAdjustMessage({ ok: true, text: t('adjust.saved') });
      await load();
    } catch (error) {
      setAdjustMessage({ ok: false, text: (error as Error).message });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveThresholds(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !thresholds) return;

    const next = [];

    for (const alertType of STOCK_ALERT_TYPES) {
      const field = thresholds[alertType];
      if (!field.enabled) continue;

      const value = Number(field.value);

      if (field.value.trim() === '' || !Number.isInteger(value) || value < 0) {
        setAlertMessage({
          ok: false,
          text: t('alerts.invalid', { label: ts(`alert.${alertType}`) }),
        });
        return;
      }

      next.push({ alertType, threshold: value });
    }

    const orderError = getThresholdOrderError(next, ts);

    if (orderError) {
      setAlertMessage({ ok: false, text: orderError });
      return;
    }

    setIsSaving(true);
    setAlertMessage(null);

    try {
      for (const change of planAlertChanges(
        product.stock?.alerts ?? [],
        next,
      )) {
        if (change.action === 'remove') {
          await productApi.removeAlert(product.id, change.alertType);
        } else {
          await productApi.setAlert(
            product.id,
            change.alertType,
            change.threshold,
          );
        }
      }

      setAlertMessage({ ok: true, text: t('alerts.saved') });
    } catch (error) {
      setAlertMessage({ ok: false, text: (error as Error).message });
    } finally {
      setIsSaving(false);
      await load();
    }
  }

  function updateThreshold(
    alertType: StockAlertType,
    patch: Partial<ThresholdField>,
  ) {
    setThresholds((current) =>
      current
        ? { ...current, [alertType]: { ...current[alertType], ...patch } }
        : current,
    );
  }

  const breadcrumb = [
    { label: t('breadcrumb'), href: '/vendors/stocks' },
    { label: product?.title ?? t('detailBreadcrumb') },
  ];

  if (loadError) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb} size='narrow'>
        <ErrorState
          title={t('loadError')}
          message={loadError}
          onRetry={() => void load()}
        />
      </DashboardPage>
    );
  }

  if (!product || !thresholds) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb} size='narrow'>
        <PanelSkeleton />
        <PanelSkeleton />
      </DashboardPage>
    );
  }

  const stock = product.stock?.stock ?? 0;
  const alerts = product.stock?.alerts ?? [];
  const status = getStockStatus(stock, alerts);
  const isOwner = account?.id === product.vendorId;
  const alertColors: Record<StockAlertType, string> = {
    MINIMUM: 'var(--color-danger)',
    REORDER: 'var(--color-warning-strong)',
    MAXIMUM: 'var(--color-info-strong)',
  };
  const chartThresholds = alerts.map((alert) => ({
    value: alert.threshold,
    label: ts(`alert.${alert.alertType}`),
    color: alertColors[alert.alertType],
  }));
  const chartData: LineChartPoint[] =
    stockHistory.length > 0
      ? stockHistory
      : [
          {
            label: new Date().toLocaleDateString(locale, {
              month: 'short',
              day: 'numeric',
            }),
            value: stock,
          },
        ];

  return (
    <DashboardPage
      title={t('pageTitle', { title: product.title })}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {product.title}
          <StockStatusBadge status={status} />
        </span>
      }
      breadcrumb={breadcrumb}
      size='narrow'
      actions={
        <ButtonLink
          href={`/vendors/products/${product.id}`}
          variant='outline'
          size='sm'
        >
          {t('viewProduct')}
        </ButtonLink>
      }
    >
      {!isOwner && (
        <Alert tone='warning'>
          {t('notOwner')}
        </Alert>
      )}

      {/* ---------- Track Stock Levels ---------- */}
      <Panel title={t('level')}>
        <p className='mb-4'>
          <span className='text-display font-semibold text-ink'>{stock}</span>{' '}
          <span className='text-lead text-ink-muted'>{product.unit}</span>
        </p>
        <LineChart
          data={chartData}
          ariaLabel={ts('lineChart.ariaLabel')}
          emptyMessage={ts('lineChart.empty')}
          thresholds={chartThresholds}
          formatValue={(value) => `${value} ${product.unit}`}
          formatAxisValue={(value) => String(value)}
        />
      </Panel>

      {/* ---------- Manage Stocks ---------- */}
      <Panel
        onSubmit={(event) => void handleAdjust(event)}
        title={t('adjust.title')}
        description={t('adjust.description')}
      >
        <div className='flex flex-wrap items-end gap-3'>
          <Field label={t('adjust.mode')} htmlFor='adjust-mode' size='sm'>
            <Select
              id='adjust-mode'
              value={mode}
              onChange={(event) => setMode(event.target.value as AdjustMode)}
            >
              {ADJUST_MODES.map((key) => (
                <option key={key} value={key}>
                  {t(`adjust.modes.${key}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={t('adjust.amount', { unit: product.unit })}
            htmlFor='adjust-amount'
            size='sm'
          >
            <div className='w-36'>
              <Input
                id='adjust-amount'
                type='number'
                min={0}
                onKeyDown={blockNonNumericKeys}
                size='sm'
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder='0'
              />
            </div>
          </Field>
          <Button type='submit' disabled={isSaving || !isOwner}>
            {t('adjust.submit')}
          </Button>
        </div>
        {adjustMessage && (
          <Alert
            tone={adjustMessage.ok ? 'success' : 'danger'}
            className='mt-4'
          >
            {adjustMessage.text}
          </Alert>
        )}
      </Panel>

      {/* ---------- Configure Stock Alerts ---------- */}
      <Panel
        onSubmit={(event) => void handleSaveThresholds(event)}
        title={t('alerts.title')}
        description={t('alerts.description')}
      >
        <div className='flex flex-col gap-3'>
          {STOCK_ALERT_TYPES.map((alertType) => (
            <div key={alertType} className='flex flex-wrap items-center gap-4'>
              <div className='w-44'>
                <Checkbox
                  label={ts(`alert.${alertType}`)}
                  checked={thresholds[alertType].enabled}
                  onChange={(event) =>
                    updateThreshold(alertType, {
                      enabled: event.target.checked,
                    })
                  }
                />
              </div>
              <div className='w-36'>
                <Input
                  type='number'
                  min={0}
                  onKeyDown={blockNonNumericKeys}
                  size='sm'
                  value={thresholds[alertType].value}
                  disabled={!thresholds[alertType].enabled}
                  onChange={(event) =>
                    updateThreshold(alertType, { value: event.target.value })
                  }
                  aria-label={t('alerts.valueLabel', { label: ts(`alert.${alertType}`) })}
                />
              </div>
              <span className='text-body-sm text-ink-muted'>
                {product.unit}
              </span>
            </div>
          ))}
        </div>

        <Button type='submit' disabled={isSaving || !isOwner} className='mt-5'>
          {t('alerts.submit')}
        </Button>
        {alertMessage && (
          <Alert tone={alertMessage.ok ? 'success' : 'danger'} className='mt-4'>
            {alertMessage.text}
          </Alert>
        )}
      </Panel>
    </DashboardPage>
  );
};

StockDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default StockDetailPage;
