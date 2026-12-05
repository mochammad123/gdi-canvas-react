import React from 'react';
import { LabelElement, PrintRegion } from '../../types';
import { FieldSelect, Section, SectionHeader } from '../../ui';
import { ElementSectionProps } from './types';

const REGION_OPTIONS: { value: PrintRegion | ''; label: string }[] = [
  { value: '', label: 'Otomatis (saat pagination)' },
  { value: 'pageHeader', label: 'Header halaman' },
  { value: 'pageFooter', label: 'Footer halaman' },
  { value: 'firstPageOnly', label: 'Halaman awal saja' },
  { value: 'lastPageOnly', label: 'Halaman terakhir saja' },
  { value: 'flow', label: 'Tabel (flow)' },
];

export type SectionPrintRegionProps = ElementSectionProps & {
  selectedElements?: LabelElement[];
};

export const SectionPrintRegion: React.FC<SectionPrintRegionProps> = ({ element, selectedElements, onUpdate }) => {
  if (element.type === 'band') return null;
  if (selectedElements?.some((el) => el.type === 'band')) return null;

  const pool = selectedElements && selectedElements.length > 1 ? selectedElements.filter((el) => el.type !== 'band') : [element];
  const uniqueRegions = new Set(pool.map((el) => el.printRegion ?? ''));
  const regionMixed = uniqueRegions.size > 1;
  const regionValue = regionMixed ? '' : (element.printRegion ?? '');

  return (
    <Section>
      <SectionHeader title="REGION CETAK" tail="A4" />
      <FieldSelect
        inlineLabel="ZONA"
        value={regionValue}
        placeholder={regionMixed ? 'Beragam' : undefined}
        onChange={(value) => onUpdate({ printRegion: (value || undefined) as PrintRegion | undefined })}
        options={REGION_OPTIONS}
        aria-label="Zona cetak multi-halaman"
      />
      <p className="font-ui text-[10px] leading-snug text-ink-400">
        Dipakai saat <code className="text-ink-500">pagination.enabled</code> pada template A4. Halaman awal saja = konten hanya di lembar 1 (beda
        dengan header halaman yang berulang). Di footer, gunakan token <code className="text-ink-500">{'{{page}}'}</code> /{' '}
        <code className="text-ink-500">{'{{page_count}}'}</code> pada elemen teks (tab Sumber data).
      </p>
    </Section>
  );
};
