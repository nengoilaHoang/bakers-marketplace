import { useState, type FormEvent } from 'react';

import GoogleOAuthButton from '@/components/authen/GoogleOAuthButton';
import FileSelect from '@/components/recipe/form/FileSelect';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Icon, { type IconName } from '@/components/ui/Icon';
import Input, { PasswordInput, Textarea } from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { ApiError } from '@/lib/api';
import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/cn';
import {
  submitVendorSignup,
  type ApplicationContactInfo,
  type VendorApplicationInput,
  type VendorGoogleSignup,
  type VendorSignupResult,
} from '@/services/vendorApplications';
import type { CompanyEntityType, VendorBusinessType } from '@/types/user';

import { BUSINESS_TYPE_LABELS, ENTITY_TYPE_LABELS } from './ApplicationStatus';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
const PDF_ACCEPT = 'application/pdf';
const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CURRENT_YEAR = new Date().getFullYear();

const BUSINESS_TYPES: {
  value: VendorBusinessType;
  icon: IconName;
  hint: string;
}[] = [
  {
    value: 'INDIVIDUAL',
    icon: 'user',
    hint: 'Bán hàng bằng tên cá nhân, cần ảnh CCCD 2 mặt.',
  },
  {
    value: 'HOUSEHOLD',
    icon: 'store',
    hint: 'Hộ kinh doanh có giấy đăng ký, cần bản PDF.',
  },
  {
    value: 'COMPANY',
    icon: 'clipboard',
    hint: 'Công ty có giấy phép kinh doanh, cần bản PDF.',
  },
];

type Values = {
  businessType: VendorBusinessType;
  brandName: string;
  taxCode: string;
  citizenId: string;
  legalBusinessName: string;
  entityType: CompanyEntityType;
  yearOfEstablishment: string;
  businessDescription: string;
  businessWebsiteUrl: string;
} & ApplicationContactInfo;

// Tài khoản đăng nhập sẽ được tạo khi duyệt (khi không dùng Google)
type AccountValues = {
  email: string;
  password: string;
  confirmPassword: string;
};

type FileValues = {
  identityCardFrontDoc: File | null;
  identityCardBackDoc: File | null;
  businessLicenseDoc: File | null;
};

type Errors = Partial<
  Record<keyof Values | keyof FileValues | keyof AccountValues, string>
>;

/** Phần chữ của form, lưu tạm khi rời trang sang Google (tệp thì phải chọn lại). */
export type ApplicationDraft = Partial<Values>;

const DRAFT_KEY = 'vendor-signup-draft';

/** Đọc rồi xoá nháp form đã lưu trước khi sang Google. Chỉ gọi phía trình duyệt. */
export function takeApplicationDraft(): ApplicationDraft | null {
  const raw = sessionStorage.getItem(DRAFT_KEY);
  sessionStorage.removeItem(DRAFT_KEY);
  try {
    return raw ? (JSON.parse(raw) as ApplicationDraft) : null;
  } catch {
    return null;
  }
}

const EMPTY_VALUES: Values = {
  businessType: 'INDIVIDUAL',
  brandName: '',
  taxCode: '',
  citizenId: '',
  legalBusinessName: '',
  entityType: 'LIMITED_LIABILITY_COMPANY',
  yearOfEstablishment: '',
  businessDescription: '',
  businessWebsiteUrl: '',
  representativeName: '',
  representativeRole: '',
  businessEmail: '',
  businessPhone: '',
  businessAddress: '',
};

function validateAccount(
  account: AccountValues,
  google: VendorGoogleSignup | null,
): Errors {
  if (google) return {};

  const errors: Errors = {};
  if (!EMAIL_PATTERN.test(account.email.trim()))
    errors.email = 'Email chưa đúng định dạng.';
  if (account.password.length < 8 || account.password.length > 72)
    errors.password = 'Mật khẩu từ 8 đến 72 ký tự.';
  if (account.confirmPassword !== account.password)
    errors.confirmPassword = 'Mật khẩu nhập lại không khớp.';
  return errors;
}

function validate(values: Values, files: FileValues): Errors {
  const errors: Errors = {};
  const required = (field: keyof Values, label: string) => {
    if (!values[field].trim()) errors[field] = `Vui lòng nhập ${label}.`;
  };
  const isIndividual = values.businessType === 'INDIVIDUAL';

  required('brandName', 'tên thương hiệu');
  if (!/^\d{10}(\d{3})?$/.test(values.taxCode.trim()))
    errors.taxCode = 'Mã số thuế gồm 10 hoặc 13 chữ số.';
  required('representativeName', 'người đại diện');
  required('representativeRole', 'chức vụ');
  required('businessAddress', 'địa chỉ kinh doanh');
  if (!EMAIL_PATTERN.test(values.businessEmail.trim()))
    errors.businessEmail = 'Email chưa đúng định dạng.';
  if (!PHONE_PATTERN.test(values.businessPhone.trim())) {
    errors.businessPhone =
      'Số điện thoại gồm 10–11 chữ số, bắt đầu bằng 0 hoặc +84.';
  }

  if (isIndividual) {
    if (!/^\d{12}$/.test(values.citizenId.trim()))
      errors.citizenId = 'Số CCCD gồm 12 chữ số.';
    if (!files.identityCardFrontDoc) {
      errors.identityCardFrontDoc = 'Vui lòng chọn ảnh mặt trước.';
    }
    if (!files.identityCardBackDoc) {
      errors.identityCardBackDoc = 'Vui lòng chọn ảnh mặt sau.';
    }
  } else {
    required('legalBusinessName', 'tên pháp lý');
    required('businessDescription', 'mô tả kinh doanh');
    const year = Number(values.yearOfEstablishment);
    if (!Number.isInteger(year) || year < 1900 || year > CURRENT_YEAR) {
      errors.yearOfEstablishment = `Năm thành lập từ 1900 tới ${CURRENT_YEAR}.`;
    }
    if (
      values.businessWebsiteUrl.trim() &&
      !/^https?:\/\/\S+$/.test(values.businessWebsiteUrl.trim())
    ) {
      errors.businessWebsiteUrl = 'Website bắt đầu bằng http:// hoặc https://';
    }
    if (!files.businessLicenseDoc) {
      errors.businessLicenseDoc = 'Vui lòng chọn bản PDF giấy phép.';
    }
  }

  for (const [field, file] of Object.entries(files) as [
    keyof FileValues,
    File | null,
  ][]) {
    if (file && file.size > MAX_FILE_BYTES) errors[field] = 'Tệp lớn hơn 10MB.';
  }

  return errors;
}

function toInput(values: Values, files: FileValues): VendorApplicationInput {
  const base = {
    brandName: values.brandName.trim(),
    taxCode: values.taxCode.trim(),
    contactInfo: {
      representativeName: values.representativeName.trim(),
      representativeRole: values.representativeRole.trim(),
      businessEmail: values.businessEmail.trim(),
      businessPhone: values.businessPhone.trim(),
      businessAddress: values.businessAddress.trim(),
    },
  };

  if (values.businessType === 'INDIVIDUAL') {
    const individualInput = {
      ...base,
      businessType: 'INDIVIDUAL' as const,
      citizenId: values.citizenId.trim(),
      identityCardFrontDoc: files.identityCardFrontDoc,
      identityCardBackDoc: files.identityCardBackDoc,
    };
    return individualInput;
  }

  const businessInput = {
    ...base,
    businessType: values.businessType,
    legalBusinessName: values.legalBusinessName.trim(),
    entityType: values.entityType,
    yearOfEstablishment: Number(values.yearOfEstablishment),
    businessDescription: values.businessDescription.trim(),
    businessLicenseDoc: files.businessLicenseDoc,
    ...(values.businessWebsiteUrl.trim()
      ? { businessWebsiteUrl: values.businessWebsiteUrl.trim() }
      : {}),
  };
  return businessInput;
}

// Mã lỗi BE → câu tiếng Việt, kèm ô cần sửa (nếu có).
function getSubmitError(error: unknown): {
  message: string;
  field?: keyof Errors;
  // Tài khoản Google đã chọn không dùng được nữa: bỏ chọn để chọn lại
  dropGoogle?: boolean;
} {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EMAIL_TAKEN':
        return {
          message:
            'Email này đã có tài khoản. Hãy dùng một email khác cho tài khoản cửa hàng.',
          field: 'email',
          dropGoogle: true,
        };
      case 'GOOGLE_ACCOUNT_TAKEN':
        return {
          message: 'Tài khoản Google này đã được dùng cho một tài khoản khác.',
          dropGoogle: true,
        };
      case 'GOOGLE_SIGNUP_EXPIRED':
        return {
          message:
            'Phiên chọn tài khoản Google đã hết hạn. Hãy chọn lại tài khoản Google.',
          dropGoogle: true,
        };
      case 'APPLICATION_PENDING':
        return {
          message:
            'Email này đang có một đơn đăng ký chờ duyệt. Bạn sẽ nhận email khi có kết quả.',
          field: 'email',
        };
      case 'TAX_CODE_TAKEN':
        return {
          message: 'Mã số thuế này đã thuộc về một cửa hàng khác.',
          field: 'taxCode',
        };
      case 'BRAND_NAME_TAKEN':
        return {
          message: 'Tên thương hiệu này đã có người dùng.',
          field: 'brandName',
        };
      case 'BUSINESS_EMAIL_TAKEN':
        return {
          message: 'Email kinh doanh này đã thuộc về một cửa hàng khác.',
          field: 'businessEmail',
        };
      case 'BUSINESS_PHONE_TAKEN':
        return {
          message:
            'Số điện thoại kinh doanh này đã thuộc về một cửa hàng khác.',
          field: 'businessPhone',
        };
      case 'CITIZEN_ID_TAKEN':
        return {
          message: 'Số CCCD này đã thuộc về một cửa hàng khác.',
          field: 'citizenId',
        };
      case 'INVALID_APPLICATION_FILE':
      case 'MISSING_APPLICATION_FILE':
        return {
          message:
            'Giấy tờ chưa đúng: CCCD là ảnh JPG/PNG/WEBP, giấy phép là PDF, mỗi tệp tối đa 10MB.',
        };
    }
    if (error.status === 400)
      return { message: 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại các ô.' };
  }

  return { message: 'Không gửi được đơn lúc này. Vui lòng thử lại.' };
}

type ApplicationFormProps = Readonly<{
  // Tài khoản Google đã chọn (thay cho email + mật khẩu)
  google: VendorGoogleSignup | null;
  onClearGoogle: () => void;
  // Nháp phần chữ khôi phục sau khi quay về từ Google
  draft?: ApplicationDraft | null;
  onSubmitted: (result: VendorSignupResult) => void;
}>;

// Một mục của form dài: số thứ tự + tiêu đề, các mục ngăn bằng đường kẻ mảnh.
function Section({
  step,
  title,
  children,
}: Readonly<{
  step: number;
  title: string;
  children: React.ReactNode;
}>) {
  return (
    <fieldset className='flex flex-col gap-5 border-t border-line pt-8 first:border-t-0 first:pt-0'>
      <legend className='sr-only'>{title}</legend>
      <div className='flex items-center gap-3'>
        <span
          aria-hidden
          className='grid size-8 shrink-0 place-items-center rounded-full bg-highlight-soft text-body-sm font-semibold text-primary-deep'
        >
          {step}
        </span>
        <h2 className='font-heading text-h4 font-semibold text-primary-deep'>{title}</h2>
      </div>
      {children}
    </fieldset>
  );
}

// Form đăng ký bán hàng (chưa có tài khoản): tài khoản → loại hình → thương hiệu → giấy tờ → liên hệ.
export default function ApplicationForm({
  google,
  onClearGoogle,
  draft = null,
  onSubmitted,
}: ApplicationFormProps) {
  const [values, setValues] = useState<Values>(() => ({
    ...EMPTY_VALUES,
    ...draft,
  }));
  const [account, setAccount] = useState<AccountValues>({
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [files, setFiles] = useState<FileValues>({
    identityCardFrontDoc: null,
    identityCardBackDoc: null,
    businessLicenseDoc: null,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isIndividual = values.businessType === 'INDIVIDUAL';

  function setField(field: keyof Values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(null);
  }

  function setAccountField(field: keyof AccountValues, value: string) {
    setAccount((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(null);
  }

  function setFile(field: keyof FileValues, file: File | null) {
    setFiles((current) => ({ ...current, [field]: file }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(null);
  }

  // Sang Google thì rời trang: giữ phần chữ đã nhập để điền lại khi quay về
  function saveDraft() {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = {
      ...validateAccount(account, google),
      ...validate(values, files),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSubmitError('Còn vài ô chưa đúng, xem các dòng báo đỏ phía trên.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const { data } = await submitVendorSignup(
        google
          ? { googleSignupToken: google.googleSignupToken }
          : { email: account.email.trim(), password: account.password },
        toInput(values, files),
      );
      onSubmitted(data);
    } catch (error) {
      const { message, field, dropGoogle } = getSubmitError(error);
      setSubmitError(message);
      if (dropGoogle && google) {
        onClearGoogle();
      } else if (field) {
        setErrors((current) => ({ ...current, [field]: message }));
      }
      setIsSubmitting(false);
    }
  }

  function textField(
    field: keyof Values,
    label: string,
    options: {
      placeholder?: string;
      maxLength?: number;
      inputMode?: 'numeric' | 'tel' | 'email' | 'url';
      full?: boolean;
      required?: boolean;
    } = {},
  ) {
    return (
      <Field
        label={label}
        htmlFor={`application-${field}`}
        required={options.required ?? true}
        size='sm'
        error={errors[field]}
        className={options.full ? 'sm:col-span-2' : undefined}
      >
        <Input
          id={`application-${field}`}
          value={values[field]}
          placeholder={options.placeholder}
          maxLength={options.maxLength ?? 255}
          inputMode={options.inputMode}
          aria-invalid={Boolean(errors[field])}
          onChange={(event) => setField(field, event.target.value)}
        />
      </Field>
    );
  }

  function fileField(
    field: keyof FileValues,
    label: string,
    pickLabel: string,
    accept: string,
    hint: string,
  ) {
    return (
      <div className='flex flex-col gap-2'>
        <p className='text-body-sm font-medium text-ink'>
          {label} <span className='text-danger'>*</span>
        </p>
        <FileSelect
          id={`application-${field}`}
          value={files[field]}
          accept={accept}
          label={pickLabel}
          hint={hint}
          onChange={(file) => setFile(field, file)}
        />
        {errors[field] && (
          <p className='text-caption text-danger'>{errors[field]}</p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className='flex flex-col gap-8'
    >
      <Section step={1} title='Tài khoản đăng nhập'>
        {google ? (
          <div className='flex flex-col gap-3 rounded-box border border-success-border bg-success-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex items-center gap-3'>
              <Icon name='circle-check' className='size-5 shrink-0 text-success' />
              <p className='text-body-sm text-ink'>
                Đăng nhập bằng Google:{' '}
                <span className='font-medium'>{google.email}</span>
              </p>
            </div>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              disabled={isSubmitting}
              onClick={onClearGoogle}
            >
              Dùng email và mật khẩu
            </Button>
          </div>
        ) : (
          <>
            <p className='text-body-sm font-light text-ink-muted'>
              Tài khoản cửa hàng chỉ được tạo khi đơn được duyệt. Dùng email
              chưa có tài khoản trên {BRAND.name}.
            </p>
            <div className='grid gap-5 sm:grid-cols-2'>
              <Field
                label='Email đăng nhập'
                htmlFor='application-email'
                required
                size='sm'
                error={errors.email}
                className='sm:col-span-2'
              >
                <Input
                  id='application-email'
                  type='email'
                  autoComplete='email'
                  maxLength={255}
                  value={account.email}
                  aria-invalid={Boolean(errors.email)}
                  onChange={(event) =>
                    setAccountField('email', event.target.value)
                  }
                />
              </Field>
              <Field
                label='Mật khẩu'
                htmlFor='application-password'
                required
                size='sm'
                error={errors.password}
              >
                <PasswordInput
                  id='application-password'
                  autoComplete='new-password'
                  placeholder='Từ 8 đến 72 ký tự'
                  maxLength={72}
                  value={account.password}
                  aria-invalid={Boolean(errors.password)}
                  onChange={(event) =>
                    setAccountField('password', event.target.value)
                  }
                />
              </Field>
              <Field
                label='Nhập lại mật khẩu'
                htmlFor='application-confirm-password'
                required
                size='sm'
                error={errors.confirmPassword}
              >
                <PasswordInput
                  id='application-confirm-password'
                  autoComplete='new-password'
                  maxLength={72}
                  value={account.confirmPassword}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  onChange={(event) =>
                    setAccountField('confirmPassword', event.target.value)
                  }
                />
              </Field>
            </div>
            <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
              <span className='text-body-sm text-ink-subtle'>
                Hoặc
              </span>
              <GoogleOAuthButton
                flow='register'
                purpose='vendor'
                action='Đăng ký'
                onBeforeRedirect={saveDraft}
                onError={setSubmitError}
              />
            </div>
          </>
        )}
      </Section>

      <Section step={2} title='Loại hình kinh doanh'>
        <div className='grid gap-3 md:grid-cols-3'>
          {BUSINESS_TYPES.map((option) => (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer gap-3 rounded-box border px-4 py-4 transition-colors focus-within:ring-2 focus-within:ring-accent md:flex-col md:gap-2',
                values.businessType === option.value
                  ? 'border-primary bg-primary-tint'
                  : 'border-line bg-card hover:border-primary-soft',
              )}
            >
              <input
                type='radio'
                name='business-type'
                value={option.value}
                checked={values.businessType === option.value}
                onChange={() => setField('businessType', option.value)}
                className='sr-only'
              />
              <Icon
                name={option.icon}
                className='mt-0.5 size-5 shrink-0 text-primary-strong'
              />
              {/* Chấm chọn (trang trí; trạng thái thật nằm ở ô radio ẩn) */}
              <span
                aria-hidden
                className={cn(
                  'absolute top-4 right-4 grid size-4.5 place-items-center rounded-full border-2',
                  values.businessType === option.value ? 'border-primary' : 'border-border-soft',
                )}
              >
                {values.businessType === option.value && (
                  <span className='size-2 rounded-full bg-primary' />
                )}
              </span>
              <span className='flex flex-col gap-0.5 pr-6 md:pr-0'>
                <span className='font-medium text-ink'>
                  {BUSINESS_TYPE_LABELS[option.value]}
                </span>
                <span className='text-body-sm font-light text-ink-muted'>
                  {option.hint}
                </span>
              </span>
            </label>
          ))}
        </div>
      </Section>

      <Section step={3} title='Thương hiệu'>
        <div className='grid gap-5 sm:grid-cols-2'>
          {textField('brandName', 'Tên thương hiệu', {
            placeholder: 'Tên tiệm hiển thị cho khách',
            maxLength: 100,
          })}
          {textField('taxCode', 'Mã số thuế', {
            placeholder: '10 hoặc 13 chữ số',
            maxLength: 13,
            inputMode: 'numeric',
          })}
        </div>
      </Section>

      {isIndividual ? (
        <Section step={4} title='Giấy tờ cá nhân'>
          <div className='grid gap-5 sm:grid-cols-2'>
            {textField('citizenId', 'Số CCCD', {
              placeholder: '12 chữ số',
              maxLength: 12,
              inputMode: 'numeric',
              full: true,
            })}
            {fileField(
              'identityCardFrontDoc',
              'Ảnh CCCD mặt trước',
              'Chọn ảnh mặt trước',
              IMAGE_ACCEPT,
              'JPG, PNG, WEBP, tối đa 10MB',
            )}
            {fileField(
              'identityCardBackDoc',
              'Ảnh CCCD mặt sau',
              'Chọn ảnh mặt sau',
              IMAGE_ACCEPT,
              'JPG, PNG, WEBP, tối đa 10MB',
            )}
          </div>
        </Section>
      ) : (
        <Section
          step={4}
          title={
            values.businessType === 'HOUSEHOLD'
              ? 'Thông tin hộ kinh doanh'
              : 'Thông tin doanh nghiệp'
          }
        >
          <div className='grid gap-5 sm:grid-cols-2'>
            {textField('legalBusinessName', 'Tên pháp lý', {
              placeholder: 'Đúng như trên giấy phép',
              full: true,
            })}
            <Field
              label='Loại hình doanh nghiệp'
              htmlFor='application-entityType'
              required
              size='sm'
            >
              <Select
                id='application-entityType'
                tone='field'
                wrapperClassName='w-full'
                value={values.entityType}
                onChange={(event) => setField('entityType', event.target.value)}
              >
                {(Object.keys(ENTITY_TYPE_LABELS) as CompanyEntityType[]).map(
                  (type) => (
                    <option key={type} value={type}>
                      {ENTITY_TYPE_LABELS[type]}
                    </option>
                  ),
                )}
              </Select>
            </Field>
            {textField('yearOfEstablishment', 'Năm thành lập', {
              placeholder: `Ví dụ: ${CURRENT_YEAR - 3}`,
              maxLength: 4,
              inputMode: 'numeric',
            })}
            {textField('businessWebsiteUrl', 'Website', {
              placeholder: 'https://...',
              maxLength: 2048,
              inputMode: 'url',
              full: true,
              required: false,
            })}
            <Field
              label='Mô tả kinh doanh'
              htmlFor='application-businessDescription'
              required
              size='sm'
              error={errors.businessDescription}
              className='sm:col-span-2'
            >
              <Textarea
                id='application-businessDescription'
                rows={3}
                maxLength={1000}
                placeholder='Tiệm bán gì, phục vụ ai'
                value={values.businessDescription}
                aria-invalid={Boolean(errors.businessDescription)}
                onChange={(event) =>
                  setField('businessDescription', event.target.value)
                }
              />
            </Field>
            {/* Khung chọn tệp không cần to như ảnh: giữ bằng một cột */}
            {fileField(
              'businessLicenseDoc',
              'Giấy phép kinh doanh (PDF)',
              'Chọn tệp PDF',
              PDF_ACCEPT,
              'Bản PDF, tối đa 10MB',
            )}
          </div>
        </Section>
      )}

      <Section step={5} title='Liên hệ kinh doanh'>
        <div className='grid gap-5 sm:grid-cols-2'>
          {textField('representativeName', 'Người đại diện')}
          {textField('representativeRole', 'Chức vụ', {
            placeholder: 'Ví dụ: Chủ tiệm',
            maxLength: 100,
          })}
          {textField('businessEmail', 'Email kinh doanh', {
            inputMode: 'email',
          })}
          {textField('businessPhone', 'Số điện thoại kinh doanh', {
            placeholder: 'Ví dụ: 0901234567',
            maxLength: 15,
            inputMode: 'tel',
          })}
          {textField('businessAddress', 'Địa chỉ kinh doanh', {
            maxLength: 500,
            full: true,
          })}
        </div>
      </Section>

      {submitError && <Alert tone='danger'>{submitError}</Alert>}
      <div className='flex flex-col gap-4 rounded-box bg-highlight-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6'>
        <p className='text-caption text-ink-muted'>
          Quản trị viên xem đơn và giấy tờ rồi duyệt. Được duyệt thì tài khoản
          cửa hàng được tạo và bạn nhận email báo kết quả.
        </p>
        <div className='flex shrink-0 flex-wrap gap-3 sm:flex-nowrap'>
          <Button
            type='submit'
            size='lg'
            disabled={isSubmitting}
            className='w-full sm:w-auto'
          >
            {isSubmitting ? 'Đang gửi...' : 'Gửi đơn đăng ký'}
          </Button>
        </div>
      </div>
    </form>
  );
}
