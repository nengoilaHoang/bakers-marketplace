import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import {
  createSavedPaymentMethod,
  getSavedPaymentMethods,
  type PaymentMethodType,
  SavedDomesticCard,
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
import PaymentMethodArt, { type PaymentArtKind } from './payment/PaymentMethodArt';
import Alert from './ui/Alert';
import Button from './ui/Button';
import Field from './ui/Field';
import Icon from './ui/Icon';
import Input, { fieldClasses } from './ui/Input';
import Modal from './ui/Modal';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '',
);

// Ô nhập của Stripe nằm trong iframe nên không nhận class Tailwind: lấy màu từ token lúc chạy.
function cssToken(name: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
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
  onClick: () => void;
}>;

// Một lựa chọn trong hộp "Chọn phương thức thanh toán": ảnh minh hoạ + tên + mô tả ngắn.
function MethodOption({ kind, title, description, onClick }: MethodOptionProps) {
  return (
    <button
      type='button'
      onClick={onClick}
      className='group flex w-full items-center gap-4 rounded-box border border-line bg-card p-3 text-left transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
    >
      <PaymentMethodArt kind={kind} />
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='text-body font-medium text-ink'>{title}</span>
        <span className='text-caption font-light text-ink-muted'>{description}</span>
      </span>
      <Icon
        name='chevron-right'
        className='size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5'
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
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardNumberEl,
        billing_details: { name: trimmedName },
      });

      if (error || !paymentMethod) {
        setAddCardError(error?.message ?? t('errors.verifyFailed'));
        return;
      }

      const res = await createSavedPaymentMethod({
        methodType: 'INTERNATIONAL_CARD',
        providerMethodId: paymentMethod.id,
        cardHolderName: trimmedName,
        isDefault: isDefaultCard,
      });

      onSuccess(res.data);
    } catch (error: unknown) {
      setAddCardError(
        error instanceof ApiError
          ? error.message
          : t('errors.addFailed'),
      );
    } finally {
      setIsAddingCard(false);
    }
  };

  return (
    <div className='flex flex-col gap-4'>
      {addCardError && <Alert tone='danger'>{addCardError}</Alert>}

      <Field label={t('form.holder')} htmlFor='card-holder-name' required size='sm'>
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
        <Field label={t('form.expiry')} htmlFor='card-expiry' required size='sm'>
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

      <label className='flex items-center gap-2 text-body-sm text-ink'>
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
  onSelect: (id: string | null, methodType?: PaymentMethodType) => void;
};

const CardsDisplay = ({
  selectedId,
  selectedMethodType,
  onSelect,
}: CardsDisplayProps) => {
  const t = useTranslations('shop.payment');
  const locale = useLocale();
  const [selectionModalOpen, setSelectionModalOpen] = useState(false);
  const [isAddInternationalPaymentOpen, setIsAddInternationalPaymentOpen] =
    useState(false);

  const [icOpen, setIcOpen] = useState(false);
  const [dcOpen, setDcOpen] = useState(false);

  const [dcSavedMethods, setDcSavedMethods] = useState<
    Array<SavedDomesticCard>
  >([]);
  const [icSavedMethods, setIcSavedMethods] = useState<
    Array<SavedInternationalCard>
  >([]);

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
          const dcMethods = list.filter(
            (m) => m.methodType === 'DOMESTIC_CARD',
          );
          const icMethods = list.filter(
            (m) => m.methodType === 'INTERNATIONAL_CARD',
          );
          setDcSavedMethods(dcMethods);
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
          setPaymentError(
            error instanceof ApiError
              ? error.message
              : '',
          );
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
    setDcOpen(false);
    setIsAddInternationalPaymentOpen(false);
    setSelectionModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectionModalOpen(false);
    setIcOpen(false);
    setDcOpen(false);
    setIsAddInternationalPaymentOpen(false);
  }, []);

  const selectedIcMethod =
    icSavedMethods.find((m) => m.id === selectedId) ?? null;
  const selectedDcMethod =
    dcSavedMethods.find((m) => m.id === selectedId) ?? null;

  return (
    <>
      <fieldset className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8'>
        <legend className='sr-only'>{t('title')}</legend>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-h4 font-semibold text-primary-deep'>
            {t('title')}
          </h2>
          {(selectedIcMethod ||
            selectedDcMethod ||
            selectedMethodType === 'DOMESTIC_CARD') && (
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
                className='h-20 animate-pulse rounded-box border border-line bg-page'
              />
            ))}
          </div>
        ) : selectedIcMethod ? (
          <div className='flex items-center gap-4 rounded-box border border-primary bg-primary-tint px-4 py-3 shadow-rest'>
            <PaymentMethodArt kind='international' size='sm' />
            <span className='flex min-w-0 flex-col gap-0.5'>
              <span className='flex items-center gap-2 font-mono text-body-sm font-medium text-ink'>
                {selectedIcMethod.maskedNumber}
                {selectedIcMethod.isDefault && (
                  <span className='rounded-tick bg-primary/10 px-1.5 py-0.5 font-body text-micro font-medium text-primary'>
                    {t('default')}
                  </span>
                )}
              </span>
              <span className='truncate text-body-sm text-ink'>
                {selectedIcMethod.cardHolderName}
              </span>
              <span className='text-caption font-light text-ink-muted'>
                {t('cardSubtitle', {
                  network: selectedIcMethod.network,
                  expiry: `${String(selectedIcMethod.expiryMonth).padStart(2, '0')}/${String(selectedIcMethod.expiryYear).slice(-2)}`,
                })}
              </span>
            </span>
          </div>
        ) : selectedDcMethod || selectedMethodType === 'DOMESTIC_CARD' ? (
          <div className='flex items-center gap-4 rounded-box border border-primary bg-primary-tint px-4 py-3 shadow-rest'>
            <PaymentMethodArt kind='domestic' size='sm' />
            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <span className='text-body-sm font-medium text-ink'>
                {selectedDcMethod
                  ? t('domesticSelected')
                  : t('viaVnpay')}
              </span>
              <span className='text-caption font-light text-ink-muted'>
                {t('domesticHint')}
              </span>
            </span>
            {!selectedDcMethod && (
              <span className='inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-micro font-medium text-on-primary'>
                <Icon name='check' className='size-3.5' />
                {t('selected')}
              </span>
            )}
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
          {!icOpen && !dcOpen && !isAddInternationalPaymentOpen && (
            <div className='flex flex-col gap-3'>
              <MethodOption
                kind='international'
                title={t('methods.international.title')}
                description={t('methods.international.description')}
                onClick={() => {
                  setDcOpen(false);
                  setIcOpen(true);
                }}
              />

              <MethodOption
                kind='domestic'
                title={t('methods.domestic.title')}
                description={t('methods.domestic.description')}
                onClick={() => {
                  setIcOpen(false);
                  setDcOpen(false);
                  onSelect(null, 'DOMESTIC_CARD');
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
                      return (
                        <label
                          key={method.id}
                          className={cn(
                            'flex cursor-pointer items-start justify-between gap-3 rounded-box border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent',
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
                            <span className='flex items-center gap-2 font-mono text-body-sm font-medium text-ink'>
                              {method.maskedNumber}
                              {method.isDefault && (
                                <span className='rounded-tick bg-primary/10 px-1.5 py-0.5 font-body text-micro font-medium text-primary'>
                                  {t('default')}
                                </span>
                              )}
                            </span>
                            <span className='truncate text-body-sm text-ink'>
                              {method.cardHolderName}
                            </span>
                            <span className='text-caption font-light text-ink-muted'>
                              {subtitle}
                            </span>
                          </span>
                        </label>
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
                <Elements stripe={stripePromise} options={{ locale: locale === 'en' ? 'en' : 'vi' }}>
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
