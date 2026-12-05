import React from 'react';
import { ElementSectionProps } from './types';
import { Field, Section, SectionHeader } from '../../ui';

export const SectionBand: React.FC<ElementSectionProps> = ({ element, onUpdate }) => {
  if (element.type !== 'band') return null;

  return (
    <>
      <Section>
        <SectionHeader title="AREA BERULANG" tail="BAND" />
        <p className="rounded-control border border-brand-200 bg-brand-50 px-2.5 py-2 font-ui text-[11px] leading-relaxed text-brand-900">
          Area ini adalah template satu baris. Elemen teks atau variabel di dalamnya otomatis berulang per item saat dicetak.
        </p>
      </Section>

      <Section>
        <SectionHeader title="DIMENSI" tail="MM" />
        <div className="flex w-full gap-2">
          <Field
            className="min-w-0 flex-1"
            inlineLabel="TINGGI BARIS"
            type="number"
            step={0.5}
            min={3}
            max={50}
            value={element.height ?? 8}
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ height: val === '' ? undefined : Number(val) });
            }}
            aria-label="Tinggi baris area berulang (mm)"
          />
          <Field
            className="min-w-0 flex-1"
            inlineLabel="LEBAR"
            type="number"
            step={1}
            min={10}
            value={element.width ?? ''}
            placeholder="Auto"
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ width: val === '' ? undefined : Number(val) });
            }}
            aria-label="Lebar area berulang (mm)"
          />
        </div>
        <p className="font-ui text-[10px] leading-snug text-ink-400">
          Tinggi baris menentukan jarak vertikal antar item saat data di-looping ke bawah.
        </p>
      </Section>

      <Section>
        <SectionHeader title="PETUNJUK" />
        <ul className="flex flex-col gap-1 font-ui text-[11px] leading-relaxed text-ink-500">
          <li>
            Drag variabel seperti {'{{kain}}'} atau {'{{qty}}'} ke dalam kotak ini.
          </li>
          <li>Teks statis di dalam area ikut berulang.</li>
          <li>Elemen di luar kotak hanya dicetak sekali; footer otomatis terdorong turun.</li>
        </ul>
      </Section>
    </>
  );
};
