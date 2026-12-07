import clsx from 'clsx';
import { Check } from 'lucide-react';
import React from 'react';

export type CheckBoxProps = {
  checked: boolean;
  onChecked: (checked: boolean) => void;
  label?: React.ReactNode;
  /** Tooltip penjelasan fungsi checkbox, tampil saat label di-hover. */
  hint?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
};

/** Checkbox 16px gaya design system: kotak navy terisi + check putih. */
export const CheckBox: React.FC<CheckBoxProps> = ({ checked, onChecked, label, hint, className, disabled, id, 'aria-label': ariaLabel }) => (
  <label
    htmlFor={id}
    title={hint}
    className={clsx('inline-flex select-none items-center gap-1.5', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer', className)}
  >
    <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel ?? (typeof label === 'string' ? label : undefined)}
        onChange={(e) => onChecked(e.target.checked)}
        className="peer absolute inset-0 cursor-pointer opacity-0 outline-none"
      />
      <span
        className={clsx(
          'pointer-events-none flex h-4 w-4 items-center justify-center rounded-control border transition-colors',
          checked ? 'border-brand-900 bg-brand-900' : 'border-ink-300 bg-ink-0',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 peer-focus-visible:ring-offset-1'
        )}
        aria-hidden="true"
      >
        {checked && <Check size={11} strokeWidth={3} className="text-ink-0" />}
      </span>
    </span>
    {label && <span className="font-ui text-[12px] leading-none text-ink-600">{label}</span>}
  </label>
);
