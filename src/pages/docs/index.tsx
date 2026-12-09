import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DOCS_SECTIONS } from './docs-sections';
import { DocsToc } from './docs-ui';

const DocsPage: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-ink-25 font-ui text-ink-800">
    <header className="sticky top-0 z-40 shrink-0 border-b border-ink-200 bg-ink-0/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-control bg-brand-900 text-[14px] font-bold leading-none text-ink-0">
            K
          </span>
          <span className="truncate font-ui text-[13px] font-bold tracking-[0.64px] text-brand-900">KNITTO</span>
          <span className="hidden text-ink-300 sm:inline">/</span>
          <span className="hidden truncate text-[13px] font-semibold text-ink-600 sm:inline">Panduan Print Layout Designer</span>
        </div>
        <Link
          to="/print-layout-designer"
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-control border border-ink-200 bg-ink-0 px-3 font-ui text-[12px] font-semibold text-ink-800 shadow-e1 transition hover:bg-ink-25"
        >
          <ArrowLeft size={14} aria-hidden />
          Kembali ke Designer
        </Link>
      </div>
    </header>

    <div className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-10 px-4 py-8">
      <DocsToc sections={DOCS_SECTIONS} variant="sidebar" headerOffsetClass="top-[4.75rem]" />
      <main className="min-w-0 flex-1">
        <div className="mb-8 rounded-control border border-ink-200 bg-ink-0 p-6 shadow-e1">
          <h1 className="font-ui text-2xl font-bold tracking-tight text-ink-900">Dokumentasi</h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink-600">
            Panduan fitur designer, koneksi MCP untuk agent AI, dan contoh prompt siap pakai — dalam Bahasa Indonesia.
          </p>
          <div className="mt-4">
            <DocsToc sections={DOCS_SECTIONS} variant="mobile" />
          </div>
        </div>

        <div className="space-y-12">
          {DOCS_SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 rounded-control border border-ink-200 bg-ink-0 p-6 shadow-e1">
              <h2 className="mb-4 font-ui text-xl font-bold text-ink-900">{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </main>
    </div>
  </div>
);

export default DocsPage;
