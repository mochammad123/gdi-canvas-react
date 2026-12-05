import React from 'react';
import { ElementSectionProps } from './types';
import { Field, Section, SectionHeader, Segmented } from '../../ui';

export const SectionLine: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'line') return null;

  return (
    <Section>
      <SectionHeader title="GARIS" tail="MM" />
      <Field
        inlineLabel="PANJANG"
        type="number"
        step={1}
        value={element.width ?? ''}
        suffix="mm"
        onChange={(e) => {
          const val = e.target.value;
          onUpdate({ width: val === '' ? undefined : Number(val) });
        }}
        onBlur={() => {
          if (element.width === undefined || Number(element.width) < 1) onUpdate({ width: 76 });
        }}
        aria-label="Panjang garis (mm)"
      />
      <Segmented
        label="BENTUK"
        grow
        value={element.dashed ? 'dashed' : 'solid'}
        onChange={(value) => onUpdate({ dashed: value === 'dashed' })}
        options={[
          { value: 'solid', label: 'Lurus' },
          { value: 'dashed', label: 'Putus-putus' },
        ]}
      />
    </Section>
  );
};
