import clsx from 'clsx';
import React from 'react';

export type SegmentedOption<T extends string> = {
  value: T;
  label: React.ReactNode;
  title?: string;
};

export type SegmentedProps<T extends string> = {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  hint?: string;
  grow?: boolean;
  ariaLabel?: string;
};

export const Segmented = <T extends string>({ options, value, onChange, label, hint, grow, ariaLabel }: SegmentedProps<T>) => (
  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
    {label && <span className="font-ui text-[11px] font-bold leading-none text-ink-700">{label}</span>}
    <div role="group" aria-label={ariaLabel ?? label} className="flex h-6 gap-0.5 rounded-control bg-ink-100 p-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={clsx(
              'flex h-full items-center justify-center gap-1 overflow-hidden rounded-[3px] px-1 font-ui text-[11px] leading-none outline-none transition-colors',
              'focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-1',
              grow && 'flex-1',
              active ? 'bg-ink-0 font-semibold text-ink-800 shadow-e1' : 'font-normal text-ink-500 hover:text-ink-700'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
    {hint && <span className="font-ui text-[10px] leading-snug text-ink-400">{hint}</span>}
  </div>
);
