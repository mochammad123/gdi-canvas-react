import React, { useState } from 'react';
import { LabelTemplate, PaperPaddingMm } from '../../types';
import { normalizePaperPadding } from '../../utils/paper-layout';
import { CheckBox, Field, Section, SectionHeader } from '../../ui';

type Props = {
  template: LabelTemplate;
  onUpdate: (padding: PaperPaddingMm) => void;
};

type Side = keyof PaperPaddingMm;

const SIDES: { key: Side; label: string; inline: string }[] = [
  { key: 'top', label: 'Atas', inline: 'T' },
  { key: 'right', label: 'Kanan', inline: 'R' },
  { key: 'bottom', label: 'Bawah', inline: 'B' },
  { key: 'left', label: 'Kiri', inline: 'L' },
];

export const SectionDocumentPaperPadding: React.FC<Props> = ({ template, onUpdate }) => {
  const padding = normalizePaperPadding(template.paper_padding_mm);
  const [linkHorizontal, setLinkHorizontal] = useState(true);

  const patch = (side: Side, raw: string) => {
    const val = raw === '' ? 0 : Math.max(0, Number(raw));
    const next: PaperPaddingMm = { ...template.paper_padding_mm, [side]: val };
    if (linkHorizontal && (side === 'left' || side === 'right')) {
      next.left = val;
      next.right = val;
    }
    onUpdate(next);
  };

  return (
    <Section>
      <SectionHeader title="PAPER PADDING" tail="MM" />
      <p className="mb-2 font-ui text-[10px] leading-snug text-ink-400">
        Kotak konten untuk merapikan layout. Posisi cetak tetap memakai koordinat dari tepi kertas.
      </p>
      <CheckBox checked={linkHorizontal} onChecked={setLinkHorizontal} label="Samakan kiri & kanan" aria-label="Samakan padding kiri dan kanan" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        {SIDES.map(({ key, label, inline }) => (
          <Field
            key={key}
            label={label}
            inlineLabel={inline}
            type="number"
            min={0}
            step={0.5}
            value={padding[key] === 0 ? '' : padding[key]}
            suffix="mm"
            onChange={(e) => patch(key, e.target.value)}
            onBlur={(e) => {
              if (e.target.value === '') patch(key, '0');
            }}
            aria-label={`Padding ${label} (mm)`}
          />
        ))}
      </div>
    </Section>
  );
};
