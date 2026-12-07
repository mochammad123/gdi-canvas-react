import React, { useMemo } from 'react';
import { LabelTemplate, PaginationConfig } from '../../types';
import { CheckBox, FieldSelect, Section, SectionHeader } from '../../ui';
import { isA4Template } from '../../utils/pagination';

type Props = {
  template: LabelTemplate;
  onUpdate: (pagination: PaginationConfig) => void;
};

export const SectionDocumentPagination: React.FC<Props> = ({ template, onUpdate }) => {
  const pagination = template.pagination ?? {};

  const flowOptions = useMemo(
    () =>
      template.elements
        .filter((el) => el.type === 'table' || el.type === 'band')
        .map((el) => ({
          value: el.id,
          label: `${el.id} (${el.type === 'band' ? 'band' : 'table'}, y=${el.y}mm)`,
        })),
    [template.elements]
  );

  const bandFlowWarning = useMemo(() => {
    if (!pagination.enabled) return null;
    const targetId = pagination.tableElementId?.trim();
    const band = targetId
      ? template.elements.find((el) => el.id === targetId && el.type === 'band')
      : template.elements.find((el) => el.type === 'band');
    if (!band) return null;
    const children = template.elements.filter(
      (el) => el.id !== band.id && (el.bandId === band.id || (el.y >= band.y && el.y < (band.height || 8) + band.y))
    );
    const tables = children.filter((el) => el.type === 'table');
    if (tables.length !== 1) {
      return 'Band flow membutuhkan tepat satu tabel detail di dalam band (mis. dataKey penawaran).';
    }
  }, [pagination.enabled, pagination.tableElementId, template.elements]);

  if (!isA4Template(template)) return null;

  return (
    <Section>
      <SectionHeader title="PAGINATION" tail="A4" />
      <CheckBox
        checked={!!pagination.enabled}
        onChecked={(checked) => onUpdate({ ...pagination, enabled: checked })}
        label="Multi-halaman"
        aria-label="Aktifkan pagination A4"
      />
      {pagination.enabled && (
        <>
          <FieldSelect
            inlineLabel="FLOW"
            value={pagination.tableElementId ?? (flowOptions.length === 1 ? flowOptions[0].value : '')}
            onChange={(value) => onUpdate({ ...pagination, enabled: true, tableElementId: value || undefined })}
            options={flowOptions}
            placeholder="Pilih tabel atau band"
            aria-label="Elemen flow yang dipaginasi"
          />
          {bandFlowWarning ? (
            <p className="text-xs text-amber-700" role="status">
              {bandFlowWarning}
            </p>
          ) : null}
          <CheckBox
            checked={pagination.repeatTableHeader !== false}
            onChecked={(checked) => onUpdate({ ...pagination, enabled: true, repeatTableHeader: checked })}
            label="Ulangi header kolom tiap halaman"
            aria-label="Ulangi header kolom"
          />
        </>
      )}
    </Section>
  );
};
