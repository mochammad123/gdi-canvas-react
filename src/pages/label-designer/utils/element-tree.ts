import { LabelElement, LabelTemplate } from '../types';
import { collectBandChildren } from './band-children';

export type ElementTreeNode = {
  element: LabelElement;
  children: ElementTreeNode[];
};

const childIdSet = (template: LabelTemplate): Set<string> => {
  const ids = new Set<string>();
  for (const el of template.elements) {
    if (el.type !== 'band') continue;
    collectBandChildren(template, el).forEach((ch) => ids.add(ch.id));
  }
  return ids;
};

export const buildElementTree = (template: LabelTemplate): ElementTreeNode[] => {
  const bandChildren = childIdSet(template);
  const roots: ElementTreeNode[] = [];

  for (const el of template.elements) {
    if (bandChildren.has(el.id)) continue;
    if (el.type === 'band') {
      const children = collectBandChildren(template, el).map((child) => ({
        element: child,
        children: [] as ElementTreeNode[],
      }));
      roots.push({ element: el, children });
    } else {
      roots.push({ element: el, children: [] });
    }
  }
  return roots;
};

export const elementLayerLabel = (el: LabelElement): string => {
  if (el.type === 'text' && el.text?.trim()) {
    const t = el.text.trim();
    return t.length > 28 ? `${t.slice(0, 26)}…` : t;
  }
  if (el.dataKey?.trim()) return el.dataKey.trim();
  return el.id;
};
