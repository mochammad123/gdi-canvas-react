import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LabelElement, LabelTemplate, ElementType, TagItem, TemplatePreset, PaginationConfig, PaperPaddingMm } from '../types';
import {
  BASE_SCALE,
  BLANK_TEMPLATE,
  DEFAULT_TEMPLATE,
  AVAILABLE_TAGS,
  STORAGE_KEY_TEMPLATE,
  STORAGE_KEY_TAGS,
  STORAGE_KEY_PRESETS,
} from '../constants';
import { useAppDialog } from './use-app-dialog';
import { useLabelHistory } from './use-label-history';
import { useSelectionClipboard } from './use-selection-clipboard';
import { useCanvasInteraction } from './use-canvas-interaction';
import {
  clampZoom,
  createLabelElement,
  downloadTemplateJson,
  getElementBoundsMm,
  parseTemplateJson,
  parsePresetJson,
  readStoredPresets,
  sanitizeTemplate,
  slugifyTemplateFilename,
} from '../utils';

/** Jarak kosong (mm) di bawah elemen terbawah saat Auto-Height aktif. */
const AUTO_HEIGHT_PADDING_MM = 2;

export type { ContextMenuState } from './use-selection-clipboard';

export const useLabelDesigner = () => {
  const { confirm, alert } = useAppDialog();

  const [template, setTemplate] = useState<LabelTemplate>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TEMPLATE);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_TEMPLATE;
      }
    }
    return DEFAULT_TEMPLATE;
  });

  const { canUndo, canRedo, recordHistory: recordToHistory, undo: undoHistory, redo: redoHistory, setHistory, setFuture } = useLabelHistory();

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
  const [presets, setPresets] = useState<TemplatePreset[]>(readStoredPresets);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const presetFileInputRef = useRef<HTMLInputElement>(null);
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

  const setZoom = useCallback((value: number | ((prev: number) => number)) => {
    setZoomRaw((prev) => clampZoom(typeof value === 'function' ? value(prev) : value));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TEMPLATE, JSON.stringify(template));
  }, [template]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PRESETS, JSON.stringify(presets));
  }, [presets]);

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
          recordCurrentState();
          setTemplate(parsed);
          setSelectedIds(parsed.elements[0]?.id ? [parsed.elements[0].id] : []);
        },
        async (err) => {
          await alert({ title: 'Gagal membuka template', message: err });
        }
      );
      e.target.value = '';
    },
    [alert, recordCurrentState]
  );

  const handleResetTemplate = useCallback(async () => {
    const accepted = await confirm({
      title: 'Reset canvas',
      message: 'Canvas akan dikosongkan dengan ukuran 80×30 mm. Semua elemen saat ini akan dihapus.',
      confirmLabel: 'Reset',
      danger: true,
    });
    if (!accepted) return;
    recordCurrentState();
    setTemplate(BLANK_TEMPLATE);
    setSelectedIds([]);
  }, [confirm, recordCurrentState]);

  const handleUploadPresetJSON = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      parsePresetJson(
        file,
        async (parsed) => {
          const displayName = parsed.name?.trim() || 'Preset';
          setPresets((prev) => {
            const name = parsed.name?.trim() || `Preset ${prev.length + 1}`;
            const sanitized = sanitizeTemplate({ ...parsed, name });
            const next: TemplatePreset = { id: `preset_${Date.now()}`, template: sanitized, createdAt: new Date().toISOString() };
            const idx = prev.findIndex((p) => p.template.name === name);
            if (idx >= 0) {
              const replaced = [...prev];
              replaced[idx] = { ...prev[idx], template: next.template, createdAt: next.createdAt };
              return replaced;
            }
            return [...prev, next];
          });
          await alert({ title: 'Preset tersimpan', message: `Preset "${displayName}" berhasil disimpan.` });
        },
        async (err) => {
          await alert({ title: 'Gagal mengimpor preset', message: err });
        }
      );
      e.target.value = '';
    },
    [alert]
  );

  const handleApplyPreset = useCallback(
    async (id: string) => {
      const preset = presets.find((p) => p.id === id);
      if (!preset) return;
      const accepted = await confirm({
        title: 'Muat preset',
        message: `Muat preset "${preset.template.name}"? Isi canvas saat ini akan diganti.`,
        confirmLabel: 'Muat',
      });
      if (!accepted) return;
      recordCurrentState();
      setTemplate({ ...preset.template, elements: preset.template.elements.map((el) => ({ ...el })) });
      setSelectedIds(preset.template.elements[0] ? [preset.template.elements[0].id] : []);
    },
    [presets, confirm, recordCurrentState]
  );

  const handleDeletePreset = useCallback(
    async (id: string) => {
      const preset = presets.find((p) => p.id === id);
      if (!preset) return;
      const accepted = await confirm({
        title: 'Hapus preset',
        message: `Hapus preset "${preset.template.name}"? Tindakan ini tidak dapat dibatalkan.`,
        confirmLabel: 'Hapus',
        danger: true,
      });
      if (!accepted) return;
      setPresets((prev) => prev.filter((p) => p.id !== id));
    },
    [presets, confirm]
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
      presets,
      alignmentGuides: canvas.alignmentGuides,
      marquee: canvas.marquee,
      mouseMm: canvas.mouseMm,
      contextMenu: selection.contextMenu,
      previewOpen,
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
      handleUploadPresetJSON,
      handleApplyPreset,
      handleDeletePreset,
      handleUndo,
      handleRedo,
    },
    refs: {
      fileInputRef,
      presetFileInputRef,
      canvasRef: canvas.canvasRef,
    },
  };
};
