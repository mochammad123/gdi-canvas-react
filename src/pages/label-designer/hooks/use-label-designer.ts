import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LabelElement, LabelTemplate, ElementType, TagItem, PaginationConfig, PaperPaddingMm } from '../types';
import { BASE_SCALE, AVAILABLE_TAGS, STORAGE_KEY_TAGS, DEFAULT_PAPER_SIZE_ID } from '../constants';
import { useAppDialog } from './use-app-dialog';
import { useLabelHistory } from './use-label-history';
import { useSelectionClipboard } from './use-selection-clipboard';
import { useAgentCanvasDraft } from './use-agent-canvas-draft';
import { getOrCreateAgentChannelId } from '../utils/agent-channel';
import { useCanvasInteraction } from './use-canvas-interaction';
import { useSavedLayouts } from './use-saved-layouts';
import {
  clampZoom,
  createLabelElement,
  downloadTemplateJson,
  getElementBoundsMm,
  parseTemplateJson,
  parsePresetJson,
  sanitizeTemplate,
  slugifyTemplateFilename,
} from '../utils';

/** Jarak kosong (mm) di bawah elemen terbawah saat Auto-Height aktif. */
const AUTO_HEIGHT_PADDING_MM = 2;

export type { ContextMenuState } from './use-selection-clipboard';

export const useLabelDesigner = () => {
  const { confirm, alert } = useAppDialog();
  const {
    layouts: savedLayoutsList,
    activeLayoutId,
    initialTemplate,
    syncActiveTemplate,
    openLayout,
    createNewLayout,
    deleteLayout,
    addLayoutFromTemplate,
    replaceActiveTemplate,
    applyAgentDraft,
  } = useSavedLayouts();
  const templateRef = useRef<LabelTemplate>(initialTemplate);

  const [template, setTemplate] = useState<LabelTemplate>(initialTemplate);
  const [newLayoutDialogOpen, setNewLayoutDialogOpen] = useState(false);

  useEffect(() => {
    templateRef.current = template;
  }, [template]);

  const {
    canUndo,
    canRedo,
    recordHistory: recordToHistory,
    undo: undoHistory,
    redo: redoHistory,
    clearHistory,
    setHistory,
    setFuture,
  } = useLabelHistory();

  const tags = useMemo<TagItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TAGS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return AVAILABLE_TAGS;
      }
    }
    return AVAILABLE_TAGS;
  }, []);

  const [selectedIds, setSelectedIds] = useState<string[]>(['el_3']);
  const [zoom, setZoomRaw] = useState(1.5);
  const [snapGrid, setSnapGrid] = useState(true);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const layoutImportFileInputRef = useRef<HTMLInputElement>(null);
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

  const setZoom = useCallback((value: number | ((prev: number) => number)) => {
    setZoomRaw((prev) => clampZoom(typeof value === 'function' ? value(prev) : value));
  }, []);

  const applyAgentCanvasDraft = useCallback(
    (draft: LabelTemplate) => {
      const next = applyAgentDraft(templateRef.current, draft);
      clearHistory();
      setTemplate(next);
      setSelectedIds(next.elements[0] ? [next.elements[0].id] : []);
    },
    [clearHistory, applyAgentDraft]
  );

  const [agentChannelId] = useState(() => getOrCreateAgentChannelId());
  const { lastAgentDraftAt } = useAgentCanvasDraft(agentChannelId, applyAgentCanvasDraft);

  useEffect(() => {
    syncActiveTemplate(template);
  }, [template, syncActiveTemplate]);

  const recordCurrentState = useCallback(() => {
    recordToHistory(template);
  }, [recordToHistory, template]);

  const handleUndo = useCallback(() => {
    const previous = undoHistory(template);
    if (previous) setTemplate(previous);
  }, [undoHistory, template]);

  const handleRedo = useCallback(() => {
    const next = redoHistory(template);
    if (next) setTemplate(next);
  }, [redoHistory, template]);

  const scale = BASE_SCALE * zoom;
  const canvasWidthPx = template.width_mm * scale;
  const contentBottomMm = template.elements.reduce((max, el) => Math.max(max, getElementBoundsMm(el).bottom), 0);
  const effectiveHeightMm = template.auto_height
    ? Math.max(template.height_mm, Math.ceil((contentBottomMm + AUTO_HEIGHT_PADDING_MM) * 2) / 2)
    : template.height_mm;
  const canvasHeightPx = effectiveHeightMm * scale;
  const selectedId = selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;
  const selectedElement = template.elements.find((el) => el.id === selectedId) || null;

  const snapValue = useCallback((value: number) => (snapGrid ? Math.round(value * 2) / 2 : Math.round(value * 10) / 10), [snapGrid]);

  const updateSelectedElement = useCallback(
    (updates: Partial<LabelElement>) => {
      if (selectedIds.length === 0) return;
      const targetIds = new Set(selectedIds);
      recordCurrentState();
      setTemplate((prev) => ({
        ...prev,
        elements: prev.elements.map((el) => (targetIds.has(el.id) ? { ...el, ...updates } : el)),
      }));
    },
    [selectedIds, recordCurrentState]
  );

  const updateTemplateDimensions = useCallback(
    (updates: Partial<{ width_mm: number; height_mm: number; auto_height: boolean; auto_cut: boolean }>) => {
      setTemplate((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const updateTemplatePagination = useCallback(
    (pagination: PaginationConfig) => {
      recordCurrentState();
      setTemplate((prev) => ({ ...prev, pagination }));
    },
    [recordCurrentState]
  );

  const updateTemplatePaperPadding = useCallback(
    (paper_padding_mm: PaperPaddingMm) => {
      recordCurrentState();
      setTemplate((prev) => ({ ...prev, paper_padding_mm }));
    },
    [recordCurrentState]
  );

  const updateTemplateName = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed === template.name) return;
      recordCurrentState();
      setTemplate((prev) => ({ ...prev, name: trimmed }));
    },
    [template.name, recordCurrentState]
  );

  const handleAddElement = useCallback(
    (type: ElementType, customText?: string, position?: { x: number; y: number }) => {
      recordCurrentState();
      const snappedPosition = position
        ? {
            x: Math.max(0, Math.min(template.width_mm - 2, snapValue(position.x))),
            y: Math.max(0, Math.min(effectiveHeightMm - 2, snapValue(position.y))),
          }
        : undefined;

      const newElement = createLabelElement(type, {
        widthMm: template.width_mm,
        customText,
        position: snappedPosition,
      });

      // Jika newElement dijatuhkan ke dalam area band, langsung pasang bandId!
      const band = template.elements.find((el) => el.type === 'band');
      if (band && newElement.type !== 'band') {
        const bH = band.height || 8.0;
        if (newElement.y >= band.y - 0.5 && newElement.y < band.y + bH) {
          newElement.bandId = band.id;
        }
      }

      setTemplate((prev) => ({
        ...prev,
        elements: newElement.type === 'band' ? [newElement, ...prev.elements] : [...prev.elements, newElement],
      }));
      setSelectedIds([newElement.id]);
    },
    [recordCurrentState, template.width_mm, effectiveHeightMm, snapValue]
  );

  const selection = useSelectionClipboard({
    template,
    setTemplate,
    selectedIds,
    setSelectedIds,
    editingTextId,
    previewOpen,
    setPreviewOpen,
    recordCurrentState,
    snapValue,
    handleUndo,
    handleRedo,
  });

  const canvas = useCanvasInteraction({
    template,
    setTemplate,
    scale,
    snapGrid,
    editingTextId,
    setEditingTextId,
    selectedIdsRef,
    setSelectedIds,
    setZoom,
    setHistory,
    setFuture,
    closeContextMenu: selection.closeContextMenu,
    onDropAddElement: handleAddElement,
    autoHeight: !!template.auto_height,
  });

  const handleExportJSON = useCallback(
    (documentName: string, fileBaseName: string) => {
      const trimmedName = documentName.trim() || template.name;
      if (trimmedName !== template.name) {
        recordCurrentState();
        setTemplate((prev) => ({ ...prev, name: trimmedName }));
      }
      const templateForExport = { ...template, name: trimmedName };
      const fileSlug = slugifyTemplateFilename(fileBaseName.trim() || trimmedName);
      downloadTemplateJson(templateForExport, `${fileSlug}.json`);
    },
    [template, recordCurrentState]
  );

  const handleUploadJSON = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      parseTemplateJson(
        file,
        (parsed) => {
          const sanitized = sanitizeTemplate(parsed);
          recordCurrentState();
          replaceActiveTemplate(sanitized);
          setTemplate(sanitized);
          setSelectedIds(sanitized.elements[0]?.id ? [sanitized.elements[0].id] : []);
        },
        async (err) => {
          await alert({ title: 'Gagal membuka template', message: err });
        }
      );
      e.target.value = '';
    },
    [alert, recordCurrentState, replaceActiveTemplate]
  );

  const handleResetTemplate = useCallback(async () => {
    const accepted = await confirm({
      title: 'Kosongkan canvas',
      message: 'Semua elemen pada layout aktif akan dihapus. Ukuran kertas tetap seperti sekarang.',
      confirmLabel: 'Kosongkan',
      danger: true,
    });
    if (!accepted) return;
    recordCurrentState();
    const cleared: LabelTemplate = {
      ...templateRef.current,
      elements: [],
    };
    replaceActiveTemplate(cleared);
    setTemplate(cleared);
    setSelectedIds([]);
  }, [confirm, recordCurrentState, replaceActiveTemplate]);

  const loadTemplateToCanvas = useCallback(
    (next: LabelTemplate) => {
      clearHistory();
      setTemplate({ ...next, elements: next.elements.map((el) => ({ ...el })) });
      setSelectedIds(next.elements[0] ? [next.elements[0].id] : []);
    },
    [clearHistory]
  );

  const handleOpenLayout = useCallback(
    async (id: string) => {
      if (id === activeLayoutId) return;
      const target = savedLayoutsList.find((l) => l.id === id);
      if (!target) return;
      const accepted = await confirm({
        title: 'Buka layout',
        message: `Buka "${target.template.name}"? Perubahan pada layout aktif sudah tersimpan otomatis.`,
        confirmLabel: 'Buka',
      });
      if (!accepted) return;
      const loaded = openLayout(id, templateRef.current);
      if (loaded) loadTemplateToCanvas(loaded);
    },
    [activeLayoutId, confirm, loadTemplateToCanvas, openLayout, savedLayoutsList]
  );

  const handleCreateNewLayout = useCallback(
    (paperId: string, name: string) => {
      const next = createNewLayout(templateRef.current, { paperId: paperId || DEFAULT_PAPER_SIZE_ID, name });
      loadTemplateToCanvas(next);
    },
    [createNewLayout, loadTemplateToCanvas]
  );

  const handleDeleteLayout = useCallback(
    async (id: string) => {
      const layout = savedLayoutsList.find((l) => l.id === id);
      if (!layout) return;
      const accepted = await confirm({
        title: 'Hapus layout',
        message: `Hapus layout "${layout.template.name}"? Tindakan ini tidak dapat dibatalkan.`,
        confirmLabel: 'Hapus',
        danger: true,
      });
      if (!accepted) return;
      const result = deleteLayout(id, templateRef.current);
      if (result.ok) loadTemplateToCanvas(result.nextTemplate);
    },
    [confirm, deleteLayout, loadTemplateToCanvas, savedLayoutsList]
  );

  const handleUploadLayoutImportJSON = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      parsePresetJson(
        file,
        async (parsed) => {
          const name = parsed.name?.trim() || `Layout impor ${savedLayoutsList.length + 1}`;
          const sanitized = sanitizeTemplate({ ...parsed, name });
          const entry = addLayoutFromTemplate(templateRef.current, sanitized, 'layout_import', true);
          loadTemplateToCanvas(entry.template);
          await alert({ title: 'Layout diimpor', message: `"${entry.template.name}" ditambahkan dan dibuka.` });
        },
        async (err) => {
          await alert({ title: 'Gagal mengimpor layout', message: err });
        }
      );
      e.target.value = '';
    },
    [addLayoutFromTemplate, alert, loadTemplateToCanvas, savedLayoutsList.length]
  );

  return {
    state: {
      template,
      tags,
      selectedId,
      selectedIds,
      selectedElement,
      zoom,
      snapGrid,
      scale,
      canvasWidthPx,
      canvasHeightPx,
      effectiveHeightMm,
      canUndo,
      canRedo,
      editingTextId,
      savedLayouts: savedLayoutsList,
      activeLayoutId,
      newLayoutDialogOpen,
      alignmentGuides: canvas.alignmentGuides,
      marquee: canvas.marquee,
      mouseMm: canvas.mouseMm,
      contextMenu: selection.contextMenu,
      previewOpen,
      lastAgentDraftAt,
      agentChannelId,
    },
    func: {
      setZoom,
      setSnapGrid,
      selectElement: selection.selectElement,
      clearSelection: selection.clearSelection,
      updateTemplateDimensions,
      updateTemplatePagination,
      updateTemplatePaperPadding,
      updateTemplateName,
      updateSelectedElement,
      handleAddElement,
      handleDeleteSelected: selection.handleDeleteSelected,
      handleCopySelected: selection.handleCopySelected,
      handlePasteClipboard: selection.handlePasteClipboard,
      handleDuplicateSelected: selection.handleDuplicateSelected,
      handleAlignSelected: selection.handleAlignSelected,
      handleAlignToPaperH: selection.handleAlignToPaperH,
      handleReorderSelected: selection.handleReorderSelected,
      handleToggleLockSelected: selection.handleToggleLockSelected,
      handleContextMenu: selection.handleContextMenu,
      closeContextMenu: selection.closeContextMenu,
      setPreviewOpen,
      handlePointerDown: canvas.handlePointerDown,
      handleResizePointerDown: canvas.handleResizePointerDown,
      handleKeyboardSelect: canvas.handleKeyboardSelect,
      handleMarqueeStart: canvas.handleMarqueeStart,
      handleCanvasMouseMove: canvas.handleCanvasMouseMove,
      handleCanvasMouseLeave: canvas.handleCanvasMouseLeave,
      handleCanvasDragOver: canvas.handleCanvasDragOver,
      handleCanvasDrop: canvas.handleCanvasDrop,
      handleCanvasWheel: canvas.handleCanvasWheel,
      handleStartTextEdit: canvas.handleStartTextEdit,
      handleChangeTextEdit: canvas.handleChangeTextEdit,
      handleCommitTextEdit: canvas.handleCommitTextEdit,
      handleCancelTextEdit: canvas.handleCancelTextEdit,
      handleExportJSON,
      handleUploadJSON,
      handleResetTemplate,
      handleOpenLayout,
      handleCreateNewLayout,
      handleDeleteLayout,
      handleUploadLayoutImportJSON,
      setNewLayoutDialogOpen,
      handleUndo,
      handleRedo,
    },
    refs: {
      fileInputRef,
      layoutImportFileInputRef,
      canvasRef: canvas.canvasRef,
    },
  };
};
