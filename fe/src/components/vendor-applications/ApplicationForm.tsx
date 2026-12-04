import { useState, type FormEvent } from 'react';

import FileSelect from '@/components/recipe/form/FileSelect';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Icon, { type IconName } from '@/components/ui/Icon';
import Input, { Textarea } from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import {
  submitVendorApplication,
  updateVendorApplication,
  type ApplicationContactInfo,
  type ApplicationFile,
  type VendorApplicationDetail,
  type VendorApplicationInput,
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

type FileValues = {
  identityCardFrontDoc: File | null;
  identityCardBackDoc: File | null;
  businessLicenseDoc: File | null;
};

type Errors = Partial<Record<keyof Values | keyof FileValues, string>>;

// Lần gửi lại sau khi bị từ chối: điền sẵn phần chữ của đơn trước, tệp phải chọn lại.
function initialValues(previous: VendorApplicationDetail | null): Values {
  return {
    businessType: previous?.businessType ?? 'INDIVIDUAL',
    brandName: previous?.brandName ?? '',
    taxCode: previous?.taxCode ?? '',
    citizenId: previous?.individual?.citizenId ?? '',
    legalBusinessName: previous?.company?.legalBusinessName ?? '',
    entityType: previous?.company?.entityType ?? 'LIMITED_LIABILITY_COMPANY',
    yearOfEstablishment: previous?.company
      ? String(previous.company.yearOfEstablishment)
      : '',
    businessDescription: previous?.company?.businessDescription ?? '',
    businessWebsiteUrl: previous?.company?.businessWebsiteUrl ?? '',
    representativeName: previous?.contactInfo.representativeName ?? '',
    representativeRole: previous?.contactInfo.representativeRole ?? '',
    businessEmail: previous?.contactInfo.businessEmail ?? '',
    businessPhone: previous?.contactInfo.businessPhone ?? '',
    businessAddress: previous?.contactInfo.businessAddress ?? '',
  };
}

// Tệp đang có của đơn đang sửa; chỉ dùng được khi loại giấy tờ không đổi (cá nhân / công ty).
type ExistingFiles = Partial<Record<keyof FileValues, ApplicationFile>>;

function existingFilesOf(
  editing: VendorApplicationDetail | null,
): ExistingFiles {
  if (editing?.individual) {
    return {
      identityCardFrontDoc: editing.individual.identityCardFrontDoc,
      identityCardBackDoc: editing.individual.identityCardBackDoc,
    };
  }
  if (editing?.company)
    return { businessLicenseDoc: editing.company.businessLicenseDoc };
  return {};
}

function validate(
  values: Values,
  files: FileValues,
  existing: ExistingFiles,
): Errors {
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
    if (!files.identityCardFrontDoc && !existing.identityCardFrontDoc) {
      errors.identityCardFrontDoc = 'Vui lòng chọn ảnh mặt trước.';
    }
    if (!files.identityCardBackDoc && !existing.identityCardBackDoc) {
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
    if (!files.businessLicenseDoc && !existing.businessLicenseDoc) {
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
} {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'APPLICATION_PENDING':
        return {
          message: 'Bạn đang có một đơn chờ duyệt, không gửi thêm được.',
        };
      case 'APPLICATION_NOT_PENDING':
        return {
          message:
            'Đơn đã được quản trị viên xử lý nên không sửa được nữa. Hãy tải lại trang.',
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
      case 'INVALID_APPLICATION_FILE':
      case 'MISSING_APPLICATION_FILE':
        return {
          message:
            'Giấy tờ chưa đúng: CCCD là ảnh JPG/PNG/WEBP, giấy phép là PDF, mỗi tệp tối đa 10MB.',
        };
    }
    if (error.status === 403)
      return { message: 'Chỉ tài khoản khách hàng mới đăng ký bán hàng được.' };
    if (error.status === 400)
      return { message: 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại các ô.' };
  }

  return { message: 'Không gửi được đơn lúc này. Vui lòng thử lại.' };
}

type ApplicationFormProps = Readonly<{
  // Đơn bị từ chối / đã huỷ gần nhất: điền sẵn phần chữ để gửi đơn mới
  previous: VendorApplicationDetail | null;
  // Có thì form sửa chính đơn này (còn chờ duyệt): tệp không chọn lại thì giữ tệp cũ
  editing?: VendorApplicationDetail | null;
  onSubmitted: (application: VendorApplicationDetail) => void;
  onCancelEdit?: () => void;
}>;

function Section({
  title,
  children,
}: Readonly<{
  title: string;
  children: React.ReactNode;
}>) {
  return (
    <fieldset className='flex flex-col gap-5 rounded-panel bg-surface px-5 py-6 sm:px-8'>
      <legend className='sr-only'>{title}</legend>
      <h2 className='text-h4 font-semibold text-ink'>{title}</h2>
      {children}
    </fieldset>
  );
}

// Form đăng ký bán hàng: loại hình → thương hiệu → giấy tờ theo loại hình → liên hệ.
export default function ApplicationForm({
  previous,
  editing = null,
  onSubmitted,
  onCancelEdit,
}: ApplicationFormProps) {
  const [values, setValues] = useState<Values>(() =>
    initialValues(editing ?? previous),
  );
  const [files, setFiles] = useState<FileValues>({
    identityCardFrontDoc: null,
    identityCardBackDoc: null,
    businessLicenseDoc: null,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isIndividual = values.businessType === 'INDIVIDUAL';
  // Đổi giữa cá nhân và công ty thì giấy tờ cũ không dùng được nữa
  const existing: ExistingFiles =
    editing && (editing.businessType === 'INDIVIDUAL') === isIndividual
      ? existingFilesOf(editing)
      : {};

  function setField(field: keyof Values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(null);
  }

  function setFile(field: keyof FileValues, file: File | null) {
    setFiles((current) => ({ ...current, [field]: file }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = validate(values, files, existing);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSubmitError('Còn vài ô chưa đúng, xem các dòng báo đỏ phía trên.');
      return;
    }

    // Chỉ gửi tệp đã chọn của đúng loại giấy tờ; khi sửa, tệp không chọn lại thì BE giữ tệp cũ

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const { data } = editing
        ? await updateVendorApplication(editing.id, toInput(values, files))
        : await submitVendorApplication(toInput(values, files));
      onSubmitted(data);
    } catch (error) {
      const { message, field } = getSubmitError(error);
      setSubmitError(message);
      if (field) setErrors((current) => ({ ...current, [field]: message }));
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
        {existing[field] && !files[field] && (
          <p className='text-body-sm text-ink-muted'>
            Đang dùng:{' '}
            <a
              href={existing[field].url}
              target='_blank'
              rel='noreferrer'
              className='text-ink underline'
            >
              {existing[field].originalName ?? 'tệp đã gửi'}
            </a>
            . Chọn tệp mới bên dưới nếu muốn thay.
          </p>
        )}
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
      <Section title='Loại hình kinh doanh'>
        <div className='grid gap-3 sm:grid-cols-3'>
          {BUSINESS_TYPES.map((option) => (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer gap-3 rounded-box border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent',
                values.businessType === option.value
                  ? 'border-primary bg-primary-soft'
                  : 'border-line bg-page hover:border-accent',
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
                className='mt-0.5 size-5 shrink-0 text-ink'
              />
              <span className='flex flex-col gap-0.5'>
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

      <Section title='Thương hiệu'>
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
        <Section title='Giấy tờ cá nhân'>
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

      <Section title='Liên hệ kinh doanh'>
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
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-caption font-light text-ink-muted'>
          Quản trị viên xem đơn và giấy tờ rồi duyệt. Được duyệt thì tài khoản
          chuyển thành tài khoản cửa hàng.
        </p>
        <div className='flex shrink-0 flex-wrap gap-3'>
          {editing && onCancelEdit && (
            <Button
              type='button'
              variant='ghost'
              size='lg'
              disabled={isSubmitting}
              onClick={onCancelEdit}
            >
              Thôi, không sửa
            </Button>
          )}
          <Button
            type='submit'
            size='lg'
            disabled={isSubmitting}
            className='uppercase'
          >
            {isSubmitting
              ? 'Đang gửi...'
              : editing
                ? 'Lưu thay đổi'
                : 'Gửi đơn đăng ký'}
          </Button>
        </div>
      </div>
    </form>
  );
}
