import clsx from 'clsx';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLabelDesigner } from './hooks/use-label-designer';
import { AppDialogProvider, useAppDialog } from './hooks/use-app-dialog';
import { usePrintTray } from './hooks/use-print-tray';
import { buildDummyDocument, isA4Template, sanitizeTemplate, slugifyTemplateFilename } from './utils';
import { fetchPrinters, previewWithTray, printWithTray } from '../../lib/print-tray-client';
import { GdiPreviewModal } from './components/gdi-preview-modal';
import { AnimatedSidebarBackdrop, AnimatedSidebarSlot } from './components/animated-sidebar-slot';
import { HeaderToolbar } from './components/header-toolbar';
import { LayersPanel } from './components/layers-panel';
import { ToolboxSidebar } from './components/toolbox-sidebar';
import { CanvasArea } from './components/canvas-area';
import { PropertySidebar } from './components/property-sidebar';
import { ContextMenu } from './components/context-menu';
import { PreviewModal } from './components/preview-modal';
import { ExportJsonDialog } from './components/export-json-dialog';
import { NewLayoutDialog } from './components/new-layout-dialog';
import { AgentChannelMcpPanel } from './components/agent-channel-mcp-panel';
import { APP_VERSION, StatusBar, statusDocumentLabel } from './components/status-bar';

const DESKTOP_QUERY = '(min-width: 1280px)';
const LAYERS_PANEL_WIDTH_PX = 260;

const TRANSITION = 'transition-[width] duration-200 ease-out motion-reduce:transition-none';

const LabelDesignerPage: React.FC = () => {
  const { state, func, refs } = useLabelDesigner();
  const { confirm, alert } = useAppDialog();
  const printTray = usePrintTray(true);
  const [gdiPreviewOpen, setGdiPreviewOpen] = useState(false);
  const [gdiPages, setGdiPages] = useState<string[]>([]);
  const [gdiLoading, setGdiLoading] = useState(false);
  const [gdiError, setGdiError] = useState<string | null>(null);
  const [gdiPrinters, setGdiPrinters] = useState<string[]>([]);
  const [gdiDefaultPrinter, setGdiDefaultPrinter] = useState('');
  const [gdiPrintersLoading, setGdiPrintersLoading] = useState(false);
  const [gdiSelectedPrinter, setGdiSelectedPrinter] = useState('');
  const [gdiPrinting, setGdiPrinting] = useState(false);
  const hasLockedInSelection = state.template.elements.some((el) => state.selectedIds.includes(el.id) && el.locked);
  const [toolboxOpen, setToolboxOpen] = useState(() => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches);
  const [propertyOpen, setPropertyOpen] = useState(() => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches);
  const [layersOpen, setLayersOpen] = useState(false);
  const prevElementCountRef = useRef<number | null>(null);
  const canvasElementCount = state.template.elements.length;
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [mcpChannelPanelOpen, setMcpChannelPanelOpen] = useState(false);
  const openMcpChannelPanel = useCallback(() => setMcpChannelPanelOpen(true), []);

  const buildTrayPayload = useCallback((): import('../../lib/print-tray-client').TrayPrintPayload => {
    const tpl = sanitizeTemplate(state.template);
    const receiptMode = !!tpl.auto_height && !isA4Template(tpl);
    return {
      template_name: slugifyTemplateFilename(tpl.name),
      template_json: tpl,
      mode: receiptMode ? ('receipt' as const) : ('label' as const),
      data: [buildDummyDocument(tpl) as Record<string, unknown>],
    };
  }, [state.template]);

  const handleOpenGdiPreview = useCallback(async () => {
    if (!printTray.trayOnline) {
      await alert({
        title: 'Print Tray offline',
        message: 'Jalankan GO Knitto Print Tray di PC ini (localhost:8367) lalu klik indikator Tray untuk refresh.',
      });
      return;
    }
    setGdiPreviewOpen(true);
    setGdiLoading(true);
    setGdiPrintersLoading(true);
    setGdiError(null);
    setGdiPages([]);
    setGdiPrinters([]);
    const fallbackPrinter = printTray.status?.default_printer ?? printTray.discovery?.defaultPrinter ?? '';
    setGdiDefaultPrinter(fallbackPrinter);
    setGdiSelectedPrinter(fallbackPrinter);

    const loadPrinters = fetchPrinters(printTray.baseUrl)
      .then((list) => {
        setGdiPrinters(list.printers);
        setGdiDefaultPrinter(list.default || fallbackPrinter);
        const pick = list.default || list.printers[0] || fallbackPrinter;
        setGdiSelectedPrinter(pick);
      })
      .catch(() => {
        if (fallbackPrinter) {
          setGdiPrinters([fallbackPrinter]);
          setGdiSelectedPrinter(fallbackPrinter);
        }
      })
      .finally(() => setGdiPrintersLoading(false));

    try {
      const [, pages] = await Promise.all([loadPrinters, previewWithTray(buildTrayPayload(), printTray.baseUrl)]);
      if (pages.length === 0) {
        setGdiError('Tray tidak mengembalikan gambar preview.');
      } else {
        setGdiPages(pages);
      }
    } catch (e) {
      setGdiError(e instanceof Error ? e.message : 'Gagal membuat preview GDI');
    } finally {
      setGdiLoading(false);
    }
  }, [alert, buildTrayPayload, printTray.baseUrl, printTray.discovery?.defaultPrinter, printTray.status?.default_printer, printTray.trayOnline]);

  const handleGdiTestPrint = useCallback(async () => {
    if (!printTray.trayOnline || gdiPages.length === 0) return;
    const ok = await confirm({
      title: 'Cetak tes',
      message: `Mencetak satu dokumen (data dummy) ke printer:\n${gdiSelectedPrinter || '(default Windows)'}`,
      confirmLabel: 'Cetak',
    });
    if (!ok) return;

    setGdiPrinting(true);
    try {
      const payload = buildTrayPayload();
      if (gdiSelectedPrinter) payload.printer_name = gdiSelectedPrinter;
      const res = await printWithTray(payload, printTray.baseUrl);
      await alert({ title: 'Cetak tes', message: res.message || 'Perintah cetak terkirim.' });
    } catch (e) {
      await alert({
        title: 'Cetak tes gagal',
        message: e instanceof Error ? e.message : 'Gagal mengirim cetak ke Print Tray.',
      });
    } finally {
      setGdiPrinting(false);
    }
  }, [alert, buildTrayPayload, confirm, gdiPages.length, gdiSelectedPrinter, printTray.baseUrl, printTray.trayOnline]);

  const isDesktop = () => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches;

  const closeOverlays = useCallback(() => {
    setToolboxOpen(false);
    setPropertyOpen(false);
  }, []);

  const toggleToolbox = useCallback(() => {
    setToolboxOpen((open) => {
      if (!open && !isDesktop()) setPropertyOpen(false);
      return !open;
    });
  }, []);

  const toggleProperty = useCallback(() => {
    setPropertyOpen((open) => {
      if (!open && !isDesktop()) setToolboxOpen(false);
      return !open;
    });
  }, []);

  const toggleLayers = useCallback(() => {
    if (canvasElementCount === 0) return;
    setLayersOpen((open) => !open);
  }, [canvasElementCount]);

  useEffect(() => {
    const count = canvasElementCount;
    const prev = prevElementCountRef.current;

    if (count === 0) {
      setLayersOpen(false);
    } else if ((prev === null || prev === 0) && count > 0 && isDesktop()) {
      setLayersOpen(true);
    }

    prevElementCountRef.current = count;
  }, [canvasElementCount]);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      setToolboxOpen(e.matches);
      setPropertyOpen(e.matches);
      if (!e.matches) {
        setLayersOpen(false);
      } else if (canvasElementCount > 0) {
        setLayersOpen(true);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [canvasElementCount]);

  useEffect(() => {
    if (!toolboxOpen && !propertyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDesktop()) closeOverlays();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toolboxOpen, propertyOpen, closeOverlays]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-ink-25 font-ui text-ink-800 select-none">
      <HeaderToolbar
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        onUndo={func.handleUndo}
        onRedo={func.handleRedo}
        templateName={state.template.name}
        widthMm={state.template.width_mm}
        heightMm={state.template.height_mm}
        autoHeight={state.template.auto_height}
        onUpdateDimensions={func.updateTemplateDimensions}
        snapGrid={state.snapGrid}
        onChangeSnapGrid={func.setSnapGrid}
        fileInputRef={refs.fileInputRef}
        onUploadJSON={func.handleUploadJSON}
        onResetTemplate={func.handleResetTemplate}
        onExportJSON={() => setExportDialogOpen(true)}
        onUpdateTemplateName={func.updateTemplateName}
        onOpenPreview={() => func.setPreviewOpen(true)}
        trayOnline={printTray.trayOnline}
        trayPort={printTray.discovery?.port}
        trayVersion={printTray.discovery?.version}
        trayLoading={printTray.loading}
        onRefreshTray={() => void printTray.refresh()}
        onOpenGdiPreview={() => void handleOpenGdiPreview()}
        savedLayouts={state.savedLayouts}
        activeLayoutId={state.activeLayoutId}
        onUploadLayoutImportJSON={func.handleUploadLayoutImportJSON}
        onOpenLayout={(id) => void func.handleOpenLayout(id)}
        onDeleteLayout={(id) => void func.handleDeleteLayout(id)}
        onNewLayoutClick={() => func.setNewLayoutDialogOpen(true)}
        layoutImportFileInputRef={refs.layoutImportFileInputRef}
        toolboxOpen={toolboxOpen}
        propertyOpen={propertyOpen}
        layersOpen={layersOpen}
        layersToggleDisabled={canvasElementCount === 0}
        onToggleToolbox={toggleToolbox}
        onToggleProperty={toggleProperty}
        onToggleLayers={toggleLayers}
        onOpenMcpChannel={openMcpChannelPanel}
      />

      <div className="relative flex h-full min-h-0 flex-1 overflow-hidden">
        <AnimatedSidebarBackdrop visible={toolboxOpen || propertyOpen} onClose={closeOverlays} />

        <AnimatedSidebarSlot open={toolboxOpen} side="left" desktopWidthPx={272}>
          <ToolboxSidebar
            onAddElement={func.handleAddElement}
            onClose={() => setToolboxOpen(false)}
            onMinimize={() => setToolboxOpen(false)}
            selectedElementType={state.selectedElement?.type ?? null}
          />
        </AnimatedSidebarSlot>

        <div
          className={clsx(
            'relative shrink-0 overflow-hidden max-xl:hidden',
            TRANSITION,
            layersOpen ? 'xl:w-[var(--layers-w)]' : 'xl:w-0',
            !layersOpen && 'xl:pointer-events-none'
          )}
          style={{ ['--layers-w' as string]: `${LAYERS_PANEL_WIDTH_PX}px` }}
          aria-hidden={!layersOpen}
        >
          <LayersPanel
            template={state.template}
            selectedIds={state.selectedIds}
            onSelectElement={func.selectElement}
            onMinimize={() => setLayersOpen(false)}
          />
        </div>

        <CanvasArea
          template={state.template}
          selectedIds={state.selectedIds}
          editingTextId={state.editingTextId}
          scale={state.scale}
          zoom={state.zoom}
          canvasWidthPx={state.canvasWidthPx}
          canvasHeightPx={state.canvasHeightPx}
          effectiveHeightMm={state.effectiveHeightMm}
          canvasRef={refs.canvasRef}
          alignmentGuides={state.alignmentGuides}
          marquee={state.marquee}
          mouseMm={state.mouseMm}
          onSelect={func.selectElement}
          onPointerDown={func.handlePointerDown}
          onResizePointerDown={func.handleResizePointerDown}
          onKeyboardSelect={func.handleKeyboardSelect}
          onMarqueeStart={func.handleMarqueeStart}
          onCanvasMouseMove={func.handleCanvasMouseMove}
          onCanvasMouseLeave={func.handleCanvasMouseLeave}
          onCanvasDragOver={func.handleCanvasDragOver}
          onCanvasDrop={func.handleCanvasDrop}
          onContextMenu={func.handleContextMenu}
          onWheel={func.handleCanvasWheel}
          onChangeZoom={func.setZoom}
          onStartTextEdit={func.handleStartTextEdit}
          onChangeTextEdit={func.handleChangeTextEdit}
          onCommitTextEdit={func.handleCommitTextEdit}
          onCancelTextEdit={func.handleCancelTextEdit}
        />

        <AnimatedSidebarSlot open={propertyOpen} side="right" desktopWidthPx={336} desktopWidthClass="xl:w-84">
          <PropertySidebar
            template={state.template}
            selectedElement={state.selectedElement}
            selectedIds={state.selectedIds}
            selectedCount={state.selectedIds.length}
            canvasWidthMm={state.template.width_mm}
            tags={state.tags}
            onUpdateTemplatePagination={func.updateTemplatePagination}
            onUpdateTemplatePaperPadding={func.updateTemplatePaperPadding}
            onAlignToPaperH={func.handleAlignToPaperH}
            onUpdateSelectedElement={func.updateSelectedElement}
            onDeleteSelected={func.handleDeleteSelected}
            onToggleLock={func.handleToggleLockSelected}
            onDuplicate={func.handleDuplicateSelected}
            onClose={() => setPropertyOpen(false)}
            onMinimize={() => setPropertyOpen(false)}
          />
        </AnimatedSidebarSlot>
      </div>

      <StatusBar
        documentLabel={statusDocumentLabel(state.template.width_mm, state.effectiveHeightMm)}
        snapGrid={state.snapGrid}
        selectedCount={state.selectedIds.length}
        zoom={state.zoom}
        version={APP_VERSION}
        agentDraftAppliedAt={state.lastAgentDraftAt}
        agentChannelId={state.agentChannelId}
        onOpenMcpChannel={openMcpChannelPanel}
      />

      <AgentChannelMcpPanel
        open={mcpChannelPanelOpen}
        channelId={state.agentChannelId}
        onDismiss={() => setMcpChannelPanelOpen(false)}
        onChannelChange={() => {
          setMcpChannelPanelOpen(false);
          window.location.reload();
        }}
      />

      {state.contextMenu && (
        <ContextMenu
          x={state.contextMenu.x}
          y={state.contextMenu.y}
          selectedCount={state.selectedIds.length}
          hasLockedInSelection={hasLockedInSelection}
          onClose={func.closeContextMenu}
          onCopy={() => {
            func.handleCopySelected();
            func.closeContextMenu();
          }}
          onPaste={() => {
            func.handlePasteClipboard();
            func.closeContextMenu();
          }}
          onDuplicate={func.handleDuplicateSelected}
          onDelete={func.handleDeleteSelected}
          onToggleLock={func.handleToggleLockSelected}
          onBringFront={() => func.handleReorderSelected('front')}
          onSendBack={() => func.handleReorderSelected('back')}
          onAlignLeft={() => func.handleAlignSelected('left')}
          onAlignRight={() => func.handleAlignSelected('right')}
          onAlignTop={() => func.handleAlignSelected('top')}
          onAlignBottom={() => func.handleAlignSelected('bottom')}
        />
      )}

      <PreviewModal open={state.previewOpen} template={state.template} onClose={() => func.setPreviewOpen(false)} />

      <GdiPreviewModal
        open={gdiPreviewOpen}
        pages={gdiPages}
        loading={gdiLoading}
        error={gdiError}
        printers={gdiPrinters}
        defaultPrinter={gdiDefaultPrinter}
        printersLoading={gdiPrintersLoading}
        selectedPrinter={gdiSelectedPrinter}
        onChangePrinter={setGdiSelectedPrinter}
        printing={gdiPrinting}
        onTestPrint={() => void handleGdiTestPrint()}
        onClose={() => setGdiPreviewOpen(false)}
      />

      <ExportJsonDialog
        open={exportDialogOpen}
        template={state.template}
        onClose={() => setExportDialogOpen(false)}
        onExport={(documentName, fileBaseName) => {
          func.handleExportJSON(documentName, fileBaseName);
          setExportDialogOpen(false);
        }}
      />

      <NewLayoutDialog
        open={state.newLayoutDialogOpen}
        layouts={state.savedLayouts}
        onClose={() => func.setNewLayoutDialogOpen(false)}
        onCreate={(paperId, name) => func.handleCreateNewLayout(paperId, name)}
      />
    </div>
  );
};

export default function LabelDesigner() {
  return (
    <AppDialogProvider>
      <LabelDesignerPage />
    </AppDialogProvider>
  );
}
