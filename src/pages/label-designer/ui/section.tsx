import clsx from 'clsx';
import React from 'react';

export const Section: React.FC<{ children: React.ReactNode; className?: string; flush?: boolean }> = ({ children, className, flush }) => (
  <section className={clsx('flex w-full flex-col gap-2 border-b border-ink-200', flush ? 'px-0 py-2.5' : 'px-4 py-2.5', className)}>
    {children}
  </section>
);

export const SectionHeader: React.FC<{ title: string; tail?: React.ReactNode; action?: React.ReactNode; className?: string }> = ({
  title,
  tail,
  action,
  className,
}) => (
  <div className={clsx('flex h-5 w-full items-center gap-2', className)}>
    <h3 className="shrink-0 font-ui text-[11px] font-bold uppercase leading-none tracking-[1.5px] text-ink-500">{title}</h3>
    <div className="min-w-0 flex-1" />
    {action}
    {tail && <span className="shrink-0 font-num text-[10px] leading-none text-ink-400">{tail}</span>}
  </div>
);

/** Baris label ↔ kontrol, dipakai untuk toggle dan field ringkas. */
export const FieldRow: React.FC<{ label: string; children: React.ReactNode; className?: string; labelWidth?: number }> = ({
  label,
  children,
  className,
  labelWidth,
}) => (
  <div className={clsx('flex min-h-6 w-full items-center gap-2', className)}>
    <span className="shrink-0 font-ui text-[11px] leading-none text-ink-600" style={labelWidth ? { width: labelWidth } : undefined}>
      {label}
    </span>
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);

export const FieldGrid: React.FC<{ children: React.ReactNode; columns?: 2 | 3; className?: string }> = ({ children, columns = 2, className }) => (
  <div className={clsx('grid gap-2', columns === 2 ? 'grid-cols-2' : 'grid-cols-3', className)}>{children}</div>
);
