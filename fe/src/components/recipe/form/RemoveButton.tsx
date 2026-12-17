import Icon from '@/components/ui/Icon';

type RemoveButtonProps = Readonly<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
}>;

// Nút xoá dòng: ô vuông có dấu X.
export default function RemoveButton({ label, onClick, disabled }: RemoveButtonProps) {
  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className='grid size-9 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-danger-soft hover:text-danger-strong focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-muted'
    >
      <Icon name='remove' className='size-5.5' />
    </button>
  );
}
