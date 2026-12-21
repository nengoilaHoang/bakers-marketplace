import { cn } from '@/lib/cn';
import { blockNonNumericKeys } from '@/utils/numericInput';
import { useEffect, useState } from 'react';

export type NumberInputProps = {
  id: string;
  name: string;
  disabled?: boolean;
  min: number;
  max?: number;
  step: number;
  currentValue: number;
  suffix?: string;
  onValueChange: (value: number) => void;
  onOpenChange?: (isOpen: boolean) => void;
};

const NumberInput = ({
  id,
  name,
  disabled,
  min,
  max,
  step,
  currentValue,
  suffix,
  onValueChange,
  onOpenChange,
}: NumberInputProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [rawValue, setRawValue] = useState(String(currentValue));

  // Sync rawValue when currentValue changes externally or via native spinner arrows
  useEffect(() => {
    queueMicrotask(() => setRawValue(String(currentValue)));
  }, [currentValue]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setRawValue(val);

    if (val !== '' && !Number.isNaN(Number(val))) {
      onValueChange(Number(val));
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    setRawValue(String(currentValue));
  };

  return (
    <div className='relative min-w-0 w-full'>
      <input
        id={id}
        name={name}
        disabled={disabled}
        type='number'
        min={min}
        max={max}
        step={step}
        value={rawValue}
        onClick={() => onOpenChange?.(true)}
        onFocus={() => setIsFocused(true)}
        onChange={handleChange}
        onKeyDown={(event) =>
          blockNonNumericKeys(event, { decimal: step % 1 !== 0, negative: min < 0 })
        }
        onBlur={handleBlur}
        className={cn(
          'peer not-even:min-w-0 w-full',
          'rounded-md border border-line bg-surface',
          'py-1.5 px-2.5',
          'slashed-zero tabular-nums font-mono text-xs',
          isFocused ? 'text-ink' : 'text-transparent selection:text-ink',
          'transition hover:bg-highlight-soft',
          'focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink',
        )}
      />

      {!isFocused && (
        <span
          aria-hidden='true'
          className='pointer-events-none absolute inset-y-0 left-2.5 flex items-center slashed-zero tabular-nums font-mono text-xs text-ink'
        >
          {currentValue.toLocaleString('de-DE')}
        </span>
      )}

      {suffix && (
        <span className='peer-focus:hidden peer-hover:hidden pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-ink-subtle'>
          {suffix}
        </span>
      )}
    </div>
  );
};

export default NumberInput;
