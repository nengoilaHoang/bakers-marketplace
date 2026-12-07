import { useCallback, useRef } from 'react';

type RadioButtonProps = {
  id: string;
  name: string;
  disabled?: boolean;
  currentValue: string | number;
  value: string | number;
  onValueChange: (value: string | number) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

const RadioButton = ({
  id,
  name,
  disabled,
  currentValue,
  value,
  onValueChange,
  isOpen,
  onOpenChange,
}: RadioButtonProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleMouseDown = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    input.click();
    onOpenChange(!isOpen);
  }, [onOpenChange, isOpen]);

  const isChecked = currentValue === value;
  return (
    <div className='relative min-w-0'>
      <input
        id={id}
        type='radio'
        name={name}
        disabled={disabled}
        ref={inputRef}
        checked={isChecked}
        value={value}
        className='peer sr-only'
        onChange={(e) => {
          onOpenChange(!isOpen);
          onValueChange(e.target.value);
        }}
      />

      <button
        disabled={disabled}
        onMouseDown={handleMouseDown}
        className={`size-5 rounded-full appearance-none border-2 flex items-center justify-center transition-all ${isChecked ? 'border-ink-muted' : 'border-border'}`}
      >
        <div
          className={`size-2.5 rounded-full bg-ink-muted transition-transform duration-200 origin-center ${
            isChecked ? 'scale-100' : 'scale-0'
          }`}
        ></div>
      </button>
    </div>
  );
};

export default RadioButton;
