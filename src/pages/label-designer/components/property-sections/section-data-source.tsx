import React from 'react';
import { TagItem } from '../../types';
import { ElementSectionProps } from './types';
import { Field, FieldSelect, Section, SectionHeader } from '../../ui';
import { Icon } from '../icons';

const CURRENCY_HINT = 'Setiap objek dalam array menjadi satu baris.';

export const TagChips: React.FC<{ tags: TagItem[]; onPick: (tag: string) => void }> = ({ tags, onPick }) => (
  <div className="flex flex-wrap gap-1.5">
    {tags.map((t) => (
      <button
        key={t.tag}
        type="button"
        onClick={() => onPick(t.tag)}
        title={`Sisipkan ${t.tag}`}
        className="inline-flex h-6.5 items-center rounded-control border border-ink-200 bg-ink-25 px-2 font-code text-[11px] leading-none text-ink-700 outline-none transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        {t.tag}
      </button>
    ))}
  </div>
);

export type SectionDataSourceProps = ElementSectionProps & {
  tags?: TagItem[];
  showPaginationTokenHint?: boolean;
};

export const SectionDataSource: React.FC<SectionDataSourceProps> = ({ element, onUpdate, tags = [], showPaginationTokenHint = false }) => {
  const supportsDataKey = element.type === 'table' || element.type === 'band';
  const supportsValue = element.type === 'text' || element.type === 'barcode';
  const supportsSource = element.type === 'image';

  if (!supportsDataKey && !supportsValue && !supportsSource) {
    return (
      <Section>
        <SectionHeader title="SUMBER DATA" tail="TIDAK ADA" />
        <p className="font-ui text-[11px] leading-relaxed text-ink-400">
          Elemen {element.type} tidak memakai data dinamis. Atur bentuk dan posisinya di tab Atribut.
        </p>
      </Section>
    );
  }

  const appendTag = (tag: string) => {
    if (supportsSource) {
      onUpdate({ src: tag });
      return;
    }
    const current = element.text ?? '';
    const next = current.includes('{{') ? `${current} ${tag}` : tag;
    onUpdate({ text: next });
  };

  return (
    <>
      {supportsDataKey && (
        <Section>
          <SectionHeader title="SUMBER DATA" tail="JSON" />
          <Field
            inlineLabel="KEY ARRAY"
            value={element.dataKey || 'data'}
            onChange={(e) => onUpdate({ dataKey: e.target.value })}
            placeholder="data"
            hint={`Contoh: { data: [ … ] } — ${CURRENCY_HINT}`}
            inputClassName="font-code"
            spellCheck={false}
          />
          <FieldSelect
            inlineLabel="MODE TINGGI"
            value={element.autoRowHeight ? 'auto' : 'fixed'}
            onChange={(value) => onUpdate({ autoRowHeight: value === 'auto' })}
            options={[
              { value: 'fixed', label: 'Fixed (potong teks)' },
              { value: 'auto', label: 'Auto (teks wrap)' },
            ]}
          />
        </Section>
      )}

      {supportsValue && (
        <Section>
          <SectionHeader title={element.type === 'barcode' ? 'NILAI BARCODE' : 'ISI TEKS'} tail="MERGE TAG" />
          <Field
            value={element.text || ''}
            onChange={(e) => onUpdate({ text: e.target.value })}
            placeholder={element.type === 'barcode' ? '{{NoRoll}}' : 'Ketik teks atau pilih tag'}
            inputClassName={element.type === 'barcode' ? 'font-code' : undefined}
            spellCheck={false}
          />
        </Section>
      )}

      {supportsSource && (
        <Section>
          <SectionHeader title="SUMBER GAMBAR" tail="FILE / TAG" />
          <Field
            value={element.src || ''}
            onChange={(e) => onUpdate({ src: e.target.value })}
            placeholder="assets/logo.png atau {{logo}}"
            inputClassName="font-code"
            spellCheck={false}
          />
          <label className="flex h-6 w-full cursor-pointer items-center justify-center gap-1.5 rounded-control border border-ink-200 bg-ink-0 font-ui text-[11px] font-semibold text-ink-700 shadow-e1 outline-none transition-colors hover:bg-ink-25 focus-within:ring-2 focus-within:ring-brand-400">
            <Icon name="upload" size={13} />
            <span>Unggah gambar</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') onUpdate({ src: reader.result });
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
        </Section>
      )}

      {showPaginationTokenHint && supportsValue && (
        <p className="px-4 pb-2 font-ui text-[10px] leading-snug text-ink-400">
          Token <code className="text-ink-500">{'{{page}}'}</code> / <code className="text-ink-500">{'{{page_count}}'}</code> berjalan otomatis di
          preview & cetak. Taruh di teks footer (<strong>Footer halaman</strong>).
        </p>
      )}

      {tags.length > 0 && (
        <Section>
          <SectionHeader title="MERGE TAGS" tail={String(tags.length).padStart(2, '0')} />
          <TagChips tags={tags} onPick={appendTag} />
        </Section>
      )}
    </>
  );
};
