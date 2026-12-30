import { Sigil } from './sigil';

type Option<T> = { value: T; icon: string; label: string; count?: number; describedBy?: string };

export function ViewPicker<T extends string>({
  name,
  options,
  disabled,
  active,
  onChange,
}: {
  name: string;
  disabled?: boolean;
  options: Option<T>[];
  active: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={name} className="view-picker">
      {options.map(({ value, icon, label, count, describedBy }) => (
        <button
          type="button"
          key={value}
          disabled={disabled}
          aria-pressed={active === value}
          aria-describedby={describedBy}
          onClick={(event) => {
            onChange(value);
            const dialog = event.currentTarget.closest('dialog');
            if (dialog) dialog.scrollTop = 0;
          }}
        >
          <Sigil name={icon} size={19} />
          <span>{label}</span>
          {!!count && <small aria-hidden="true">{count}</small>}
        </button>
      ))}
    </div>
  );
}
