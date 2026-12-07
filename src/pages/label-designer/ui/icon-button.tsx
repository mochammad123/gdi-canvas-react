import clsx from 'clsx';
import React from 'react';

type IconButtonSize = 'sm' | 'md' | 'xs';

export type IconButtonProps = {
  size?: IconButtonSize;
  active?: boolean;
  tone?: 'default' | 'danger';
  label: string;
  children: React.ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>;

const SIZE_CLASS: Record<IconButtonSize, string> = {
  xs: 'h-5.5 w-5.5 rounded-[3px]',
  sm: 'h-7 w-7 rounded-control',
  md: 'h-8 w-8 rounded-control',
};

export const IconButton: React.FC<IconButtonProps> = ({ size = 'sm', active, tone = 'default', label, className, children, ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={props.title ?? label}
    className={clsx(
      'inline-flex shrink-0 items-center justify-center outline-none transition-colors',
      'focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-1',
      'disabled:cursor-not-allowed disabled:text-ink-300',
      SIZE_CLASS[size],
      tone === 'danger' ? 'text-danger-500 hover:bg-danger-surface' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-800',
      active && 'bg-brand-100 text-brand-700 hover:bg-brand-100 hover:text-brand-700',
      className
    )}
    {...props}
  >
    {children}
  </button>
);
