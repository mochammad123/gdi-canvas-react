import clsx from 'clsx';
import React from 'react';

export type TagTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

const TONE_CLASS: Record<TagTone, string> = {
  brand: 'bg-brand-100 text-brand-700 border-brand-700',
  success: 'bg-success-surface text-success-500 border-success-500',
  warning: 'bg-warning-surface text-warning-500 border-warning-500',
  danger: 'bg-danger-surface text-danger-500 border-danger-500',
  neutral: 'bg-ink-50 text-ink-500 border-ink-500',
};

export type TagProps = {
  tone?: TagTone;
  size?: 'sm' | 'md';
  className?: string;
  children: React.ReactNode;
};

export const Tag: React.FC<TagProps> = ({ tone = 'neutral', size = 'md', className, children }) => (
  <span
    className={clsx(
      'inline-flex shrink-0 items-center rounded-control border font-ui tracking-[0.08px] whitespace-nowrap',
      size === 'md' ? 'px-2 py-[3px] text-[12px] leading-[1.33]' : 'px-1.5 py-px text-[10px] leading-[1.4]',
      TONE_CLASS[tone],
      className
    )}
  >
    {children}
  </span>
);
