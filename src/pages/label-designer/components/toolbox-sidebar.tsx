import { PanelLeftClose, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DND_ELEMENT_MIME } from '../constants';
import { ElementType } from '../types';
import { serializeToolboxDrag } from '../utils';
import { IconButton } from '../ui';
import { Icon, type IconName } from './icons';

interface ToolboxSidebarProps {
  onAddElement: (type: ElementType, customText?: string) => void;
  onClose?: () => void;
  onMinimize?: () => void;
  selectedElementType?: ElementType | null;
}

type ToolboxItem = {
  type: ElementType;
  name: string;
  desc: string;
  icon: IconName;
  text?: string;
};

const TOOLBOX_ITEMS: ToolboxItem[] = [
  { type: 'text', name: 'Teks statis', desc: 'Judul, label, teks tetap', icon: 'text', text: 'Teks Label' },
  { type: 'text', name: 'Variabel dinamis', desc: 'Tag otomatis dari data', icon: 'variable', text: '{{nama_variabel}}' },
  { type: 'band', name: 'Area data berulang', desc: 'Baris berulang per item', icon: 'loop' },
  { type: 'table', name: 'Tabel dinamis', desc: 'Daftar kolom dari JSON', icon: 'table' },
  { type: 'barcode', name: 'Barcode Code128', desc: 'Barcode roll kain otomatis', icon: 'barcode' },
  { type: 'line', name: 'Garis pemisah', desc: 'Garis lurus / putus-putus', icon: 'line' },
  { type: 'shape', name: 'Kotak / Lingkaran', desc: 'Bingkai persegi, persegi panjang, lingkaran', icon: 'shape' },
  { type: 'image', name: 'Gambar / Logo', desc: 'Logo brand, ikon halal, SNI', icon: 'image' },
];

const startToolboxDrag = (e: React.DragEvent, type: ElementType, text?: string) => {
  const payload = serializeToolboxDrag({ type, text });
  e.dataTransfer.setData(DND_ELEMENT_MIME, payload);
  e.dataTransfer.setData('text/plain', payload);
  e.dataTransfer.effectAllowed = 'copy';
};

const isItemActive = (item: ToolboxItem, selectedType: ElementType | null) => {
  if (!selectedType || item.type !== selectedType) return false;
  if (selectedType !== 'text') return true;
  return item.text === 'Teks Label';
};

export const ToolboxSidebar: React.FC<ToolboxSidebarProps> = ({ onAddElement, onClose, onMinimize, selectedElementType = null }) => {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return TOOLBOX_ITEMS;
    return TOOLBOX_ITEMS.filter((item) => `${item.name} ${item.desc}`.toLowerCase().includes(needle));
  }, [query]);

  return (
    <aside
      id="toolbox-panel"
      className="flex h-full max-h-full min-h-0 w-[272px] flex-col overflow-hidden border-r border-ink-200 bg-ink-0 max-xl:shadow-e3"
      aria-label="Toolbox elemen"
    >
      <div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-ink-200 bg-ink-0 px-4">
        <h2 className="font-ui text-[11px] font-bold uppercase leading-none tracking-[1.5px] text-ink-500">ELEMEN</h2>
        <div className="flex items-center gap-1">
          <span className="font-num text-[11px] leading-none text-ink-400">{String(TOOLBOX_ITEMS.length).padStart(2, '0')}</span>
          {onMinimize && (
            <IconButton size="xs" label="Sembunyikan panel elemen" onClick={onMinimize} className="ml-1 max-xl:hidden">
              <PanelLeftClose size={13} strokeWidth={2} className="text-ink-500" aria-hidden />
            </IconButton>
          )}
          {onClose && (
            <IconButton size="xs" label="Tutup toolbox" onClick={onClose} className="ml-1 xl:hidden">
              <X size={13} />
            </IconButton>
          )}
        </div>
      </div>

      <div className="flex w-full shrink-0 px-2 pb-1.5 pt-2.5">
        <div className="flex h-8 w-full items-center gap-2 rounded-control border border-ink-200 bg-ink-25 px-2.5 focus-within:border-brand-400 focus-within:ring-1 focus-within:ring-brand-400">
          <Search size={13} strokeWidth={2} className="shrink-0 text-ink-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari elemen"
            aria-label="Cari elemen"
            className="min-w-0 flex-1 bg-transparent font-ui text-[12px] text-ink-800 outline-none placeholder:text-ink-400"
          />
        </div>
      </div>

      <div className="scroll-thin min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain px-2 pb-2.5 pt-0.5">
        {filteredItems.map((item) => {
          const active = isItemActive(item, selectedElementType);
          return (
            <button
              key={`${item.name}`}
              type="button"
              draggable
              onDragStart={(e) => startToolboxDrag(e, item.type, item.text)}
              onClick={() => onAddElement(item.type, item.text)}
              title="Drag ke kanvas atau klik untuk menambah"
              className={`flex h-11 w-full shrink-0 cursor-grab items-center gap-2.5 rounded-control px-2 text-left outline-none transition-colors active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-brand-400 ${
                active ? 'bg-brand-100' : 'hover:bg-ink-50'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-control ${
                  active ? 'bg-brand-700 text-ink-0' : 'border border-ink-200 bg-ink-25 text-ink-600'
                }`}
                aria-hidden="true"
              >
                <Icon name={item.icon} size={14} />
              </span>
              <span className="flex min-w-0 flex-col gap-px">
                <span className={`truncate font-ui text-[13px] font-semibold ${active ? 'text-brand-900' : 'text-ink-800'}`}>{item.name}</span>
                <span className="truncate font-ui text-[11px] leading-tight text-ink-400">{item.desc}</span>
              </span>
            </button>
          );
        })}
        {filteredItems.length === 0 && <p className="px-2 py-4 font-ui text-[11px] text-ink-400">Tidak ada elemen yang cocok.</p>}
      </div>
    </aside>
  );
};
