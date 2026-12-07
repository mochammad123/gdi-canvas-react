import React, { useState } from 'react';
import { PaperPaddingMm } from '../../types';
import { PaperAlignH } from '../../utils/paper-layout';
import { Field, Section, SectionHeader, Segmented } from '../../ui';
import { Icon } from '../icons';
import { ElementSectionProps } from './types';

const PAPER_ALIGN_OPTIONS: { value: PaperAlignH; label: React.ReactNode; title: string }[] = [
  { value: 'left', label: <Icon name="alignLeft" size={13} />, title: 'Rata kiri area konten' },
  { value: 'center', label: <Icon name="alignCenter" size={13} />, title: 'Rata tengah area konten' },
  { value: 'right', label: <Icon name="alignRight" size={13} />, title: 'Rata kanan area konten' },
];

type SectionPositionProps = ElementSectionProps & {
  paperPaddingMm?: PaperPaddingMm;
  onAlignToPaperH?: (action: PaperAlignH) => void;
  selectedCount?: number;
};

export const SectionPosition: React.FC<SectionPositionProps> = ({ element, onUpdate, onAlignToPaperH, selectedCount = 1 }) => {
  const [paperAlign, setPaperAlign] = useState<PaperAlignH>('center');

  return (
    <Section>
      <SectionHeader title="POSISI" tail="MM" />
      <div className="flex w-full gap-2">
        <Field
          className="min-w-0 flex-1"
          inlineLabel="X"
          type="number"
          step={0.1}
          value={element.x ?? ''}
          suffix="mm"
          onChange={(e) => {
            const val = e.target.value;
            if (val === '') return;
            onUpdate({ x: Number(val) });
          }}
          onBlur={() => {
            if (Number.isNaN(Number(element.x))) onUpdate({ x: 0 });
          }}
          aria-label="Posisi X (mm)"
        />
        <Field
          className="min-w-0 flex-1"
          inlineLabel="Y"
          type="number"
          step={0.1}
          value={element.y ?? ''}
          suffix="mm"
          onChange={(e) => {
            const val = e.target.value;
            if (val === '') return;
            onUpdate({ y: Number(val) });
          }}
          onBlur={() => {
            if (Number.isNaN(Number(element.y))) onUpdate({ y: 0 });
          }}
          aria-label="Posisi Y (mm)"
        />
      </div>
      {onAlignToPaperH && (
        <div className="mt-2">
          <Segmented
            label="KE KERTAS"
            grow
            options={PAPER_ALIGN_OPTIONS}
            value={paperAlign}
            onChange={(action) => {
              setPaperAlign(action);
              onAlignToPaperH(action);
            }}
            hint="Rata horizontal terhadap kotak konten (padding)."
            ariaLabel="Perataan horizontal ke kertas"
          />
          {selectedCount > 1 && <p className="mt-1 font-ui text-[10px] leading-snug text-ink-400">Diterapkan ke {selectedCount} elemen terpilih.</p>}
        </div>
      )}
      <p className="font-ui text-[10px] leading-snug text-ink-400">Nilai diperbarui otomatis saat elemen digeser di kanvas.</p>
    </Section>
  );
};
