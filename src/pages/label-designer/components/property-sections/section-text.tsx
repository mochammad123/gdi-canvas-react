import React from 'react';
import { ElementSectionProps } from './types';
import { TextAlign } from '../../types';
import { Field, FieldSelect, Section, SectionHeader, Segmented } from '../../ui';
import { Icon } from '../icons';

const FONT_OPTIONS = [
  { value: 'Arial', label: 'Arial' },
  { value: 'Tahoma', label: 'Tahoma' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Courier New', label: 'Courier New' },
];

const ALIGN_OPTIONS: { value: TextAlign; label: React.ReactNode; title: string }[] = [
  { value: 'left', label: <Icon name="alignLeft" size={13} />, title: 'Rata kiri' },
  { value: 'center', label: <Icon name="alignCenter" size={13} />, title: 'Rata tengah' },
  { value: 'right', label: <Icon name="alignRight" size={13} />, title: 'Rata kanan' },
];

export const SectionText: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'text') return null;

  return (
    <>
      <Section>
        <SectionHeader title="TEKS" tail="OPEN SANS" />
        <div className="flex w-full gap-2">
          <FieldSelect
            className="min-w-0 flex-1"
            inlineLabel="FONT"
            value={element.fontFamily || 'Arial'}
            onChange={(value) => onUpdate({ fontFamily: value })}
            options={FONT_OPTIONS}
            aria-label="Jenis font teks"
          />
          <Field
            className="w-20 shrink-0"
            inlineLabel="SIZE"
            type="number"
            min={1}
            max={72}
            step={1}
            value={element.fontSize ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ fontSize: val === '' ? undefined : Number(val) });
            }}
            onBlur={() => {
              if (element.fontSize === undefined || Number(element.fontSize) < 1) onUpdate({ fontSize: 10 });
            }}
            aria-label="Ukuran font teks"
          />
        </div>
        <div className="flex w-full items-end gap-2">
          <Segmented
            label="ALIGN"
            grow
            options={ALIGN_OPTIONS}
            value={element.align || 'left'}
            onChange={(align) => {
              if (align === 'left') {
                onUpdate({ align });
                return;
              }
              const w = element.width || Math.max(20, Math.round(80 - (element.x || 0) - 2));
              const h = element.height || Math.max(3, ((element.fontSize || 10) / 4) * 1.2);
              onUpdate({ align, width: w, height: h });
            }}
          />
          <Segmented
            label="STYLE"
            ariaLabel="Ketebalan teks"
            value={element.bold ? 'bold' : 'regular'}
            onChange={(value) => onUpdate({ bold: value === 'bold' })}
            options={[
              { value: 'regular', label: 'Regular' },
              { value: 'bold', label: 'Bold' },
            ]}
          />
        </div>
      </Section>

      <Section>
        <SectionHeader title="KOTAK" tail="MM" />
        <div className="flex w-full gap-2">
          <Field
            className="min-w-0 flex-1"
            inlineLabel="LEBAR"
            type="number"
            min={5}
            step={0.5}
            value={element.width ?? ''}
            placeholder="Auto"
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ width: val === '' ? undefined : Number(val) });
            }}
            onBlur={() => {
              if (element.width !== undefined && Number(element.width) < 5) onUpdate({ width: 5 });
            }}
            aria-label="Lebar area teks (mm)"
          />
          <Field
            className="min-w-0 flex-1"
            inlineLabel="TINGGI"
            type="number"
            min={2}
            step={0.5}
            value={element.height ?? ''}
            placeholder="Auto"
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ height: val === '' ? undefined : Number(val) });
            }}
            onBlur={() => {
              if (element.height !== undefined && Number(element.height) < 2) onUpdate({ height: 2 });
            }}
            aria-label="Tinggi area teks (mm)"
          />
        </div>
        <p className="font-ui text-[10px] leading-snug text-ink-400">
          Kosongkan untuk ukuran otomatis dari isi teks. Align tengah/kanan memakai lebar area.
        </p>
      </Section>
    </>
  );
};
