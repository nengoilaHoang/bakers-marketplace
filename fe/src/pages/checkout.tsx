import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import CardsDisplay from '@/components/CardsDiplay';
import AppLayout from '@/components/layout/AppLayout';
import OrderTotals from '@/components/orders/OrderTotals';
import {
  countCycles,
  FREQUENCY_LABELS,
  vnDateInput,
} from '@/components/pre-orders/PreOrderStatus';
import { maxSkippedCycles } from '@/components/pre-orders/skipLimit';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import Field from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import Input, { Textarea } from '@/components/ui/Input';
import PageTitle from '@/components/ui/PageTitle';
import Select from '@/components/ui/Select';
import {
  groupByBrand,
  removeFromCart,
  useCart,
  type CartItem,
} from '@/hooks/useCart';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { placeOrder, type ShippingAddress } from '@/services/orders';
import {
  getFxRate,
  type FxRateResponse,
  type PaymentMethodType,
} from '@/services/payments';
import { createPreOrder, type RecurrenceFrequency } from '@/services/preOrders';
import { formatMoney } from '@/utils/format';
import { loadWards, VN_PROVINCES, type VnWard } from '@/utils/vnAddress';

// Địa chỉ lần đặt trước, để điền sẵn lần sau (chỉ lưu trên trình duyệt này).
const ADDRESS_STORAGE_KEY = 'bakers-shipping-address';
const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;
// Ngày bắt đầu đặt định kỳ: từ hôm nay tới 60 ngày sau (BE kiểm tra lại).
const PRE_ORDER_MAX_START_DAYS = 60;
const DURATION_OPTIONS = Array.from({ length: 12 }, (_, index) => index + 1);

type OrderMode = 'once' | 'recurring';

type AddressField = keyof ShippingAddress;
type FieldErrors = Partial<Record<AddressField, string>>;

// Ô nhập tay; tỉnh và phường chọn từ danh sách (không cho gõ tay).
const TEXT_FIELDS: {
  name: 'recipientName' | 'phone' | 'streetAddress';
  label: string;
  placeholder: string;
}[] = [
  { name: 'recipientName', label: 'Người nhận', placeholder: 'Họ và tên' },
  { name: 'phone', label: 'Số điện thoại', placeholder: 'Ví dụ: 0901234567' },
  { name: 'streetAddress', label: 'Địa chỉ', placeholder: 'Số nhà, tên đường' },
];

function loadSavedAddress(fallbackName: string): ShippingAddress {
  const empty = {
    recipientName: fallbackName,
    phone: '',
    streetAddress: '',
    ward: '',
    province: '',
  };

  try {
    const raw = window.localStorage.getItem(ADDRESS_STORAGE_KEY);
    const saved = raw
      ? { ...empty, ...(JSON.parse(raw) as ShippingAddress), note: '' }
      : empty;
    // Địa chỉ lưu từ trước (có thể gõ tay) không khớp danh sách tỉnh thì bỏ tỉnh và phường.
    return VN_PROVINCES.some((province) => province.name === saved.province)
      ? saved
      : { ...saved, province: '', ward: '' };
  } catch {
    return empty;
  }
}

function validate(address: ShippingAddress): FieldErrors {
  const errors: FieldErrors = {};

  for (const field of TEXT_FIELDS) {
    if (!address[field.name].trim())
      errors[field.name] = `Vui lòng nhập ${field.label.toLowerCase()}.`;
  }
  if (!address.province) errors.province = 'Vui lòng chọn tỉnh / thành phố.';
  if (!address.ward) errors.ward = 'Vui lòng chọn phường / xã.';
  if (address.phone.trim() && !PHONE_PATTERN.test(address.phone.trim())) {
    errors.phone = 'Số điện thoại gồm 10–11 chữ số, bắt đầu bằng 0 hoặc +84.';
  }

  return errors;
}

function getOrderErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'INSUFFICIENT_STOCK') {
      return 'Một số món không còn đủ hàng. Hãy quay lại giỏ hàng để cập nhật số lượng.';
    }
    if (error.code === 'PRODUCT_NOT_FOUND') {
      return 'Một số món đã ngừng bán. Hãy quay lại giỏ hàng để cập nhật.';
    }
    if (error.code === 'INVALID_PAYMENT_METHOD') {
      return 'Thẻ đã chọn không dùng được cho đặt định kỳ. Hãy chọn một thẻ đã lưu của bạn.';
    }
    if (error.code === 'INVALID_START_DATE') {
      return `Ngày bắt đầu phải từ hôm nay tới ${PRE_ORDER_MAX_START_DAYS} ngày sau.`;
    }
    if (error.status === 403) return 'Tài khoản này không thể đặt hàng.';
  }

  return 'Không thể đặt hàng lúc này. Vui lòng thử lại.';
}

// Tiêu đề mục trong form. Không đánh số: thanh bước phía trên đã đánh số 1–2 cho hai bước thật của trang.
function SectionHeading({ children }: Readonly<{ children: React.ReactNode }>) {
  return <h2 className='text-h4 font-semibold text-primary-deep'>{children}</h2>;
}

const STEPS = ['Địa chỉ giao hàng', 'Phương thức thanh toán'];

// Thanh hai bước phía trên form: bước đang làm tô đậm, bước đã qua có dấu tick.
function CheckoutSteps({ step }: Readonly<{ step: number }>) {
  return (
    <ol aria-label='Các bước đặt hàng' className='flex items-center gap-3 text-body-sm'>
      {STEPS.map((label, index) => {
        const number = index + 1;
        const isDone = number < step;
        const isCurrent = number === step;
        return (
          <li key={label} aria-current={isCurrent ? 'step' : undefined} className='flex items-center gap-3'>
            {index > 0 && <span aria-hidden className={cn('h-0.5 w-6 rounded-full sm:w-12', isDone || isCurrent ? 'bg-primary' : 'bg-line')} />}
            <span className='flex items-center gap-2'>
              <span
                aria-hidden
                className={cn(
                  'grid size-7 place-items-center rounded-full text-caption font-semibold',
                  isCurrent ? 'bg-primary text-on-primary' : isDone ? 'bg-secondary text-on-secondary' : 'bg-card text-ink-muted ring-1 ring-line',
                )}
              >
                {isDone ? <Icon name='check' className='size-4' /> : number}
              </span>
              <span className={cn(isCurrent ? 'font-semibold text-ink' : 'text-ink-muted')}>{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// Chỉ dựng khi giỏ có món được chọn (tức là đã ở trình duyệt), nên đọc localStorage lúc khởi tạo được.
// `items` là các món được tick trong giỏ; món không chọn vẫn nằm lại trong giỏ.
function CheckoutForm({
  items,
  subtotal,
}: Readonly<{
  items: CartItem[];
  subtotal: number;
}>) {
  const router = useRouter();
  const { account } = useAuth();
  const [address, setAddress] = useState<ShippingAddress>(() =>
    loadSavedAddress(''),
  );
  // Phiên đăng nhập có thể tải xong sau form: chưa nhập tên người nhận thì lấy tên tài khoản.
  const [isNameEdited, setIsNameEdited] = useState(false);
  const recipientName =
    isNameEdited || address.recipientName
      ? address.recipientName
      : (account?.displayName ?? '');
  const [wards, setWards] = useState<VnWard[] | null>(null);

  useEffect(() => {
    let isActive = true;
    void loadWards().then((list) => {
      if (isActive) setWards(list);
    });
    return () => {
      isActive = false;
    };
  }, []);

  const provinceCode = VN_PROVINCES.find(
    (province) => province.name === address.province,
  )?.code;
  const wardOptions =
    wards?.filter((ward) => ward.provinceCode === provinceCode) ?? [];
  // Phường đã lưu không thuộc tỉnh đang chọn thì coi như chưa chọn.
  const ward = wardOptions.some((option) => option.name === address.ward)
    ? address.ward
    : '';
  const values = { ...address, recipientName, ward };
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [step, setStep] = useState(1);
  const canOrder =
    !account || account.role === 'CUSTOMER' || account.role === 'BAKER';
  const currency = items[0]?.currency ?? 'VND';
  // Đặt định kỳ chỉ dành cho tài khoản Baker
  const canPreOrder = account?.role === 'BAKER';
  const [mode, setMode] = useState<OrderMode>('once');
  const isRecurring = canPreOrder && mode === 'recurring';
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('MONTHLY');
  const [durationMonths, setDurationMonths] = useState(3);
  const [startDate, setStartDate] = useState(() => vnDateInput(1));
  const cycleCount = countCycles(frequency, durationMonths);

  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<
    string | null
  >(null);
  const [selectedPaymentMethodType, setSelectedPaymentMethodType] =
    useState<PaymentMethodType>('CASH');

  const isAddressFilled = Boolean(
    values.province && values.ward && values.streetAddress.trim(),
  );
  const deliveryFee = isAddressFilled ? 30_000 : 0;
  const totalAmount = subtotal + deliveryFee;

  const [fxRate, setFxRate] = useState<FxRateResponse | null>(null);
  const isInternationalCardVnd =
    Boolean(selectedPaymentMethodId) &&
    selectedPaymentMethodType === 'INTERNATIONAL_CARD' &&
    currency.toUpperCase() === 'VND';

  useEffect(() => {
    if (!isInternationalCardVnd || fxRate) return;
    const controller = new AbortController();
    void getFxRate(controller.signal)
      .then((res) => setFxRate(res.data))
      .catch(() => {});
    return () => controller.abort('cleanup');
  }, [fxRate, isInternationalCardVnd]);

  const usdChargeCents =
    isInternationalCardVnd && fxRate
      ? Math.round((totalAmount / fxRate.vndPerUsd) * 100)
      : null;
  const usdChargeAmount =
    usdChargeCents !== null ? (usdChargeCents / 100).toFixed(2) : null;

  const isStep1Incomplete =
    !values.recipientName.trim() ||
    !values.phone.trim() ||
    !values.streetAddress.trim() ||
    !values.province ||
    !values.ward ||
    (isRecurring && !startDate);

  function setField(name: AddressField, value: string) {
    if (name === 'recipientName') setIsNameEdited(true);
    setAddress((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const fieldErrors = validate(values);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const shippingAddress: ShippingAddress = {
      recipientName: values.recipientName.trim(),
      phone: values.phone.trim(),
      streetAddress: values.streetAddress.trim(),
      ward: values.ward.trim(),
      province: values.province.trim(),
      ...(values.note?.trim() ? { note: values.note.trim() } : {}),
    };

    setIsSubmitting(true);
    setSubmitError(null);

    const orderItems = items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      ...(item.note?.trim() ? { note: item.note.trim() } : {}),
    }));

    const paymentPayload = {
      paymentMethod: selectedPaymentMethodType,
      ...(selectedPaymentMethodId
        ? { paymentMethodId: selectedPaymentMethodId }
        : {}),
    };

    try {
      let target: string;
      let paymentUrl: string | undefined;

      if (isRecurring) {
        // Mỗi kỳ hệ thống tự trừ tiền, nên chỉ nhận thẻ đã lưu (không tiền mặt, không VNPAY một lần)
        if (!selectedPaymentMethodId) {
          setSubmitError('Đặt định kỳ cần một thẻ đã lưu để trừ tiền mỗi kỳ. Hãy chọn hoặc thêm thẻ quốc tế.');
          setIsSubmitting(false);
          return;
        }
        const res = await createPreOrder({
          shippingAddress,
          items: orderItems,
          frequency,
          durationMonths,
          startDate,
          defaultPaymentMethod: selectedPaymentMethodId,
        });
        target = `/pre-orders/${res.data.id}?placed=1`;
      } else {
        const res = await placeOrder({
          shippingAddress,
          items: orderItems,
          ...paymentPayload,
        });
        paymentUrl = res.data.paymentUrl;
        target = `/orders/${res.data.id}?placed=1`;
      }

      try {
        // Ghi chú chỉ dành cho đơn này, không lưu để điền sẵn.
        window.localStorage.setItem(
          ADDRESS_STORAGE_KEY,
          JSON.stringify({ ...shippingAddress, note: undefined }),
        );
      } catch {
        // Không lưu được thì lần sau nhập lại, không ảnh hưởng đơn vừa đặt.
      }

      if (paymentUrl) {
        removeFromCart(items.map((item) => item.productId));
        window.location.href = paymentUrl;
        return;
      }

      // Chuyển trang trước rồi mới bỏ các món đã đặt khỏi giỏ, để không loé lên trạng thái "giỏ trống".
      await router.replace(target);
      removeFromCart(items.map((item) => item.productId));
    } catch (error) {
      setSubmitError(getOrderErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  function renderTextField(field: (typeof TEXT_FIELDS)[number]) {
    return (
      <Field
        key={field.name}
        label={field.label}
        htmlFor={`checkout-${field.name}`}
        required
        size='sm'
        error={errors[field.name]}
        className={field.name === 'streetAddress' ? 'sm:col-span-2' : undefined}
      >
        <Input
          id={`checkout-${field.name}`}
          value={values[field.name]}
          placeholder={field.placeholder}
          maxLength={
            field.name === 'phone'
              ? 15
              : field.name === 'streetAddress'
                ? 500
                : 255
          }
          inputMode={field.name === 'phone' ? 'tel' : undefined}
          autoComplete={
            field.name === 'recipientName'
              ? 'name'
              : field.name === 'phone'
                ? 'tel'
                : undefined
          }
          aria-invalid={Boolean(errors[field.name])}
          onChange={(event) => setField(field.name, event.target.value)}
        />
      </Field>
    );
  }

  if (!canOrder) {
    return (
      <Alert tone='info' className='mt-8'>
        Tài khoản cửa hàng và quản trị viên không đặt hàng được. Hãy dùng tài
        khoản khách hàng.
      </Alert>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className='mt-6 grid items-start gap-6 lg:grid-cols-3 lg:gap-8'
    >
      <div className='flex flex-col gap-6 lg:col-span-2'>
        <CheckoutSteps step={step} />
        {step === 1 && (
          <>
            {account?.role === 'CUSTOMER' && (
              <p className='rounded-card bg-highlight-soft px-5 py-3 text-body-sm text-ink'>
                Muốn đặt hàng giao định kỳ mỗi tháng?{' '}
                <Link
                  href='/baker-registration'
                  className='font-semibold text-primary-deep underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'
                >
                  Trở thành Baker
                </Link>
              </p>
            )}
            {canPreOrder && (
              <fieldset className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8'>
                <legend className='sr-only'>Cách đặt</legend>
                <SectionHeading>Cách đặt</SectionHeading>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {(
                    [
                      {
                        value: 'once',
                        icon: 'cart',
                        title: 'Mua một lần',
                        hint: 'Đặt một đơn như bình thường.',
                      },
                      {
                        value: 'recurring',
                        icon: 'repeat',
                        title: 'Đặt định kỳ',
                        hint: 'Các tiệm duyệt một lần, mỗi kỳ hệ thống tự tạo đơn.',
                      },
                    ] as const
                  ).map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer gap-3 rounded-box border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent',
                        mode === option.value
                          ? 'border-primary bg-primary-tint shadow-rest'
                          : 'border-line bg-card hover:border-accent',
                      )}
                    >
                      <input
                        type='radio'
                        name='order-mode'
                        value={option.value}
                        checked={mode === option.value}
                        onChange={() => setMode(option.value)}
                        className='sr-only'
                      />
                      <Icon
                        name={option.icon}
                        className='mt-0.5 size-5 shrink-0 text-ink'
                      />
                      <span className='flex flex-col gap-0.5'>
                        <span className='font-medium text-ink'>
                          {option.title}
                        </span>
                        <span className='text-body-sm font-light text-ink-muted'>
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {isRecurring && (
                  <div className='grid gap-5 sm:grid-cols-3'>
                    <Field
                      label='Tần suất'
                      htmlFor='preorder-frequency'
                      size='sm'
                    >
                      <Select
                        id='preorder-frequency'
                        tone='field'
                        wrapperClassName='w-full'
                        value={frequency}
                        onChange={(event) =>
                          setFrequency(
                            event.target.value as RecurrenceFrequency,
                          )
                        }
                      >
                        {(
                          Object.keys(FREQUENCY_LABELS) as RecurrenceFrequency[]
                        ).map((value) => (
                          <option key={value} value={value}>
                            {FREQUENCY_LABELS[value]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label='Trong' htmlFor='preorder-duration' size='sm'>
                      <Select
                        id='preorder-duration'
                        tone='field'
                        wrapperClassName='w-full'
                        value={durationMonths}
                        onChange={(event) =>
                          setDurationMonths(Number(event.target.value))
                        }
                      >
                        {DURATION_OPTIONS.map((months) => (
                          <option key={months} value={months}>
                            {months} tháng
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field
                      label='Ngày giao kỳ đầu'
                      htmlFor='preorder-start'
                      size='sm'
                    >
                      <Input
                        id='preorder-start'
                        type='date'
                        required
                        value={startDate}
                        min={vnDateInput()}
                        max={vnDateInput(PRE_ORDER_MAX_START_DAYS)}
                        onChange={(event) => setStartDate(event.target.value)}
                      />
                    </Field>
                    <p className='text-body-sm font-light text-ink-muted sm:col-span-3'>
                      {cycleCount} kỳ, giá giữ như hôm nay. Mỗi kỳ đơn được tạo
                      lúc 00:00 ngày giao; bạn có thể{' '}
                      <strong className='font-semibold text-danger'>
                        bỏ qua tối đa {maxSkippedCycles(cycleCount)} kỳ
                      </strong>{' '}
                      (trước ngày giao của kỳ đó) hoặc huỷ cả đặt định kỳ.
                    </p>
                  </div>
                )}
              </fieldset>
            )}
            <div className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8'>
              <SectionHeading>
                Địa chỉ giao hàng
              </SectionHeading>
              <div className='grid gap-5 sm:grid-cols-2'>
                {TEXT_FIELDS.slice(0, 2).map(renderTextField)}
                <Field
                  label='Tỉnh / thành phố'
                  htmlFor='checkout-province'
                  required
                  size='sm'
                  error={errors.province}
                >
                  <Select
                    id='checkout-province'
                    tone='field'
                    wrapperClassName='w-full'
                    value={values.province}
                    aria-invalid={Boolean(errors.province)}
                    onChange={(event) => {
                      // Đổi tỉnh thì chọn lại phường
                      setField('province', event.target.value);
                      setField('ward', '');
                    }}
                  >
                    <option value=''>Chọn tỉnh / thành phố</option>
                    {VN_PROVINCES.map((province) => (
                      <option key={province.code} value={province.name}>
                        {province.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label='Phường / xã'
                  htmlFor='checkout-ward'
                  required
                  size='sm'
                  error={errors.ward}
                >
                  <Select
                    id='checkout-ward'
                    tone='field'
                    wrapperClassName='w-full'
                    value={values.ward}
                    disabled={!provinceCode || !wards}
                    aria-invalid={Boolean(errors.ward)}
                    onChange={(event) => setField('ward', event.target.value)}
                  >
                    <option value=''>
                      {!provinceCode
                        ? 'Chọn tỉnh / thành phố trước'
                        : !wards
                          ? 'Đang tải danh sách...'
                          : 'Chọn phường / xã'}
                    </option>
                    {wardOptions.map((option) => (
                      <option key={option.code} value={option.name}>
                        {option.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                {renderTextField(TEXT_FIELDS[2])}
                <Field
                  label='Ghi chú giao hàng'
                  htmlFor='checkout-note'
                  size='sm'
                  className='sm:col-span-2'
                >
                  <Textarea
                    id='checkout-note'
                    rows={3}
                    maxLength={500}
                    placeholder='Ví dụ: giao giờ hành chính, gọi trước khi đến'
                    value={address.note ?? ''}
                    onChange={(event) => setField('note', event.target.value)}
                  />
                </Field>
              </div>
            </div>
          </>
        )}

        {step === 2 && isRecurring && (
          <Alert tone='info'>
            Đặt định kỳ trừ tiền tự động mỗi kỳ, nên cần chọn một <strong>thẻ quốc tế đã lưu</strong>. Không dùng được
            tiền mặt hay VNPAY một lần.
          </Alert>
        )}
        {step === 2 && (
          <CardsDisplay
            selectedId={selectedPaymentMethodId}
            selectedMethodType={selectedPaymentMethodType}
            onSelect={(id, methodType) => {
              setSelectedPaymentMethodId(id);
              setSelectedPaymentMethodType(methodType ?? 'CASH');
            }}
          />
        )}
      </div>

      <aside className='flex flex-col gap-4 rounded-card bg-card px-5 py-6 shadow-rest sm:px-6 lg:sticky lg:top-28'>
        <h2 className='font-heading text-h4 font-semibold text-primary-deep'>
          {isRecurring ? 'Mỗi kỳ' : 'Đơn hàng'} ({items.length} món)
        </h2>
        {groupByBrand(items).map((group) => (
          <div
            key={group.brandId ?? 'unknown'}
            className='flex flex-col gap-2 border-b border-line pb-4 text-body-sm'
          >
            <h3 className='flex items-center gap-2 text-caption font-semibold text-ink-muted'>
              <Icon name='store' className='size-4' />
              {group.brandName ?? 'Tiệm khác'}
            </h3>
            <ul className='flex flex-col gap-2'>
              {group.items.map((item) => (
                <li key={item.productId} className='flex justify-between gap-3'>
                  <span className='min-w-0 text-ink'>
                    {item.title}{' '}
                    <span className='text-ink-muted'>× {item.quantity}</span>
                  </span>
                  <span className='shrink-0 text-ink tabular-nums'>
                    {formatMoney(item.unitPrice * item.quantity, item.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <OrderTotals
          subtotal={subtotal}
          deliveryFee={deliveryFee}
          totalAmount={totalAmount}
          currency={currency}
          surface='plain'
        />
        {isInternationalCardVnd && usdChargeAmount && (
          <div className='flex flex-col gap-1.5 rounded-box border border-line bg-page px-4 py-3 text-body-sm'>
            <div className='flex justify-between gap-3'>
              <span className='text-ink-muted'>Số tiền thanh toán (USD)</span>
              <span className='font-semibold text-ink'>
                ${usdChargeAmount} USD
              </span>
            </div>
            <div className='flex justify-between gap-3 text-caption text-ink-muted'>
              <span>Ước tính theo VND</span>
              <span>≈ {formatMoney(totalAmount, 'VND')}</span>
            </div>
            <p className='mt-1 text-caption font-light text-ink-muted'>
              Bạn sẽ được thanh toán bằng ${usdChargeAmount} USD. Số tiền VND
              thực tế phụ thuộc vào tỷ giá và phí giao dịch ngoại tệ của ngân
              hàng phát hành thẻ.
            </p>
          </div>
        )}
        {isRecurring && (
          <dl className='flex flex-col gap-2 rounded-box bg-highlight-soft px-5 py-4 text-body-sm'>
            <div className='flex justify-between gap-3'>
              <dt className='text-ink-muted'>Số kỳ</dt>
              <dd className='font-medium text-ink'>{cycleCount} kỳ</dd>
            </div>
            <div className='flex justify-between gap-3'>
              <dt className='text-ink-muted'>Dự kiến cả đợt</dt>
              <dd className='font-semibold text-ink'>
                {formatMoney(totalAmount * cycleCount, currency)}
              </dd>
            </div>
          </dl>
        )}
        <p className='text-caption font-light text-ink-muted'>
          {isRecurring
            ? 'Chưa trừ tiền lúc này. Yêu cầu được gửi tới các tiệm để duyệt một lần; mỗi kỳ khi đơn được tạo, hệ thống trừ tiền vào thẻ đã chọn.'
            : 'Chưa cần thanh toán lúc này. Đơn được gửi tới các tiệm để xác nhận.'}
        </p>
        {submitError && (
          <Alert
            tone='danger'
            action={
              <ButtonLink href='/cart' variant='outline' size='sm'>
                Về giỏ hàng
              </ButtonLink>
            }
          >
            {submitError}
          </Alert>
        )}
        {step === 1 && (
          <Button
            type='button'
            size='lg'
            block
            disabled={isSubmitting || isStep1Incomplete}
            onClick={() => setStep((prev) => prev + 1)}
            className='text-wrap'
          >
            <span>
              Chọn phương thức <br />
              thanh toán
            </span>
          </Button>
        )}
        {step === 2 && (
          <>
            <Button
              type='submit'
              size='lg'
              block
              disabled={isSubmitting}
            >
              <span>
                {isSubmitting
                  ? 'Đang gửi...'
                  : isRecurring
                    ? 'Gửi đặt định kỳ'
                    : 'Đặt hàng'}
              </span>
            </Button>
            <Button
              type='button'
              variant='outline'
              size='lg'
              block
              disabled={isSubmitting}
              onClick={() => setStep(1)}
            >
              Quay lại
            </Button>
          </>
        )}
        <Link
          href='/cart'
          className='rounded-full text-center text-body-sm text-ink-muted hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'
        >
          Sửa giỏ hàng
        </Link>
      </aside>
    </form>
  );
}

export default function CheckoutPage() {
  const { selectedItems, selectedSubtotal } = useCart();

  return (
    <>
      <PageTitle title='Đặt hàng' />

      <Container size='content' className='pt-10 pb-20 sm:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>
          Đặt hàng
        </h1>

        {selectedItems.length === 0 ? (
          // Trang thanh toán là "đường im lặng": không có Kiến, chỉ icon.
          <section className='mt-8 flex flex-col items-center gap-3 rounded-card bg-card px-6 py-12 text-center shadow-rest'>
            <span className='grid size-16 place-items-center rounded-full bg-highlight-soft text-primary-deep'>
              <Icon name='cart' className='size-8' />
            </span>
            <h2 className='font-heading text-h4 font-semibold text-primary-deep'>Chưa chọn món nào để đặt</h2>
            <p className='max-w-md text-body-sm text-ink-muted'>
              Vào giỏ hàng, tick các món muốn đặt rồi quay lại nhé.
            </p>
            <div className='mt-2'>
              <ButtonLink href='/cart'>Về giỏ hàng</ButtonLink>
            </div>
          </section>
        ) : (
          <CheckoutForm items={selectedItems} subtotal={selectedSubtotal} />
        )}
      </Container>
    </>
  );
}

CheckoutPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
