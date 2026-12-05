import clsx from 'clsx';
import React from 'react';

export type TabItem<T extends string> = {
  value: T;
  label: React.ReactNode;
};

export type TabsProps<T extends string> = {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
};

export const Tabs = <T extends string>({ items, value, onChange, ariaLabel }: TabsProps<T>) => (
  <div role="tablist" aria-label={ariaLabel} className="flex h-10 w-full shrink-0 border-b border-ink-200">
    {items.map((item) => {
      const active = item.value === value;
      return (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(item.value)}
          className={clsx(
            'flex h-full flex-1 items-center justify-center border-b pb-px font-ui text-[12px] outline-none transition-colors',
            'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400',
            active ? 'border-brand-700 bg-brand-100 font-semibold text-brand-700' : 'border-ink-200 font-normal text-ink-400 hover:text-ink-600'
          )}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);
