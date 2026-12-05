import clsx from 'clsx';
import { ChevronRight, PanelLeftClose } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import { ElementType, LabelTemplate } from '../types';
import { IconButton } from '../ui';
import { buildElementTree, elementLayerLabel, type ElementTreeNode } from '../utils/element-tree';
import { Icon, type IconName } from './icons';

const TYPE_ICON: Record<ElementType, IconName> = {
  text: 'text',
  barcode: 'barcode',
  line: 'line',
  image: 'image',
  table: 'table',
  band: 'loop',
  shape: 'shape',
};

const textIconForElement = (el: { type: ElementType; text?: string }): IconName => {
  if (el.type === 'text' && el.text?.includes('{{')) return 'variable';
  return TYPE_ICON[el.type];
};

interface LayersPanelProps {
  template: LabelTemplate;
  selectedIds: string[];
  onSelectElement: (id: string | null, additive?: boolean) => void;
  onMinimize?: () => void;
}

const LayerRow: React.FC<{
  node: ElementTreeNode;
  depth: number;
  selectedIds: string[];
  collapsed: Record<string, boolean>;
  onToggleCollapse: (id: string) => void;
  onSelectElement: (id: string, additive: boolean) => void;
}> = ({ node, depth, selectedIds, collapsed, onToggleCollapse, onSelectElement }) => {
  const { element: el, children } = node;
  const isBand = el.type === 'band';
  const isCollapsed = collapsed[el.id] ?? false;
  const selected = selectedIds.includes(el.id);
  const hasChildren = children.length > 0;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectElement(el.id, e.ctrlKey || e.metaKey);
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleCollapse(el.id);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectElement(el.id, e.ctrlKey || e.metaKey);
          }
        }}
        className={clsx(
          'flex h-8 w-full min-w-0 cursor-pointer items-center gap-1 rounded-control px-1.5 text-left transition-colors',
          selected ? 'bg-brand-100 text-brand-900' : 'text-ink-700 hover:bg-ink-50'
        )}
        style={{ paddingLeft: `${6 + depth * 14}px` }}
        title={el.id}
      >
        {isBand && hasChildren ? (
          <button
            type="button"
            onClick={handleToggle}
            aria-label={isCollapsed ? 'Perluas band' : 'Ciutkan band'}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-ink-600"
          >
            <ChevronRight size={12} strokeWidth={2} className={clsx('transition-transform', !isCollapsed && 'rotate-90')} aria-hidden />
          </button>
        ) : (
          <span className="w-5 shrink-0" aria-hidden />
        )}
        <Icon name={textIconForElement(el)} size={13} className={selected ? 'text-brand-600' : 'text-ink-400'} />
        <span className="min-w-0 flex-1 truncate font-ui text-[11px] leading-tight">{elementLayerLabel(el)}</span>
      </div>
      {isBand &&
        hasChildren &&
        !isCollapsed &&
        children.map((child) => (
          <LayerRow
            key={child.element.id}
            node={child}
            depth={depth + 1}
            selectedIds={selectedIds}
            collapsed={collapsed}
            onToggleCollapse={onToggleCollapse}
            onSelectElement={onSelectElement}
          />
        ))}
    </>
  );
};

export const LayersPanel: React.FC<LayersPanelProps> = ({ template, selectedIds, onSelectElement, onMinimize }) => {
  const tree = useMemo(() => buildElementTree(template), [template]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleCollapse = useCallback((id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleSelect = useCallback(
    (id: string, additive: boolean) => {
      onSelectElement(id, additive);
    },
    [onSelectElement]
  );

  const count = template.elements.length;

  return (
    <aside
      id="layers-panel"
      className="flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden border-r border-ink-200 bg-ink-0"
      aria-label="Panel layer elemen"
    >
      <div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-ink-200 bg-ink-0 px-4">
        <h2 className="font-ui text-[11px] font-bold uppercase leading-none tracking-[1.5px] text-ink-500">Layer</h2>
        <div className="flex items-center gap-1">
          <span className="font-num text-[11px] leading-none text-ink-400">{String(count).padStart(2, '0')}</span>
          {onMinimize && (
            <IconButton size="xs" label="Sembunyikan panel layer" onClick={onMinimize}>
              <PanelLeftClose size={13} strokeWidth={2} className="text-ink-500" aria-hidden />
            </IconButton>
          )}
        </div>
      </div>
      <div className="scroll-thin min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain p-1.5">
        {tree.map((node) => (
          <LayerRow
            key={node.element.id}
            node={node}
            depth={0}
            selectedIds={selectedIds}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapse}
            onSelectElement={handleSelect}
          />
        ))}
      </div>
    </aside>
  );
};
