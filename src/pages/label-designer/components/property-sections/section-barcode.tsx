import React from 'react';
import { ElementSectionProps } from './types';
import { Field, Section, SectionHeader, Segmented } from '../../ui';

export const SectionBarcode: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'barcode') return null;

  const activeDotWidth = element.dot_width ?? (element.width && element.width >= 50 ? 3 : element.width && element.width < 30 ? 1 : 2);

  return (
    <>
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
              if (element.width === undefined || Number(element.width) < 1) onUpdate({ width: 34 });
            }}
            aria-label="Lebar barcode (mm)"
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
              if (element.height === undefined || Number(element.height) < 1) onUpdate({ height: 7.5 });
            }}
            aria-label="Tinggi barcode (mm)"
          />
        </div>
      </Section>

      <Section>
        <SectionHeader title="KERAPATAN GARIS" tail={`${activeDotWidth} DOT`} />
        <Segmented
          grow
          ariaLabel="Kerapatan garis barcode"
          value={String(activeDotWidth)}
          onChange={(value) => {
            const dot = Number(value);
            onUpdate({ dot_width: dot, width: dot === 3 ? 54 : dot === 1 ? 22 : 36 });
          }}
          options={[
            { value: '1', label: 'Padat', title: 'Padat (1 dot)' },
            { value: '2', label: 'Standar', title: 'Standar (2 dot)' },
            { value: '3', label: 'Renggang', title: 'Renggang (3 dot)' },
          ]}
        />
        <p className="font-ui text-[10px] leading-snug text-ink-400">Renggang memberi garis paling tebal dan celah putih paling lebar.</p>
      </Section>
    </>
  );
};
