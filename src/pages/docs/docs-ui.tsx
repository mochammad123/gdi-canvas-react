import clsx from 'clsx';
import { Check, Copy } from 'lucide-react';
import React, { useCallback, useState } from 'react';

export type DocsSection = {
  id: string;
  title: string;
  body: React.ReactNode;
};

type DocsTocProps = {
  sections: DocsSection[];
  variant: 'sidebar' | 'mobile';
  /** Offset dari atas viewport (di bawah header docs). */
  headerOffsetClass?: string;
};

export const DocsToc: React.FC<DocsTocProps> = ({ sections, variant, headerOffsetClass = 'top-[4.75rem]' }) => {
  const linkClass =
    variant === 'sidebar'
      ? 'block rounded-control px-2 py-1.5 font-ui text-[13px] text-ink-600 transition hover:bg-ink-50 hover:text-brand-900'
      : 'rounded-control border border-ink-200 bg-ink-0 px-2.5 py-1 font-ui text-[12px] text-ink-700 transition hover:border-brand-300 hover:text-brand-900';

  const wrapClass =
    variant === 'sidebar'
      ? clsx(
          'sticky z-30 hidden w-52 shrink-0 self-start lg:block',
          headerOffsetClass,
          'max-h-[calc(100dvh-5.25rem)] overflow-y-auto scroll-thin rounded-control bg-ink-25/95 py-2 pr-2 backdrop-blur-sm'
        )
      : 'flex flex-wrap gap-2 lg:hidden';

  return (
    <nav aria-label="Daftar isi" className={wrapClass}>
      {variant === 'sidebar' ? <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.64px] text-ink-400">Daftar isi</p> : null}
      <ul className={variant === 'sidebar' ? 'space-y-0.5' : 'contents'}>
        {sections.map((s) => (
          <li key={s.id} className={variant === 'mobile' ? 'list-none' : undefined}>
            <a href={`#${s.id}`} className={linkClass}>
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

type CodeBlockProps = {
  code: string;
  language?: string;
};

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }, [code]);

  return (
    <div className="group relative overflow-hidden rounded-control border border-ink-200 bg-ink-900">
      {language ? (
        <span className="absolute left-3 top-2 font-ui text-[10px] font-semibold uppercase tracking-wide text-ink-400">{language}</span>
      ) : null}
      <button
        type="button"
        onClick={handleCopy}
        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-control border border-ink-600 bg-ink-800 px-2 py-1 font-ui text-[11px] font-semibold text-ink-100 opacity-90 transition hover:bg-ink-700 group-hover:opacity-100"
        aria-label={copied ? 'Tersalin' : 'Salin ke clipboard'}
      >
        {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
        {copied ? 'Tersalin' : 'Salin'}
      </button>
      <pre className="scroll-thin overflow-x-auto p-4 pt-8 font-mono text-[12px] leading-relaxed text-ink-50">
        <code>{code}</code>
      </pre>
    </div>
  );
};

type CalloutVariant = 'info' | 'warning';

type CalloutProps = {
  variant?: CalloutVariant;
  title?: string;
  children: React.ReactNode;
};

const CALLOUT_CLASS: Record<CalloutVariant, string> = {
  info: 'border-brand-200 bg-brand-50 text-ink-800',
  warning: 'border-warning-500 bg-warning-surface text-ink-800',
};

export const Callout: React.FC<CalloutProps> = ({ variant = 'info', title, children }) => (
  <aside className={clsx('rounded-control border px-4 py-3 font-ui text-[13px] leading-relaxed', CALLOUT_CLASS[variant])}>
    {title ? <p className="mb-1 font-semibold text-ink-900">{title}</p> : null}
    <div className="text-ink-700">{children}</div>
  </aside>
);

export const DocsFigure: React.FC<{ src: string; alt: string; caption?: string }> = ({ src, alt, caption }) => (
  <figure className="not-prose overflow-hidden rounded-control border border-ink-200 bg-ink-0 shadow-e1">
    <img src={src} alt={alt} className="block h-auto w-full bg-ink-25" loading="lazy" decoding="async" />
    {caption ? (
      <figcaption className="border-t border-ink-200 px-4 py-2.5 font-ui text-[12px] leading-relaxed text-ink-500">{caption}</figcaption>
    ) : null}
  </figure>
);

export const DocsProse: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="docs-prose space-y-4 font-ui text-[14px] leading-relaxed text-ink-700 [&_figcaption]:text-ink-500 [&_figure]:my-6 [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-ink-900 [&_img]:max-w-full [&_li]:ml-5 [&_li]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:text-ink-700 [&_strong]:font-semibold [&_strong]:text-ink-900 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-ink-200 [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-left [&_td]:text-[13px] [&_th]:border [&_th]:border-ink-200 [&_th]:bg-ink-25 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-[12px] [&_th]:font-semibold [&_ul]:space-y-1">
    {children}
  </div>
);
