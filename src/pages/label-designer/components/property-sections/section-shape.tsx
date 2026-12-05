import React from 'react';
import { ElementSectionProps } from './types';
import { Field, Section, SectionHeader, Segmented } from '../../ui';
import { ShapeKind } from '../../types';

const SHAPE_OPTIONS: { value: ShapeKind; label: string }[] = [
  { value: 'rect', label: 'Kotak' },
  { value: 'circle', label: 'Lingkaran' },
];

export const SectionShape: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'shape') return null;

  return (
    <Section>
      <SectionHeader title="BENTUK" tail="MM" />
      <Segmented
        label="JENIS"
        grow
        value={element.shape === 'circle' ? 'circle' : 'rect'}
        onChange={(value) => onUpdate({ shape: value })}
        options={SHAPE_OPTIONS}
      />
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
            if (element.width === undefined || Number(element.width) < 1) onUpdate({ width: 20 });
          }}
          aria-label="Lebar bentuk (mm)"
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
            if (element.height === undefined || Number(element.height) < 1) onUpdate({ height: 20 });
          }}
          aria-label="Tinggi bentuk (mm)"
        />
      </div>
      <Segmented
        label="GARIS"
        grow
        value={element.dashed ? 'dashed' : 'solid'}
        onChange={(value) => onUpdate({ dashed: value === 'dashed' })}
        options={[
          { value: 'solid', label: 'Solid' },
          { value: 'dashed', label: 'Putus-putus' },
        ]}
      />
      {element.shape === 'circle' ? (
        <p className="font-ui text-[10px] leading-snug text-ink-400">Lingkaran mengikuti lebar & tinggi; samakan keduanya agar bulat sempurna.</p>
      ) : null}
    </Section>
  );
};
