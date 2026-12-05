import clsx from 'clsx';
import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'destructive';
export type ButtonSize = 'sm' | 'md';

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-900 text-ink-0 border border-brand-900 shadow-e1 hover:bg-brand-800 hover:border-brand-800',
  secondary: 'bg-brand-100 text-brand-900 border border-brand-200 shadow-e1 hover:bg-brand-200',
  outline: 'bg-ink-0 text-ink-800 border border-ink-200 shadow-e1 hover:bg-ink-25',
  ghost: 'text-ink-600 border border-transparent hover:bg-ink-50 hover:text-ink-800',
  danger: 'bg-danger-500 text-ink-0 border border-danger-500 shadow-e1 hover:bg-danger-500/85 hover:border-danger-500/85',
  destructive: 'bg-ink-0 text-danger-500 border border-danger-500 shadow-e1 hover:bg-danger-surface',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-7 gap-1.5 px-3 text-[12px]',
  md: 'h-8 gap-1.5 px-4 text-[13px]',
};

export const Button: React.FC<ButtonProps> = ({ variant = 'outline', size = 'md', block, className, type = 'button', children, ...props }) => (
  <button
    type={type}
    className={clsx(
      'inline-flex shrink-0 items-center justify-center rounded-control font-ui font-semibold leading-none tracking-[0.32px] outline-none transition-colors',
      'focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-1',
      'disabled:cursor-not-allowed disabled:border-ink-200 disabled:bg-ink-100 disabled:text-ink-400 disabled:shadow-none',
      VARIANT_CLASS[variant],
      SIZE_CLASS[size],
      block && 'w-full',
      className
    )}
    {...props}
  >
    {children}
  </button>
);
