import React from 'react';
import { ElementSectionProps } from './types';
import { PaperPaddingMm, TableColumn, CellShape, TextAlign, TextValign } from '../../types';
import { xForPaperAlignH } from '../../utils/paper-layout';
import { Button, CheckBox, Field, FieldSelect, FieldRow, Section, SectionHeader, Segmented } from '../../ui';
import { Icon } from '../icons';

const round1 = (n: number) => Math.round(n * 10) / 10;

const FONT_OPTIONS = [
  { value: 'Tahoma', label: 'Tahoma' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Arial', label: 'Arial' },
  { value: 'Courier New', label: 'Courier New' },
];

const ALIGN_OPTIONS: { value: TextAlign; label: React.ReactNode; title: string }[] = [
  { value: 'left', label: <Icon name="alignLeft" size={13} />, title: 'Rata kiri' },
  { value: 'center', label: <Icon name="alignCenter" size={13} />, title: 'Rata tengah' },
  { value: 'right', label: <Icon name="alignRight" size={13} />, title: 'Rata kanan' },
];

const VALIGN_OPTIONS: { value: TextValign; label: React.ReactNode; title: string }[] = [
  { value: 'top', label: <Icon name="alignTop" size={13} />, title: 'Atas' },
  { value: 'middle', label: <Icon name="alignMiddle" size={13} />, title: 'Tengah' },
  { value: 'bottom', label: <Icon name="alignBottom" size={13} />, title: 'Bawah' },
];

const CELL_SHAPE_OPTIONS: { value: CellShape | 'text'; label: string }[] = [
  { value: 'text', label: 'Teks' },
  { value: 'box', label: 'Kotak' },
  { value: 'circle', label: 'Lingkaran' },
];

const pad2 = (n: number) => String(n).padStart(2, '0');

type SectionTableProps = ElementSectionProps & { paperPaddingMm?: PaperPaddingMm };

export const SectionTable: React.FC<SectionTableProps> = ({ element, onUpdate, canvasWidthMm, paperPaddingMm }) => {
  if (element.type !== 'table') return null;

  const columns: TableColumn[] = element.columns || [];
  const showHeader = element.showHeader !== false;
  const fullBorder = Boolean(element.fullBorder);
  const tableWidth = Number(element.width) || 74;
  const canvasWidth = canvasWidthMm || 80;

  const widthForPosition = (pos: TextAlign, w: number) =>
    round1(xForPaperAlignH(pos === 'center' ? 'center' : pos === 'right' ? 'right' : 'left', canvasWidth, paperPaddingMm, w));

  const handleHorizontalPosition = (pos: TextAlign) => onUpdate({ x: widthForPosition(pos, tableWidth), align: pos });

  const handleTableWidth = (value: number) => {
    const w = Math.max(5, value);
    const updates: Partial<typeof element> = { width: w };
    if (element.align) updates.x = widthForPosition(element.align, w);
    onUpdate(updates);
  };

  const handleAddColumn = () => {
    const newCol: TableColumn = {
      title: `Kolom ${columns.length + 1}`,
      key: `col_${columns.length + 1}`,
      width: 20,
      align: 'left',
    };
    onUpdate({ columns: [...columns, newCol] });
  };

  const handleUpdateColumn = (index: number, updates: Partial<TableColumn>) => {
    const next = [...columns];
    next[index] = { ...next[index], ...updates };
    onUpdate({ columns: next });
  };

  const handleDeleteColumn = (index: number) => {
    if (columns.length <= 1) return;
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  return (
    <>
      <Section>
        <SectionHeader title="TEKS" tail="OPEN SANS" />
        <div className="flex w-full gap-2">
          <FieldSelect
            className="min-w-0 flex-1"
            inlineLabel="FONT"
            value={element.fontFamily || 'Tahoma'}
            onChange={(value) => onUpdate({ fontFamily: value })}
            options={FONT_OPTIONS}
            aria-label="Jenis font tabel"
          />
          <Field
            className="w-20 shrink-0"
            inlineLabel="SIZE"
            type="number"
            min={6}
            max={24}
            step={1}
            value={element.fontSize ?? 9}
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ fontSize: val === '' ? undefined : Number(val) });
            }}
            aria-label="Ukuran font tabel"
          />
        </div>
        <Segmented
          label="ALIGN HEADER"
          grow
          options={ALIGN_OPTIONS}
          value={element.headerAlign || 'left'}
          onChange={(pos) => onUpdate({ headerAlign: pos })}
        />
      </Section>

      <Section>
        <SectionHeader title="TABEL" tail={`${columns.length} KOLOM`} />
        <FieldRow label="Baris header">
          <div className="flex justify-end">
            <CheckBox checked={showHeader} onChecked={(checked) => onUpdate({ showHeader: checked })} aria-label="Tampilkan baris header" />
          </div>
        </FieldRow>
        <FieldRow label="Garis sel" labelWidth={80}>
          <Segmented
            grow
            ariaLabel="Mode garis sel"
            value={fullBorder ? 'full' : 'lines'}
            onChange={(value) => onUpdate({ fullBorder: value === 'full' })}
            options={[
              { value: 'full', label: 'Penuh' },
              { value: 'lines', label: 'Garis' },
            ]}
          />
        </FieldRow>
        <div className="flex w-full gap-2">
          <Field
            className="min-w-0 flex-1"
            inlineLabel="LEBAR"
            type="number"
            min={5}
            step={1}
            value={element.width ?? ''}
            placeholder="Auto"
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              if (val === '') return;
              handleTableWidth(Number(val));
            }}
            aria-label="Lebar area tabel (mm)"
          />
          <Field
            className="w-24 shrink-0"
            inlineLabel="BARIS"
            type="number"
            min={3}
            max={20}
            step={0.5}
            value={element.rowHeight ?? 5.5}
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ rowHeight: val === '' ? undefined : Number(val) });
            }}
            aria-label="Tinggi baris tabel (mm)"
          />
        </div>
        <div className="flex w-full items-end gap-2">
          <Field
            className="min-w-0 flex-1"
            inlineLabel="PADDING"
            type="number"
            min={0}
            max={10}
            step={0.2}
            value={element.cellPadding ?? 1.0}
            suffix="mm"
            onChange={(e) => {
              const val = e.target.value;
              onUpdate({ cellPadding: val === '' ? undefined : Number(val) });
            }}
            aria-label="Padding sel tabel (mm)"
          />
          <Segmented label="POSISI" grow options={ALIGN_OPTIONS} value={element.align || 'left'} onChange={handleHorizontalPosition} />
        </div>
      </Section>

      <Section>
        <SectionHeader
          title="KOLOM"
          tail={pad2(columns.length)}
          action={
            <Button size="sm" variant="outline" onClick={handleAddColumn} className="ml-2 h-5.5 gap-1 px-2 text-[11px]">
              <Icon name="plus" size={10} />
              <span>Tambah</span>
            </Button>
          }
        />
        <div className="scroll-thin flex max-h-80 w-full flex-col gap-1 overflow-y-auto">
          {columns.map((col, idx) => {
            const colAlign = col.align || 'left';
            return (
              <div key={`col-${idx}`} className="flex w-full flex-col gap-2 rounded-control px-1.5 py-2 hover:bg-ink-25">
                <div className="flex w-full items-center gap-2">
                  <span className="w-5 shrink-0 font-num text-[10px] leading-none text-ink-400">{pad2(idx + 1)}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-px">
                    <input
                      type="text"
                      value={col.title}
                      onChange={(e) => handleUpdateColumn(idx, { title: e.target.value })}
                      aria-label={`Judul kolom ${idx + 1}`}
                      placeholder="Nama kolom"
                      className="min-w-0 bg-transparent font-ui text-[12px] font-semibold text-ink-800 outline-none placeholder:text-ink-400"
                    />
                    <input
                      type="text"
                      value={col.key}
                      onChange={(e) => handleUpdateColumn(idx, { key: e.target.value })}
                      aria-label={`Key kolom ${idx + 1}`}
                      placeholder="field_key"
                      className="min-w-0 bg-transparent font-code text-[10px] text-ink-400 outline-none placeholder:text-ink-300"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={col.width ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleUpdateColumn(idx, { width: val === '' ? undefined : Number(val) });
                    }}
                    aria-label={`Lebar kolom ${idx + 1} (mm)`}
                    placeholder="auto"
                    className="w-12 shrink-0 bg-transparent text-right font-num text-[10px] text-ink-500 outline-none placeholder:text-ink-300"
                  />
                  <span className="shrink-0 text-ink-300" aria-hidden="true">
                    <Icon name="grip" size={12} />
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteColumn(idx)}
                    disabled={columns.length <= 1}
                    aria-label={`Hapus kolom ${idx + 1}`}
                    title="Hapus kolom ini"
                    className="shrink-0 rounded-[3px] text-ink-300 outline-none transition-colors hover:text-danger-500 focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:text-ink-200"
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
                <div className="flex w-full min-w-0 flex-col gap-1.5 pl-7">
                  <div className="flex w-full min-w-0 gap-1.5">
                    <span className="w-9 shrink-0 font-ui text-[10px] font-semibold leading-none text-ink-400">DATA</span>
                    <Segmented
                      grow
                      ariaLabel={`Align data kolom ${idx + 1}`}
                      value={colAlign}
                      onChange={(pos) => handleUpdateColumn(idx, { align: pos })}
                      options={ALIGN_OPTIONS}
                    />
                    <Segmented
                      grow
                      ariaLabel={`Posisi vertikal data kolom ${idx + 1}`}
                      value={col.valign || 'middle'}
                      onChange={(pos) => handleUpdateColumn(idx, { valign: pos })}
                      options={VALIGN_OPTIONS}
                    />
                  </div>
                  <div className="flex w-full min-w-0 gap-1.5">
                    <span className="w-9 shrink-0 font-ui text-[10px] font-semibold leading-none text-ink-400">HEAD</span>
                    <Segmented
                      grow
                      ariaLabel={`Align header kolom ${idx + 1}`}
                      value={col.headerAlign || element.headerAlign || colAlign}
                      onChange={(pos) => handleUpdateColumn(idx, { headerAlign: pos })}
                      options={ALIGN_OPTIONS}
                    />
                    <Segmented
                      grow
                      ariaLabel={`Posisi vertikal header kolom ${idx + 1}`}
                      value={col.headerValign || 'middle'}
                      onChange={(pos) => handleUpdateColumn(idx, { headerValign: pos })}
                      options={VALIGN_OPTIONS}
                    />
                  </div>
                  <div className="flex w-full min-w-0 gap-1.5">
                    <span className="w-9 shrink-0 font-ui text-[10px] font-semibold leading-none text-ink-400">SEL</span>
                    <Segmented
                      grow
                      ariaLabel={`Bentuk sel kolom ${idx + 1}`}
                      value={col.cellShape || 'text'}
                      onChange={(value) => handleUpdateColumn(idx, { cellShape: value === 'text' ? undefined : value })}
                      options={CELL_SHAPE_OPTIONS}
                    />
                  </div>
                  {col.cellShape ? (
                    <>
                      <div className="flex w-full min-w-0 flex-col gap-1.5 pl-9">
                        <div className="flex w-full min-w-0 gap-2">
                          <Field
                            className="min-w-0 flex-1"
                            inlineLabel="L"
                            type="number"
                            min={0}
                            step={0.5}
                            value={col.cellShapeWidth ?? ''}
                            placeholder="auto"
                            suffix="mm"
                            onChange={(e) =>
                              handleUpdateColumn(idx, {
                                cellShapeWidth: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            aria-label={`Lebar bentuk sel kolom ${idx + 1} (mm)`}
                          />
                          <Field
                            className="min-w-0 flex-1"
                            inlineLabel="T"
                            type="number"
                            min={0}
                            step={0.5}
                            value={col.cellShapeHeight ?? ''}
                            placeholder="auto"
                            suffix="mm"
                            onChange={(e) =>
                              handleUpdateColumn(idx, {
                                cellShapeHeight: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            aria-label={`Tinggi bentuk sel kolom ${idx + 1} (mm)`}
                          />
                        </div>
                        <p className="font-ui text-[10px] leading-snug text-ink-400">
                          Kosongkan keduanya untuk otomatis (ikut tinggi baris). Isi hanya lebar atau hanya tinggi → bentuk persegi. Isi keduanya →
                          persegi panjang.
                        </p>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
};
