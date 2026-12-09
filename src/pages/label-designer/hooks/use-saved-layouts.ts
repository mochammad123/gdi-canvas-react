import { useCallback, useEffect, useRef, useState } from 'react';
import { LabelTemplate, SavedLayout } from '../types';
import { BLANK_TEMPLATE, PAPER_SIZE_OPTIONS } from '../constants';
import {
  createSavedLayoutFromTemplate,
  flushActiveLayout,
  nextDefaultLayoutName,
  persistSavedLayouts,
  readActiveLayoutId,
  readSavedLayouts,
} from '../utils/layout-library';

export type NewLayoutOptions = {
  paperId: string;
  name: string;
};

const initialLayouts = readSavedLayouts();
const initialActiveId = readActiveLayoutId(initialLayouts);
const initialTemplate = initialLayouts.find((l) => l.id === initialActiveId)?.template ?? initialLayouts[0]?.template ?? BLANK_TEMPLATE;

export const useSavedLayouts = () => {
  const [layouts, setLayouts] = useState<SavedLayout[]>(initialLayouts);
  const [activeLayoutId, setActiveLayoutId] = useState<string>(initialActiveId);
  const layoutsRef = useRef(layouts);
  const activeIdRef = useRef(activeLayoutId);
  layoutsRef.current = layouts;
  activeIdRef.current = activeLayoutId;

  const writeStorage = useCallback((nextLayouts: SavedLayout[], nextActiveId: string, mirror?: LabelTemplate) => {
    layoutsRef.current = nextLayouts;
    activeIdRef.current = nextActiveId;
    setLayouts(nextLayouts);
    setActiveLayoutId(nextActiveId);
    persistSavedLayouts(nextLayouts, nextActiveId, mirror);
  }, []);

  const flushCurrent = useCallback((currentTemplate: LabelTemplate): SavedLayout[] => {
    const id = activeIdRef.current;
    const next = flushActiveLayout(layoutsRef.current, id, currentTemplate);
    layoutsRef.current = next;
    setLayouts(next);
    return next;
  }, []);

  const syncActiveTemplate = useCallback((template: LabelTemplate) => {
    const id = activeIdRef.current;
    const next = flushActiveLayout(layoutsRef.current, id, template);
    layoutsRef.current = next;
    setLayouts(next);
    persistSavedLayouts(next, id, template);
  }, []);

  const openLayout = useCallback(
    (id: string, currentTemplate: LabelTemplate): LabelTemplate | null => {
      const entry = layoutsRef.current.find((l) => l.id === id);
      if (!entry || id === activeIdRef.current) return null;
      const flushed = flushActiveLayout(layoutsRef.current, activeIdRef.current, currentTemplate);
      writeStorage(flushed, id, entry.template);
      return entry.template;
    },
    [writeStorage]
  );

  const createNewLayout = useCallback(
    (currentTemplate: LabelTemplate, options: NewLayoutOptions): LabelTemplate => {
      const paper = PAPER_SIZE_OPTIONS.find((p) => p.id === options.paperId) ?? PAPER_SIZE_OPTIONS[0];
      const name = options.name.trim() || nextDefaultLayoutName(layoutsRef.current);
      const template: LabelTemplate = {
        ...BLANK_TEMPLATE,
        name,
        width_mm: paper.width_mm,
        height_mm: paper.height_mm,
        auto_height: paper.auto_height,
        auto_cut: paper.auto_height,
        elements: [],
      };
      const flushed = flushActiveLayout(layoutsRef.current, activeIdRef.current, currentTemplate);
      const entry = createSavedLayoutFromTemplate(template);
      writeStorage([...flushed, entry], entry.id, entry.template);
      return entry.template;
    },
    [writeStorage]
  );

  const deleteLayout = useCallback(
    (id: string, currentTemplate: LabelTemplate): { ok: true; nextTemplate: LabelTemplate } | { ok: false } => {
      if (layoutsRef.current.length <= 1) return { ok: false };
      const idx = layoutsRef.current.findIndex((l) => l.id === id);
      if (idx < 0) return { ok: false };

      let base = layoutsRef.current;
      if (id !== activeIdRef.current) {
        base = flushActiveLayout(base, activeIdRef.current, currentTemplate);
      }

      const nextLayouts = base.filter((l) => l.id !== id);
      if (id === activeIdRef.current) {
        const fallback = nextLayouts[Math.min(idx, nextLayouts.length - 1)];
        writeStorage(nextLayouts, fallback.id, fallback.template);
        return { ok: true, nextTemplate: fallback.template };
      }

      writeStorage(nextLayouts, activeIdRef.current, currentTemplate);
      return { ok: false };
    },
    [writeStorage]
  );

  const addLayoutFromTemplate = useCallback(
    (currentTemplate: LabelTemplate, template: LabelTemplate, idPrefix = 'layout_import', activate = true): SavedLayout => {
      const flushed = flushActiveLayout(layoutsRef.current, activeIdRef.current, currentTemplate);
      const entry = createSavedLayoutFromTemplate(template, idPrefix);
      const nextLayouts = [...flushed, entry];
      if (activate) {
        writeStorage(nextLayouts, entry.id, entry.template);
      } else {
        layoutsRef.current = nextLayouts;
        setLayouts(nextLayouts);
        persistSavedLayouts(nextLayouts, activeIdRef.current, currentTemplate);
      }
      return entry;
    },
    [writeStorage]
  );

  const replaceActiveTemplate = useCallback(
    (nextTemplate: LabelTemplate): void => {
      const flushed = flushActiveLayout(layoutsRef.current, activeIdRef.current, nextTemplate);
      writeStorage(flushed, activeIdRef.current, nextTemplate);
    },
    [writeStorage]
  );

  const applyAgentDraft = useCallback(
    (currentTemplate: LabelTemplate, draftTemplate: LabelTemplate): LabelTemplate => {
      const flushed = flushActiveLayout(layoutsRef.current, activeIdRef.current, currentTemplate);
      const name = draftTemplate.name?.trim() || `Layout agent ${new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}`;
      const entry = createSavedLayoutFromTemplate({ ...draftTemplate, name }, 'layout_agent');
      writeStorage([...flushed, entry], entry.id, entry.template);
      return entry.template;
    },
    [writeStorage]
  );

  useEffect(() => {
    if (!layouts.some((l) => l.id === activeLayoutId) && layouts[0]) {
      writeStorage(layouts, layouts[0].id, layouts[0].template);
    }
  }, [layouts, activeLayoutId, writeStorage]);

  return {
    layouts,
    activeLayoutId,
    initialTemplate,
    syncActiveTemplate,
    flushCurrent,
    openLayout,
    createNewLayout,
    deleteLayout,
    addLayoutFromTemplate,
    replaceActiveTemplate,
    applyAgentDraft,
  };
};
