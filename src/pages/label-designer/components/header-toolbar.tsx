import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PAPER_SIZE_OPTIONS } from '../constants';
import { SavedLayout } from '../types';
import { Button, CheckBox, FieldSelect, IconButton, Tag, type SelectOption } from '../ui';
import { DocumentMenu } from './document-menu';
import { Icon, IconText } from './icons';
import { DesignerThemeToggle } from './designer-theme-toggle';
import { SavedLayoutsDropdown } from './saved-layouts-dropdown';
interface HeaderToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  templateName: string;
  widthMm: number;
  heightMm: number;
  autoHeight?: boolean;
  onUpdateDimensions: (updates: { width_mm?: number; height_mm?: number; auto_height?: boolean; auto_cut?: boolean }) => void;
  snapGrid: boolean;
  onChangeSnapGrid: (snap: boolean) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onUploadJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetTemplate: () => void;
  onExportJSON: () => void;
  onUpdateTemplateName: (name: string) => void;
  onOpenPreview: () => void;
  trayOnline?: boolean;
  trayPort?: number;
  trayVersion?: string;
  trayLoading?: boolean;
  onRefreshTray?: () => void;
  onOpenGdiPreview?: () => void;
  savedLayouts: SavedLayout[];
  activeLayoutId: string;
  onUploadLayoutImportJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenLayout: (id: string) => void;
  onDeleteLayout: (id: string) => void;
  onNewLayoutClick: () => void;
  layoutImportFileInputRef: React.RefObject<HTMLInputElement>;
  toolboxOpen: boolean;
  propertyOpen: boolean;
  layersOpen: boolean;
  layersToggleDisabled?: boolean;
  onToggleToolbox: () => void;
  onToggleProperty: () => void;
  onToggleLayers: () => void;
  onOpenMcpChannel?: () => void;
}

const DIVIDER_CLASS = 'h-5 w-px shrink-0 bg-ink-200';

export const HeaderToolbar: React.FC<HeaderToolbarProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  templateName,
  widthMm,
  heightMm,
  autoHeight,
  onUpdateDimensions,
  snapGrid,
  onChangeSnapGrid,
  fileInputRef,
  onUploadJSON,
  onResetTemplate,
  onExportJSON,
  onUpdateTemplateName,
  onOpenPreview,
  trayOnline = false,
  trayPort,
  trayVersion,
  trayLoading = false,
  onRefreshTray,
  onOpenGdiPreview,
  savedLayouts,
  activeLayoutId,
  onUploadLayoutImportJSON,
  onOpenLayout,
  onDeleteLayout,
  onNewLayoutClick,
  layoutImportFileInputRef,
  toolboxOpen,
  propertyOpen,
  layersOpen,
  layersToggleDisabled = false,
  onToggleToolbox,
  onToggleProperty,
  onToggleLayers,
  onOpenMcpChannel,
}) => {
  const [documentNameDraft, setDocumentNameDraft] = useState(templateName);

  useEffect(() => {
    setDocumentNameDraft(templateName);
  }, [templateName]);

  const activePaperPreset =
    PAPER_SIZE_OPTIONS.find((opt) => opt.width_mm === widthMm && (opt.auto_height ? !!autoHeight : !autoHeight && opt.height_mm === heightMm)) ??
    null;

  const paperOptions: SelectOption[] = PAPER_SIZE_OPTIONS.map((opt) => ({ value: opt.id, label: opt.label }));

  const handlePaperPresetChange = (id: string) => {
    const preset = PAPER_SIZE_OPTIONS.find((opt) => opt.id === id);
    if (!preset) return;
    onUpdateDimensions({
      width_mm: preset.width_mm,
      height_mm: preset.height_mm,
      auto_height: preset.auto_height,
      auto_cut: preset.auto_height,
    });
  };

  return (
    <header className="relative z-50 shrink-0">
      <input
        type="file"
        ref={layoutImportFileInputRef}
        onChange={onUploadLayoutImportJSON}
        accept=".json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="flex h-14 items-center gap-3 overflow-visible border-b border-ink-200 bg-ink-0 px-4">
        <div className="flex shrink-0 items-center gap-1">
          <IconButton
            size="sm"
            label="Tampilkan atau sembunyikan toolbox elemen"
            active={toolboxOpen}
            onClick={onToggleToolbox}
            aria-expanded={toolboxOpen}
            aria-controls="toolbox-panel"
          >
            <Icon name="panelLeft" size={14} />
          </IconButton>
          <IconButton
            size="sm"
            label="Tampilkan atau sembunyikan panel layer"
            active={layersOpen}
            disabled={layersToggleDisabled}
            onClick={onToggleLayers}
            aria-expanded={layersOpen}
            aria-controls="layers-panel"
            className="hidden xl:inline-flex"
          >
            <Icon name="layers" size={14} />
          </IconButton>
          <IconButton
            size="sm"
            label="Tampilkan atau sembunyikan panel properti"
            active={propertyOpen}
            onClick={onToggleProperty}
            aria-expanded={propertyOpen}
            aria-controls="property-panel"
          >
            <Icon name="panelRight" size={14} />
          </IconButton>
          <div className={DIVIDER_CLASS} />
          <div className="flex items-center gap-2">
            <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-control bg-brand-900 font-ui text-[14px] font-bold leading-none text-ink-0">
              K
            </span>
            <span className="font-ui text-[13px] font-bold tracking-[0.64px] text-brand-900">KNITTO</span>
            <div className="h-4 w-px bg-ink-200" />
            <span className="hidden font-ui text-[13px] text-ink-600 sm:inline">Print Layout Designer</span>
          </div>
          <div className={DIVIDER_CLASS} />
          <IconButton size="sm" label="Undo perubahan (Ctrl + Z)" onClick={onUndo} disabled={!canUndo}>
            <Icon name="undo" size={14} />
          </IconButton>
          <IconButton size="sm" label="Redo perubahan (Ctrl + Y)" onClick={onRedo} disabled={!canRedo}>
            <Icon name="redo" size={14} />
          </IconButton>
        </div>

        <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 md:flex">
          <input
            type="text"
            value={documentNameDraft}
            onChange={(e) => setDocumentNameDraft(e.target.value)}
            onBlur={() => onUpdateTemplateName(documentNameDraft)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            aria-label="Nama dokumen"
            title="Nama dokumen layout"
            className="max-w-60 min-w-0 truncate rounded-control border border-transparent bg-transparent px-2 py-1 text-center font-ui text-[13px] font-semibold text-ink-800 outline-none transition-colors hover:border-ink-200 focus:border-brand-400 focus:bg-ink-0 focus:ring-1 focus:ring-brand-400"
          />
          <Tag tone="neutral" size="sm">
            Draft
          </Tag>
          <span className="hidden shrink-0 font-ui text-[11px] text-ink-400 lg:inline">· tersimpan otomatis</span>
        </div>
        <div className="min-w-0 flex-1 md:hidden" />

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onRefreshTray}
            disabled={!onRefreshTray || trayLoading}
            title={
              trayOnline
                ? `Print Tray online (port ${trayPort ?? '—'}${trayVersion ? `, v${trayVersion}` : ''}). Klik untuk refresh.`
                : 'Print Tray offline — install/jalankan GO Knitto Print Tray di PC ini (port 8367). Klik untuk coba lagi.'
            }
            className="flex h-8 max-w-[11rem] items-center gap-1.5 rounded-control border border-ink-300 bg-ink-0 px-2 font-ui text-[11px] text-ink-700 transition hover:border-ink-400 disabled:opacity-60"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${trayOnline ? 'bg-success-500' : 'bg-ink-300'}`} aria-hidden />
            <span className="truncate">{trayOnline ? `Tray :${trayPort ?? 8367}` : 'Tray offline'}</span>
          </button>
          {trayOnline && onOpenGdiPreview && (
            <Button variant="outline" onClick={onOpenGdiPreview} title="Preview render GDI via Print Tray">
              <IconText>
                <Icon name="eye" size={14} />
                <span className="hidden lg:inline">Preview GDI</span>
              </IconText>
            </Button>
          )}
          <Button variant="outline" onClick={onOpenPreview} title="Preview ukuran aktual 1:1">
            <IconText>
              <Icon name="eye" size={14} />
              <span className="hidden lg:inline">Preview 1:1</span>
            </IconText>
          </Button>
          {onOpenMcpChannel ? (
            <Button variant="outline" onClick={onOpenMcpChannel} title="Salin UUID channel ke .cursor/mcp.json (header X-Channel)">
              <IconText>
                <Icon name="copy" size={14} />
                <span className="hidden lg:inline">Channel MCP</span>
              </IconText>
            </Button>
          ) : null}
          <Link
            to="/docs"
            title="Panduan fitur & MCP"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control border border-ink-200 bg-ink-0 px-2.5 font-ui text-[12px] font-semibold text-ink-700 shadow-e1 transition hover:border-ink-300 hover:bg-ink-25"
          >
            <Icon name="book" size={14} />
            <span className="hidden lg:inline">Docs</span>
          </Link>
          <DesignerThemeToggle className="relative z-30 shrink-0" />
        </div>
      </div>

      <div className="scroll-thin flex h-12 items-center gap-2 overflow-x-auto border-b border-ink-200 bg-ink-25 px-4">
        <FieldSelect
          size="md"
          className="w-40 shrink-0"
          inlineLabel="PAPER"
          value={activePaperPreset?.id ?? ''}
          onChange={handlePaperPresetChange}
          options={paperOptions}
          placeholder="Custom"
          aria-label="Preset ukuran kertas"
          title="Preset ukuran kertas (atur ukuran, tinggi auto, dan auto-cut)"
        />

        <div
          className="flex h-7.5 shrink-0 items-center gap-1.5 rounded-control border border-ink-300 bg-ink-0 px-2.5 focus-within:border-brand-400 focus-within:ring-1 focus-within:ring-brand-400"
          title="Ukuran kertas (mm)"
        >
          <span className="shrink-0 font-ui text-[10px] font-bold uppercase leading-none tracking-[0.8px] text-ink-400">SIZE</span>
          <input
            type="number"
            value={widthMm ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onUpdateDimensions({ width_mm: val === '' ? undefined : Number(val) });
            }}
            onBlur={() => {
              if (!widthMm || Number(widthMm) < 1) onUpdateDimensions({ width_mm: 80 });
            }}
            aria-label="Lebar kertas (mm)"
            className="w-9 bg-transparent text-center font-num text-[11px] leading-none text-ink-800 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 font-num text-[10px] leading-none text-ink-400">×</span>
          <input
            type="number"
            value={heightMm ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onUpdateDimensions({ height_mm: val === '' ? undefined : Number(val) });
            }}
            onBlur={() => {
              if (!heightMm || Number(heightMm) < 1) onUpdateDimensions({ height_mm: 30 });
            }}
            aria-label="Tinggi kertas (mm)"
            className="w-9 bg-transparent text-center font-num text-[11px] leading-none text-ink-800 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 font-num text-[10px] leading-none text-ink-400">mm</span>
        </div>

        <SavedLayoutsDropdown
          className="w-44 shrink-0"
          layouts={savedLayouts}
          activeLayoutId={activeLayoutId}
          onOpenLayout={onOpenLayout}
          onDeleteLayout={onDeleteLayout}
          onImportClick={() => layoutImportFileInputRef.current?.click()}
        />

        <Button variant="outline" size="sm" onClick={onNewLayoutClick} title="Buat layout baru (layout aktif tetap tersimpan)">
          <IconText>
            <Icon name="plus" size={14} />
            <span className="hidden lg:inline">Layout baru</span>
          </IconText>
        </Button>

        <DocumentMenu onUploadJSON={onUploadJSON} fileInputRef={fileInputRef} />

        <Button variant="destructive" size="sm" onClick={onResetTemplate} title="Kosongkan elemen pada layout aktif">
          <IconText>
            <Icon name="reset" size={14} className="text-danger-500" />
            <span className="hidden lg:inline">Kosongkan</span>
          </IconText>
        </Button>

        <Button variant="primary" size="sm" onClick={onExportJSON} title="Export template sebagai file JSON">
          <IconText>
            <Icon name="download" size={14} />
            <span className="hidden lg:inline">Export JSON</span>
          </IconText>
        </Button>

        <div className={DIVIDER_CLASS} />

        <div className="min-w-2 flex-1" />

        <CheckBox
          className="shrink-0"
          checked={!!autoHeight}
          onChecked={(checked) => onUpdateDimensions({ auto_height: checked, auto_cut: checked })}
          label="Auto-height"
          hint="Tinggi kertas mengikuti isi secara otomatis: kanvas memanjang sampai elemen terbawah (+2 mm), lalu kertas dipotong di akhir dokumen. Cocok untuk struk kasir yang panjangnya bervariasi."
          aria-label="Aktifkan auto-height untuk struk kasir"
        />
        <CheckBox
          className="shrink-0"
          checked={snapGrid}
          onChecked={onChangeSnapGrid}
          label="Snap"
          hint="Menempelkan posisi dan ukuran elemen ke kelipatan 0,5 mm saat digeser atau di-resize, supaya susunan rapi dan presisi saat dicetak."
          aria-label="Aktifkan snap grid"
        />
        <span className="shrink-0 font-num text-[11px] text-ink-400">0.5 mm</span>
      </div>
    </header>
  );
};
