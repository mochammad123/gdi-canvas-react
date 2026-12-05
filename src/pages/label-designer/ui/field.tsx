import clsx from 'clsx';
import React from 'react';

const INLINE_LABEL_CLASS = 'shrink-0 cursor-text font-ui text-[10px] font-bold uppercase leading-none tracking-[0.8px] text-ink-400';

export type FieldSize = 'sm' | 'md';

const FIELD_SIZE_CLASS: Record<FieldSize, string> = {
  sm: 'h-6 px-2',
  md: 'h-7.5 px-2.5',
};

export const fieldBoxClass =
  'flex w-full items-center gap-1.5 rounded-control border border-ink-300 bg-ink-0 transition-colors focus-within:border-brand-400 focus-within:ring-1 focus-within:ring-brand-400';

export const FieldShell: React.FC<{
  inlineLabel?: string;
  suffix?: string;
  size?: FieldSize;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}> = ({ inlineLabel, suffix, size = 'sm', className, children, htmlFor }) => (
  <div className={clsx(fieldBoxClass, FIELD_SIZE_CLASS[size], className)}>
    {inlineLabel && (
      <label htmlFor={htmlFor} className={INLINE_LABEL_CLASS}>
        {inlineLabel}
      </label>
    )}
    {children}
    {suffix && <span className="shrink-0 font-num text-[10px] leading-none text-ink-400">{suffix}</span>}
  </div>
);

export type FieldProps = {
  /** Label kecil di dalam kotak (gaya FONT / SIZE pada design). */
  inlineLabel?: string;
  /** Label di atas kotak (gaya section field form). */
  label?: string;
  /** Teks satuan di kanan kotak, mis. "mm". */
  suffix?: string;
  hint?: string;
  error?: string;
  /** Tinggi kotak: `sm` 24px (default, panel properti) atau `md` 30px (toolbar). */
  size?: FieldSize;
  /** Class untuk pembungkus luar (label + kotak). Pakai ini untuk lebar/`flex-1`. */
  className?: string;
  /** Class tambahan untuk kotak berbingkai saja. */
  fieldClassName?: string;
  inputClassName?: string;
  /** Isi field berupa node statis (bukan input). */
  display?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className' | 'size'>;

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
  ({ inlineLabel, label, suffix, hint, error, size = 'sm', className, fieldClassName, inputClassName, display, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? autoId;

    const control = display ? (
      <div className="flex min-w-0 flex-1 items-center justify-end font-num text-[11px] text-ink-800">{display}</div>
    ) : (
      <input
        ref={ref}
        id={inputId}
        className={clsx(
          'min-w-0 flex-1 bg-transparent font-num text-[11px] leading-none text-ink-800 outline-none placeholder:text-ink-400',
          inputClassName
        )}
        {...props}
      />
    );

    return (
      <div className={clsx('flex min-w-0 flex-col gap-1.5', className)}>
        {label && (
          <label htmlFor={inputId} className="font-ui text-[11px] font-bold leading-none text-ink-700">
            {label}
          </label>
        )}
        <FieldShell
          inlineLabel={inlineLabel}
          suffix={suffix}
          size={size}
          htmlFor={inputId}
          className={clsx(error && 'border-danger-500', fieldClassName)}
        >
          {control}
        </FieldShell>
        {error ? (
          <span className="font-ui text-[11px] text-danger-500">{error}</span>
        ) : (
          hint && <span className="font-ui text-[10px] leading-snug text-ink-400">{hint}</span>
        )}
      </div>
    );
  }
);
Field.displayName = 'Field';
