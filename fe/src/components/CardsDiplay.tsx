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
import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from './ui/Alert';
import Button from './ui/Button';
import Field from './ui/Field';
import Input, { fieldClasses } from './ui/Input';
import Modal from './ui/Modal';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '',
);

const STRIPE_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '14px',
      color: '#1f1a17',
      '::placeholder': { color: '#9ca3af' },
    },
  },
};

type AddInternationalCardFormProps = {
  onSuccess: (createdCard: SavedPaymentMethod) => void;
  onCancel: () => void;
};

const AddInternationalCardForm = ({
  onSuccess,
  onCancel,
}: AddInternationalCardFormProps) => {
  const stripe = useStripe();
  const elements = useElements();

  const [cardHolderName, setCardHolderName] = useState('');
  const [isDefaultCard, setIsDefaultCard] = useState(false);
  const [addCardError, setAddCardError] = useState<string | null>(null);
  const [isAddingCard, setIsAddingCard] = useState(false);

  const handleSubmit = async () => {
    const trimmedName = cardHolderName.trim();
    if (!trimmedName) {
      setAddCardError('Vui lòng nhập tên chủ thẻ.');
      return;
    }

    const cardNumberEl = elements?.getElement(CardNumberElement);
    if (!stripe || !cardNumberEl) {
      setAddCardError('Stripe chưa sẵn sàng. Vui lòng thử lại.');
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
        setAddCardError(error?.message ?? 'Không thể xác thực thẻ.');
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
          : 'Không thể thêm phương thức thanh toán.',
      );
    } finally {
      setIsAddingCard(false);
    }
  };

  return (
    <div className='flex flex-col gap-4'>
      {addCardError && <Alert tone='danger'>{addCardError}</Alert>}

      <Field label='Tên chủ thẻ' htmlFor='card-holder-name' required size='sm'>
        <Input
          id='card-holder-name'
          value={cardHolderName}
          autoCapitalize='characters'
          autoComplete='cc-name'
          placeholder='NGUYEN VAN A'
          onChange={(e) => setCardHolderName(e.target.value.toUpperCase())}
        />
      </Field>

      <Field label='Số thẻ' htmlFor='card-number' required size='sm'>
        <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
          <CardNumberElement
            id='card-number'
            options={STRIPE_ELEMENT_OPTIONS}
            className='w-full'
          />
        </div>
      </Field>

      <div className='grid grid-cols-2 gap-3'>
        <Field label='Ngày hết hạn' htmlFor='card-expiry' required size='sm'>
          <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
            <CardExpiryElement
              id='card-expiry'
              options={STRIPE_ELEMENT_OPTIONS}
              className='w-full'
            />
          </div>
        </Field>

        <Field label='CVC' htmlFor='card-cvc' required size='sm'>
          <div className={cn(fieldClasses(), 'flex h-10 items-center')}>
            <CardCvcElement
              id='card-cvc'
              options={STRIPE_ELEMENT_OPTIONS}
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
        Đặt làm phương thức mặc định
      </label>

      <div className='flex justify-end gap-2 pt-2'>
        <Button
          type='button'
          variant='outline'
          size='md'
          disabled={isAddingCard}
          onClick={onCancel}
        >
          Huỷ
        </Button>
        <Button
          type='button'
          size='md'
          disabled={isAddingCard || !stripe}
          onClick={() => void handleSubmit()}
        >
          {isAddingCard ? 'Đang lưu...' : 'Lưu thẻ'}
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
              : 'Không thể tải danh sách phương thức thanh toán đã lưu.',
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
      <fieldset className='flex flex-col gap-5 rounded-panel bg-surface px-5 py-6 sm:px-8'>
        <legend className='sr-only'>Phương thức thanh toán</legend>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-h4 font-semibold text-ink'>
            Phương thức thanh toán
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
              Thay đổi
            </Button>
          )}
        </div>

        {paymentError ? (
          <Alert tone='danger'>{paymentError}</Alert>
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
          <div className='flex items-start justify-between gap-3 rounded-box border border-primary bg-primary-soft px-4 py-3'>
            <span className='flex min-w-0 flex-col gap-0.5'>
              <span className='flex items-center gap-2 font-mono text-body-sm font-medium text-ink'>
                {selectedIcMethod.maskedNumber}
                {selectedIcMethod.isDefault && (
                  <span className='rounded bg-primary/10 px-1.5 py-0.5 font-sans text-[11px] font-medium text-primary'>
                    Mặc định
                  </span>
                )}
              </span>
              <span className='truncate text-body-sm text-ink'>
                {selectedIcMethod.cardHolderName}
              </span>
              <span className='text-caption font-light text-ink-muted'>
                {`${selectedIcMethod.network} · Hết hạn ${String(selectedIcMethod.expiryMonth).padStart(2, '0')}/${String(selectedIcMethod.expiryYear).slice(-2)}`}
              </span>
            </span>
          </div>
        ) : selectedDcMethod || selectedMethodType === 'DOMESTIC_CARD' ? (
          <div className='flex items-center justify-between gap-3 rounded-box border border-primary bg-primary-soft px-4 py-3'>
            <span className='text-body-sm font-medium text-ink'>
              {selectedDcMethod
                ? 'Thẻ nội địa đã chọn'
                : 'Thanh toán qua VNPAY (Thẻ nội địa)'}
            </span>
            {!selectedDcMethod && (
              <span className='rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary'>
                Đã chọn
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
              Chọn phương thức thanh toán
            </Button>
          </div>
        )}
      </fieldset>

      <Modal
        open={selectionModalOpen}
        onClose={handleCloseModal}
        title={
          isAddInternationalPaymentOpen
            ? 'Thêm thẻ quốc tế mới'
            : icOpen
              ? 'Chọn thẻ quốc tế'
              : 'Chọn phương thức thanh toán'
        }
        size='content'
      >
        <div className='flex flex-col gap-4'>
          {!icOpen && !dcOpen && !isAddInternationalPaymentOpen && (
            <div className='flex flex-col gap-3'>
              <Button
                type='button'
                variant='outline'
                size='lg'
                shape='rounded'
                block
                onClick={() => {
                  setDcOpen(false);
                  setIcOpen(true);
                }}
              >
                Thẻ quốc tế (Visa, Mastercard)
              </Button>

              <Button
                type='button'
                variant='outline'
                size='lg'
                shape='rounded'
                block
                onClick={() => {
                  setIcOpen(false);
                  setDcOpen(false);
                  onSelect(null, 'DOMESTIC_CARD');
                  handleCloseModal();
                }}
              >
                Thẻ nội địa (VNPAY)
              </Button>
            </div>
          )}

          {icOpen && (
            <>
              {!isAddInternationalPaymentOpen && (
                <>
                  {icSavedMethods.length === 0 ? (
                    <p className='text-body-sm text-ink-muted'>
                      Chưa có thẻ quốc tế nào được lưu.
                    </p>
                  ) : (
                    icSavedMethods.map((method) => {
                      const isSelected = selectedId === method.id;
                      const subtitle = `${method.network} · Hết hạn ${String(method.expiryMonth).padStart(2, '0')}/${String(method.expiryYear).slice(-2)}`;
                      return (
                        <label
                          key={method.id}
                          className={cn(
                            'flex cursor-pointer items-start justify-between gap-3 rounded-box border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent',
                            isSelected
                              ? 'border-primary bg-primary-soft'
                              : 'border-line bg-page hover:border-accent',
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
                                <span className='rounded bg-primary/10 px-1.5 py-0.5 font-sans text-[11px] font-medium text-primary'>
                                  Mặc định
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
                    + Thêm thẻ quốc tế mới
                  </Button>

                  <div className='flex justify-end gap-2 pt-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='md'
                      onClick={() => setIcOpen(false)}
                    >
                      Quay lại
                    </Button>
                    <Button type='button' size='md' onClick={handleCloseModal}>
                      Xác nhận
                    </Button>
                  </div>
                </>
              )}

              {isAddInternationalPaymentOpen && (
                <Elements stripe={stripePromise} options={{ locale: 'vi' }}>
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
