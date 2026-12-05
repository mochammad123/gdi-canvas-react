import clsx from 'clsx';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLabelDesigner } from './hooks/use-label-designer';
import { AppDialogProvider } from './hooks/use-app-dialog';
import { AnimatedSidebarBackdrop, AnimatedSidebarSlot } from './components/animated-sidebar-slot';
import { HeaderToolbar } from './components/header-toolbar';
import { LayersPanel } from './components/layers-panel';
import { ToolboxSidebar } from './components/toolbox-sidebar';
import { CanvasArea } from './components/canvas-area';
import { PropertySidebar } from './components/property-sidebar';
import { ContextMenu } from './components/context-menu';
import { PreviewModal } from './components/preview-modal';
import { ExportJsonDialog } from './components/export-json-dialog';
import { APP_VERSION, StatusBar, statusDocumentLabel } from './components/status-bar';

const DESKTOP_QUERY = '(min-width: 1280px)';
const LAYERS_PANEL_WIDTH_PX = 260;

const TRANSITION = 'transition-[width] duration-200 ease-out motion-reduce:transition-none';

const LabelDesignerPage: React.FC = () => {
  const { state, func, refs } = useLabelDesigner();
  const hasLockedInSelection = state.template.elements.some((el) => state.selectedIds.includes(el.id) && el.locked);
  const [toolboxOpen, setToolboxOpen] = useState(() => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches);
  const [propertyOpen, setPropertyOpen] = useState(() => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches);
  const [layersOpen, setLayersOpen] = useState(false);
  const prevElementCountRef = useRef<number | null>(null);
  const canvasElementCount = state.template.elements.length;
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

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
        zoom={state.zoom}
        onChangeZoom={func.setZoom}
        snapGrid={state.snapGrid}
        onChangeSnapGrid={func.setSnapGrid}
        fileInputRef={refs.fileInputRef}
        onUploadJSON={func.handleUploadJSON}
        onResetTemplate={func.handleResetTemplate}
        onExportJSON={() => setExportDialogOpen(true)}
        onUpdateTemplateName={func.updateTemplateName}
        onOpenPreview={() => func.setPreviewOpen(true)}
        presets={state.presets}
        onUploadPresetJSON={func.handleUploadPresetJSON}
        onApplyPreset={func.handleApplyPreset}
        onDeletePreset={func.handleDeletePreset}
        presetFileInputRef={refs.presetFileInputRef}
        toolboxOpen={toolboxOpen}
        propertyOpen={propertyOpen}
        layersOpen={layersOpen}
        layersToggleDisabled={canvasElementCount === 0}
        onToggleToolbox={toggleToolbox}
        onToggleProperty={toggleProperty}
        onToggleLayers={toggleLayers}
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

      <ExportJsonDialog
        open={exportDialogOpen}
        template={state.template}
        onClose={() => setExportDialogOpen(false)}
        onExport={(documentName, fileBaseName) => {
          func.handleExportJSON(documentName, fileBaseName);
          setExportDialogOpen(false);
        }}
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
