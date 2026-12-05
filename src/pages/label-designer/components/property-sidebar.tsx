import { PanelRightClose } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { LabelElement, ElementType, LabelTemplate, PaginationConfig, PaperPaddingMm, TagItem } from '../types';
import { PaperAlignH } from '../utils/paper-layout';
import { IconButton, Tabs, Tag } from '../ui';
import { SectionText } from './property-sections/section-text';
import { SectionBarcode } from './property-sections/section-barcode';
import { SectionImage } from './property-sections/section-image';
import { SectionLine } from './property-sections/section-line';
import { SectionShape } from './property-sections/section-shape';
import { SectionTable } from './property-sections/section-table';
import { SectionBand } from './property-sections/section-band';
import { SectionPosition } from './property-sections/section-position';
import { SectionDataSource } from './property-sections/section-data-source';
import { PropertyFooter } from './property-sections/property-footer';
import { SectionPrintRegion } from './property-sections/section-print-region';
import { SectionDocumentPagination } from './property-sections/section-document-pagination';
import { SectionDocumentPaperPadding } from './property-sections/section-document-paper-padding';
import { Icon } from './icons';
import { PAGINATION_TAGS } from '../constants';
import { paginationActive } from '../utils';

interface PropertySidebarProps {
  template: LabelTemplate;
  selectedElement: LabelElement | null;
  selectedIds?: string[];
  selectedCount?: number;
  canvasWidthMm?: number;
  tags?: TagItem[];
  onUpdateTemplatePagination: (pagination: PaginationConfig) => void;
  onUpdateTemplatePaperPadding: (padding: PaperPaddingMm) => void;
  onAlignToPaperH: (action: PaperAlignH) => void;
  onUpdateSelectedElement: (updates: Partial<LabelElement>) => void;
  onDeleteSelected: () => void;
  onToggleLock?: () => void;
  onDuplicate?: () => void;
  onClose?: () => void;
  onMinimize?: () => void;
}

type PanelTab = 'attributes' | 'data';

const TYPE_LABEL: Record<ElementType, string> = {
  text: 'TEXT',
  barcode: 'BARCODE',
  line: 'LINE',
  shape: 'SHAPE',
  image: 'IMAGE',
  table: 'TABLE',
  band: 'BAND',
};

const TABS = [
  { value: 'attributes' as const, label: 'Atribut' },
  { value: 'data' as const, label: 'Sumber data' },
];

export const PropertySidebar: React.FC<PropertySidebarProps> = ({
  template,
  selectedElement,
  selectedIds = [],
  selectedCount = 0,
  canvasWidthMm,
  tags = [],
  onUpdateTemplatePagination,
  onUpdateTemplatePaperPadding,
  onAlignToPaperH,
  onUpdateSelectedElement,
  onDeleteSelected,
  onToggleLock,
  onDuplicate,
  onClose,
  onMinimize,
}) => {
  const [tab, setTab] = useState<PanelTab>('attributes');

  useEffect(() => {
    setTab('attributes');
  }, [selectedElement?.id]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedElements = useMemo(() => template.elements.filter((el) => selectedIdSet.has(el.id)), [template.elements, selectedIdSet]);

  const mergeTags = useMemo(() => (paginationActive(template) ? [...tags, ...PAGINATION_TAGS] : tags), [tags, template]);

  return (
    <aside
      id="property-panel"
      className="flex h-full max-h-full min-h-0 w-84 flex-col overflow-hidden border-l border-ink-200 bg-ink-0 max-xl:shadow-e3"
      aria-label="Panel properti elemen"
    >
      <div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-ink-200 px-4">
        <h2 className="font-ui text-[11px] font-bold uppercase leading-none tracking-[1.5px] text-ink-500">PROPERTIES</h2>
        <div className="flex items-center gap-1">
          {selectedCount > 1 && (
            <Tag tone="neutral" size="sm">
              {selectedCount} dipilih
            </Tag>
          )}
          {selectedElement && (
            <Tag tone="brand" size="sm" className="uppercase">
              {TYPE_LABEL[selectedElement.type]}
            </Tag>
          )}
          {onMinimize && (
            <IconButton size="xs" label="Sembunyikan panel properti" onClick={onMinimize} className="ml-1 max-xl:hidden">
              <PanelRightClose size={13} strokeWidth={2} className="text-ink-500" aria-hidden />
            </IconButton>
          )}
          {onClose && (
            <IconButton size="xs" label="Tutup panel properti" onClick={onClose} className="ml-1 xl:hidden">
              <Icon name="close" size={13} />
            </IconButton>
          )}
        </div>
      </div>

      {selectedElement ? (
        <>
          <Tabs items={TABS} value={tab} onChange={setTab} ariaLabel="Bagian properti" />

          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {tab === 'attributes' ? (
              <>
                {selectedCount > 1 && (
                  <div className="border-b border-ink-200 bg-ink-25 px-4 py-2">
                    <p className="font-ui text-[10px] leading-snug text-ink-500">
                      Multi-select aktif. Perubahan atribut (termasuk region cetak) diterapkan ke semua elemen terpilih; panel menampilkan nilai
                      elemen terakhir yang dipilih.
                    </p>
                  </div>
                )}
                <SectionText element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionBarcode element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionImage element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionLine element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionShape element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionBand element={selectedElement} onUpdate={onUpdateSelectedElement} canvasWidthMm={canvasWidthMm} tags={tags} />
                <SectionTable
                  element={selectedElement}
                  onUpdate={onUpdateSelectedElement}
                  canvasWidthMm={canvasWidthMm}
                  paperPaddingMm={template.paper_padding_mm}
                  tags={tags}
                />
                <SectionPrintRegion
                  element={selectedElement}
                  selectedElements={selectedElements}
                  onUpdate={onUpdateSelectedElement}
                  canvasWidthMm={canvasWidthMm}
                  tags={tags}
                />
                <SectionPosition
                  element={selectedElement}
                  onUpdate={onUpdateSelectedElement}
                  canvasWidthMm={canvasWidthMm}
                  paperPaddingMm={template.paper_padding_mm}
                  onAlignToPaperH={onAlignToPaperH}
                  selectedCount={selectedCount}
                  tags={tags}
                />
              </>
            ) : (
              <SectionDataSource
                element={selectedElement}
                onUpdate={onUpdateSelectedElement}
                canvasWidthMm={canvasWidthMm}
                tags={mergeTags}
                showPaginationTokenHint={paginationActive(template)}
              />
            )}
          </div>

          <PropertyFooter
            element={selectedElement}
            selectedCount={selectedCount}
            onDelete={onDeleteSelected}
            onToggleLock={onToggleLock}
            onDuplicate={onDuplicate}
          />
        </>
      ) : (
        <div className="scroll-thin flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
          <SectionDocumentPaperPadding template={template} onUpdate={onUpdateTemplatePaperPadding} />
          <SectionDocumentPagination template={template} onUpdate={onUpdateTemplatePagination} />
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-card border border-ink-200 bg-ink-25 text-ink-300">
              <Icon name="pointer" size={18} />
            </span>
            <p className="font-ui text-[11px] leading-relaxed text-ink-400">
              Klik elemen, atau drag kotak di kanvas kosong untuk memilih banyak sekaligus.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
};
