import { cn } from '@/lib/cn';

type SwitchInputProps = {
  id: string;
  name: string;
  disabled?: boolean;
  currentValue: boolean;
  onValueChange: (value: boolean) => void;
};

/** Compact dashboard-themed toggle switch for inspector config rows. */
const SwitchInput = ({
  id,
  name,
  disabled = false,
  currentValue,
  onValueChange,
}: SwitchInputProps) => {
  return (
    <>
      <input
        type='checkbox'
        name={name}
        checked={currentValue}
        readOnly
        hidden
      />
      <button
        id={id}
        type='button'
        role='switch'
        aria-checked={currentValue}
        disabled={disabled}
        onClick={() => onValueChange(!currentValue)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-50',
          currentValue
            ? 'border-ink bg-ink'
            : 'border-border bg-line',
        )}
      >
        <span
          aria-hidden='true'
          className={cn(
            'pointer-events-none inline-block size-3.5 rounded-full bg-surface shadow-xs transition-transform duration-150',
            currentValue ? 'translate-x-4.25' : 'translate-x-0.5',
          )}
        />
      </button>
    </>
  );
};

export default SwitchInput;
