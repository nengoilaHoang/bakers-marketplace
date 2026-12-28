import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import {
  createCardSetupIntent,
  createSavedPaymentMethod,
  deleteSavedPaymentMethod,
  getCardRemovalPlan,
  getSavedPaymentMethods,
  type CardRemovalPlan,
  type PaymentMethodType,
  SavedInternationalCard,
  SavedPaymentMethod,
} from '@/services/payments';
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import PaymentMethodArt, {
  type PaymentArtKind,
} from './payment/PaymentMethodArt';
import Alert from './ui/Alert';
import Button from './ui/Button';
import Field from './ui/Field';
import IconButton from './ui/IconButton';
import Icon from './ui/Icon';
import Input, { fieldClasses } from './ui/Input';
import Modal from './ui/Modal';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '',
);

// Ô nhập của Stripe nằm trong iframe nên không nhận class Tailwind: lấy màu từ token lúc chạy.
function cssToken(name: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    undefined
  );
}

function stripeElementOptions() {
  return {
    style: {
      base: {
        fontSize: '14px',
        color: cssToken('--color-ink'),
        '::placeholder': { color: cssToken('--color-ink-subtle') },
      },
    },
  };
}

type MethodOptionProps = Readonly<{
  kind: PaymentArtKind;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}>;

// Một lựa chọn trong hộp "Chọn phương thức thanh toán": ảnh minh hoạ + tên + mô tả ngắn.
function MethodOption({
  kind,
  title,
  description,
  disabled = false,
  onClick,
}: MethodOptionProps) {
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onClick}
      className='group rounded-box border-line bg-card enabled:hover:border-accent focus-visible:ring-accent flex w-full items-center gap-4 border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60'
    >
      <PaymentMethodArt kind={kind} />
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='text-body text-ink font-medium'>{title}</span>
        <span className='text-caption text-ink-muted font-light'>
          {description}
        </span>
      </span>
      <Icon
        name='chevron-right'
        className='text-ink-subtle size-5 shrink-0 transition-transform group-enabled:group-hover:translate-x-0.5'
      />
    </button>
  );
}

type AddInternationalCardFormProps = {
  onSuccess: (createdCard: SavedPaymentMethod) => void;
  onCancel: () => void;
};

const AddInternationalCardForm = ({
  onSuccess,
  onCancel,
}: AddInternationalCardFormProps) => {
  const t = useTranslations('shop.payment');
  const stripe = useStripe();
  const elements = useElements();

  const [cardHolderName, setCardHolderName] = useState('');
  const [isDefaultCard, setIsDefaultCard] = useState(false);
  const [addCardError, setAddCardError] = useState<string | null>(null);
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [elementOptions] = useState(stripeElementOptions);

  const handleSubmit = async () => {
    const trimmedName = cardHolderName.trim();
    if (!trimmedName) {
      setAddCardError(t('errors.holderRequired'));
      return;
    }

    const cardNumberEl = elements?.getElement(CardNumberElement);
    if (!stripe || !cardNumberEl) {
      setAddCardError(t('errors.stripeNotReady'));
      return;
    }

    setAddCardError(null);
    setIsAddingCard(true);

    try {
      const {
        data: { clientSecret },
      } = await createCardSetupIntent();

      const { error, setupIntent } = await stripe.confirmCardSetup(
        clientSecret,
        {
          payment_method: {
            card: cardNumberEl,
            billing_details: { name: trimmedName },
          },
        },
      );

      const providerMethodId =
        typeof setupIntent?.payment_method === 'string'
          ? setupIntent.payment_method
          : setupIntent?.payment_method?.id;

      if (error || !providerMethodId) {
        setAddCardError(error?.message ?? t('errors.verifyFailed'));
        return;
      }

      const res = await createSavedPaymentMethod({
        methodType: 'INTERNATIONAL_CARD',
        providerMethodId,
        cardHolderName: trimmedName,
        isDefault: isDefaultCard,
      });

      onSuccess(res.data);
    } catch (error: unknown) {
      setAddCardError(
        error instanceof ApiError ? error.message : t('errors.addFailed'),
      );
    } finally {
      setIsAddingCard(false);
    }
  };

  return (
    <div className='flex flex-col gap-4'>
      {addCardError && <Alert tone='danger'>{addCardError}</Alert>}

      <Field
        label={t('form.holder')}
        htmlFor='card-holder-name'
        required
        size='sm'
      >
        <Input
          id='card-holder-name'
          value={cardHolderName}
          autoCapitalize='characters'
          autoComplete='cc-name'
          placeholder='NGUYEN VAN A'
          onChange={(e) => setCardHolderName(e.target.value.toUpperCase())}
        />
      </Field>

      <Field label={t('form.number')} htmlFor='card-number' required size='sm'>
        <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
          <CardNumberElement
            id='card-number'
            options={elementOptions}
            className='w-full'
          />
        </div>
      </Field>

      <div className='grid grid-cols-2 gap-3'>
        <Field
          label={t('form.expiry')}
          htmlFor='card-expiry'
          required
          size='sm'
        >
          <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
            <CardExpiryElement
              id='card-expiry'
              options={elementOptions}
              className='w-full'
            />
          </div>
        </Field>

        <Field label='CVC' htmlFor='card-cvc' required size='sm'>
          <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
            <CardCvcElement
              id='card-cvc'
              options={elementOptions}
              className='w-full'
            />
          </div>
        </Field>
      </div>

      <label className='text-body-sm text-ink flex items-center gap-2'>
        <input
          type='checkbox'
          checked={isDefaultCard}
          onChange={(e) => setIsDefaultCard(e.target.checked)}
        />
        {t('form.makeDefault')}
      </label>

      <div className='flex justify-end gap-2 pt-2'>
        <Button
          type='button'
          variant='outline'
          size='md'
          disabled={isAddingCard}
          onClick={onCancel}
        >
          {t('form.cancel')}
        </Button>
        <Button
          type='button'
          size='md'
          disabled={isAddingCard || !stripe}
          onClick={() => void handleSubmit()}
        >
          {isAddingCard ? t('form.saving') : t('form.save')}
        </Button>
      </div>
    </div>
  );
};

type CardsDisplayProps = {
  selectedId: string | null;
  selectedMethodType?: PaymentMethodType;
  // Đơn định kỳ tự trừ tiền mỗi kỳ nên chỉ dùng được thẻ đã lưu: khoá các lựa chọn VNPAY một lần
  savedCardOnly?: boolean;
  onSelect: (id: string | null, methodType?: PaymentMethodType) => void;
};

const CardsDisplay = ({
  selectedId,
  selectedMethodType,
  savedCardOnly = false,
  onSelect,
}: CardsDisplayProps) => {
  const t = useTranslations('shop.payment');
  const locale = useLocale();
  const [selectionModalOpen, setSelectionModalOpen] = useState(false);
  const [isAddInternationalPaymentOpen, setIsAddInternationalPaymentOpen] =
    useState(false);

  const [icOpen, setIcOpen] = useState(false);

  const [icSavedMethods, setIcSavedMethods] = useState<
    Array<SavedInternationalCard>
  >([]);

  // Thẻ đang được hỏi "gỡ thẻ?": kế hoạch BE trả về (đơn định kỳ nào chuyển sang thẻ nào) hoặc lỗi
  const [removal, setRemoval] = useState<{
    id: string;
    plan: CardRemovalPlan | null;
    error: string | null;
    busy: boolean;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  // '' = lỗi không có câu từ BE: hiện câu mặc định theo ngôn ngữ lúc render
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      if (controller.signal.aborted) return;

      setIsLoading(true);
      setPaymentError(null);

      void getSavedPaymentMethods(controller.signal)
        .then((res) => {
          if (controller.signal.aborted) return;
          const list = res.data ?? [];
          const icMethods = list.filter(
            (m) => m.methodType === 'INTERNATIONAL_CARD',
          );
          setIcSavedMethods(icMethods);
          const defaultMethod =
            list.find((m) => m.isDefault) ?? list[0] ?? null;
          onSelectRef.current(
            defaultMethod?.id ?? null,
            defaultMethod?.methodType,
          );
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setPaymentError(error instanceof ApiError ? error.message : '');
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsLoading(false);
          }
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, []);

  const handleOpenModal = useCallback(() => {
    setIcOpen(false);
    setIsAddInternationalPaymentOpen(false);
    setSelectionModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectionModalOpen(false);
    setIcOpen(false);
    setIsAddInternationalPaymentOpen(false);
  }, []);

  const selectedIcMethod =
    icSavedMethods.find((m) => m.id === selectedId) ?? null;

  const startRemoval = (id: string) => {
    setRemoval({ id, plan: null, error: null, busy: true });
    void getCardRemovalPlan(id)
      .then((res) =>
        setRemoval((prev) =>
          prev?.id === id ? { ...prev, plan: res.data, busy: false } : prev,
        ),
      )
      .catch((error: unknown) =>
        setRemoval((prev) =>
          prev?.id === id
            ? {
                ...prev,
                busy: false,
                error:
                  error instanceof ApiError
                    ? error.message
                    : t('remove.failed'),
              }
            : prev,
        ),
      );
  };

  const confirmRemoval = async () => {
    if (!removal) return;
    const { id } = removal;
    setRemoval({ ...removal, busy: true, error: null });
    try {
      const { data } = await deleteSavedPaymentMethod(id);
      const removed = icSavedMethods.find((m) => m.id === id);
      const next = icSavedMethods
        .filter((m) => m.id !== id)
        .map((m) =>
          removed?.isDefault && m.id === data.replacement?.id
            ? { ...m, isDefault: true }
            : m,
        );
      setIcSavedMethods(next);
      if (selectedId === id) {
        const fallback = next.find((m) => m.isDefault) ?? next[0] ?? null;
        onSelect(fallback?.id ?? null, fallback?.methodType);
      }
      setRemoval(null);
    } catch (error: unknown) {
      setRemoval({
        ...removal,
        busy: false,
        error: error instanceof ApiError ? error.message : t('remove.failed'),
      });
    }
  };

  return (
    <>
      <fieldset className='rounded-card bg-card shadow-rest flex flex-col gap-5 px-5 py-6 sm:px-8'>
        <legend className='sr-only'>{t('title')}</legend>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-h4 text-primary-deep font-semibold'>
            {t('title')}
          </h2>
          {(selectedIcMethod ||
            selectedMethodType === 'ATM' ||
            selectedMethodType === 'QR_CODE') && (
            <Button
              type='button'
              variant='outline'
              size='md'
              onClick={handleOpenModal}
            >
              {t('change')}
            </Button>
          )}
        </div>

        {paymentError !== null ? (
          <Alert tone='danger'>{paymentError || t('errors.loadFailed')}</Alert>
        ) : isLoading ? (
          <div className='grid gap-3 sm:grid-cols-2'>
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className='rounded-box border-line bg-page h-20 animate-pulse border'
              />
            ))}
          </div>
        ) : selectedIcMethod ? (
          <div className='rounded-box border-primary bg-primary-tint shadow-rest flex items-center gap-4 border px-4 py-3'>
            <PaymentMethodArt kind='international' size='sm' />
            <span className='flex min-w-0 flex-col gap-0.5'>
              <span className='text-body-sm text-ink flex items-center gap-2 font-mono font-medium'>
                {selectedIcMethod.maskedNumber}
                {selectedIcMethod.isDefault && (
                  <span className='rounded-tick bg-primary/10 font-body text-micro text-primary px-1.5 py-0.5 font-medium'>
                    {t('default')}
                  </span>
                )}
              </span>
              <span className='text-body-sm text-ink truncate'>
                {selectedIcMethod.cardHolderName}
              </span>
              <span className='text-caption text-ink-muted font-light'>
                {t('cardSubtitle', {
                  network: selectedIcMethod.network,
                  expiry: `${String(selectedIcMethod.expiryMonth).padStart(2, '0')}/${String(selectedIcMethod.expiryYear).slice(-2)}`,
                })}
              </span>
            </span>
          </div>
        ) : selectedMethodType === 'ATM' || selectedMethodType === 'QR_CODE' ? (
          <div className='rounded-box border-primary bg-primary-tint shadow-rest flex items-center gap-4 border px-4 py-3'>
            <PaymentMethodArt kind='domestic' size='sm' />
            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <span className='text-body-sm text-ink font-medium'>
                {t('viaVnpay')}
              </span>
              <span className='text-caption text-ink-muted font-light'>
                {selectedMethodType === 'ATM' ? t('atmHint') : t('qrCodeHint')}
              </span>
            </span>
            <span className='bg-primary text-micro text-on-primary inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-medium'>
              <Icon name='check' className='size-3.5' />
              {t('selected')}
            </span>
          </div>
        ) : (
          <div className='flex flex-col gap-3'>
            <Button
              type='button'
              variant='outline'
              size='md'
              block
              onClick={handleOpenModal}
            >
              {t('choose')}
            </Button>
          </div>
        )}
      </fieldset>

      <Modal
        open={selectionModalOpen}
        onClose={handleCloseModal}
        title={
          isAddInternationalPaymentOpen
            ? t('modal.addInternational')
            : icOpen
              ? t('modal.chooseInternational')
              : t('choose')
        }
        size='content'
      >
        <div className='flex flex-col gap-4'>
          {!icOpen && !isAddInternationalPaymentOpen && (
            <div className='flex flex-col gap-3'>
              <MethodOption
                kind='international'
                title={t('methods.international.title')}
                description={t('methods.international.description')}
                onClick={() => {
                  setIcOpen(true);
                }}
              />

              <MethodOption
                kind='domestic'
                title={t('methods.atm.title')}
                description={
                  savedCardOnly
                    ? t('notForRecurring')
                    : t('methods.atm.description')
                }
                disabled={savedCardOnly}
                onClick={() => {
                  setIcOpen(false);
                  onSelect(null, 'ATM');
                  handleCloseModal();
                }}
              />

              <MethodOption
                kind='domestic'
                title={t('methods.qrCode.title')}
                description={
                  savedCardOnly
                    ? t('notForRecurring')
                    : t('methods.qrCode.description')
                }
                disabled={savedCardOnly}
                onClick={() => {
                  setIcOpen(false);
                  onSelect(null, 'QR_CODE');
                  handleCloseModal();
                }}
              />
            </div>
          )}

          {icOpen && (
            <>
              {!isAddInternationalPaymentOpen && (
                <>
                  {icSavedMethods.length === 0 ? (
                    <p className='text-body-sm text-ink-muted'>
                      {t('modal.noInternational')}
                    </p>
                  ) : (
                    icSavedMethods.map((method) => {
                      const isSelected = selectedId === method.id;
                      const subtitle = t('cardSubtitle', {
                        network: method.network,
                        expiry: `${String(method.expiryMonth).padStart(2, '0')}/${String(method.expiryYear).slice(-2)}`,
                      });
                      const isRemoving = removal?.id === method.id;
                      return (
                        <div key={method.id} className='flex flex-col gap-2'>
                          <div className='flex items-center gap-2'>
                            <label
                              className={cn(
                                'rounded-box focus-within:ring-accent flex min-w-0 flex-1 cursor-pointer items-start justify-between gap-3 border px-4 py-3 transition-colors focus-within:ring-2',
                                isSelected
                                  ? 'border-primary bg-primary-tint shadow-rest'
                                  : 'border-line bg-card hover:border-accent',
                              )}
                            >
                              <input
                                type='radio'
                                name='saved-payment-method'
                                value={method.id}
                                checked={isSelected}
                                onChange={() =>
                                  onSelect(method.id, method.methodType)
                                }
                                className='sr-only'
                              />
                              <span className='flex min-w-0 flex-col gap-0.5'>
                                <span className='text-body-sm text-ink flex items-center gap-2 font-mono font-medium'>
                                  {method.maskedNumber}
                                  {method.isDefault && (
                                    <span className='rounded-tick bg-primary/10 font-body text-micro text-primary px-1.5 py-0.5 font-medium'>
                                      {t('default')}
                                    </span>
                                  )}
                                </span>
                                <span className='text-body-sm text-ink truncate'>
                                  {method.cardHolderName}
                                </span>
                                <span className='text-caption text-ink-muted font-light'>
                                  {subtitle}
                                </span>
                              </span>
                            </label>
                            <IconButton
                              variant='ghost'
                              size='sm'
                              label={t('remove.button', {
                                card: method.maskedNumber,
                              })}
                              disabled={isRemoving}
                              onClick={() => startRemoval(method.id)}
                            >
                              <Icon
                                name='trash'
                                className='text-ink-muted size-4'
                              />
                            </IconButton>
                          </div>
                          {isRemoving && (
                            <div className='rounded-box border-line bg-page flex flex-col gap-3 border px-4 py-3'>
                              {removal.error ? (
                                <Alert tone='danger'>{removal.error}</Alert>
                              ) : !removal.plan ? (
                                <p className='text-body-sm text-ink-muted'>
                                  {t('remove.checking')}
                                </p>
                              ) : removal.plan.blocked ? (
                                <Alert tone='danger'>
                                  {t('remove.blocked', {
                                    count: removal.plan.preOrders.length,
                                  })}
                                </Alert>
                              ) : (
                                <p className='text-body-sm text-ink'>
                                  {removal.plan.preOrders.length > 0 &&
                                  removal.plan.replacement
                                    ? t('remove.moveNotice', {
                                        count: removal.plan.preOrders.length,
                                        card: removal.plan.replacement
                                          .maskedNumber,
                                      })
                                    : t('remove.confirmText')}
                                </p>
                              )}
                              <div className='flex justify-end gap-2'>
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='sm'
                                  disabled={removal.busy && !!removal.plan}
                                  onClick={() => setRemoval(null)}
                                >
                                  {t('remove.cancel')}
                                </Button>
                                {removal.plan && !removal.plan.blocked && (
                                  <Button
                                    type='button'
                                    variant='danger'
                                    size='sm'
                                    disabled={removal.busy}
                                    onClick={() => void confirmRemoval()}
                                  >
                                    {removal.busy
                                      ? t('remove.removing')
                                      : t('remove.confirm')}
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}

                  <Button
                    type='button'
                    variant='outline'
                    size='md'
                    shape='rounded'
                    block
                    onClick={() => {
                      setIsAddInternationalPaymentOpen(true);
                    }}
                  >
                    {t('modal.addInternationalButton')}
                  </Button>

                  <div className='flex justify-end gap-2 pt-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='md'
                      onClick={() => setIcOpen(false)}
                    >
                      {t('modal.back')}
                    </Button>
                    <Button type='button' size='md' onClick={handleCloseModal}>
                      {t('modal.confirm')}
                    </Button>
                  </div>
                </>
              )}

              {isAddInternationalPaymentOpen && (
                <Elements
                  stripe={stripePromise}
                  options={{ locale: locale === 'en' ? 'en' : 'vi' }}
                >
                  <AddInternationalCardForm
                    onCancel={() => setIsAddInternationalPaymentOpen(false)}
                    onSuccess={(createdCard) => {
                      if (createdCard.methodType === 'INTERNATIONAL_CARD') {
                        setIcSavedMethods((prev) => [
                          ...(createdCard.isDefault
                            ? prev.map((m) => ({ ...m, isDefault: false }))
                            : prev),
                          createdCard,
                        ]);
                      }
                      onSelect(createdCard.id, createdCard.methodType);
                      handleCloseModal();
                    }}
                  />
                </Elements>
              )}
            </>
          )}
        </div>
      </Modal>
    </>
  );
};

export default CardsDisplay;
