import React from 'react';
import { ElementSectionProps } from './types';
import { Field, Section, SectionHeader } from '../../ui';

export const SectionImage: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'image') return null;

  return (
    <Section>
      <SectionHeader title="DIMENSI" tail="MM" />
      <div className="flex w-full gap-2">
        <Field
          className="min-w-0 flex-1"
          inlineLabel="LEBAR"
          type="number"
          step={0.5}
          value={element.width ?? ''}
          suffix="mm"
          onChange={(e) => {
            const val = e.target.value;
            onUpdate({ width: val === '' ? undefined : Number(val) });
          }}
          onBlur={() => {
            if (element.width === undefined || Number(element.width) < 1) onUpdate({ width: 15 });
          }}
          aria-label="Lebar gambar (mm)"
        />
        <Field
          className="min-w-0 flex-1"
          inlineLabel="TINGGI"
          type="number"
          step={0.5}
          value={element.height ?? ''}
          suffix="mm"
          onChange={(e) => {
            const val = e.target.value;
            onUpdate({ height: val === '' ? undefined : Number(val) });
          }}
          onBlur={() => {
            if (element.height === undefined || Number(element.height) < 1) onUpdate({ height: 15 });
          }}
          aria-label="Tinggi gambar (mm)"
        />
      </div>
      <p className="font-ui text-[10px] leading-snug text-ink-400">
        Unggah file di tab Sumber data. PNG transparan, JPG, dan GIF otomatis di-embed sebagai Base64.
      </p>
    </Section>
  );
};
