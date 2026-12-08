import {
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  Barcode,
  Circle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  Lock,
  Minus,
  MousePointer2,
  Layers,
  PanelLeft,
  PanelRight,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Search,
  Shapes,
  SlidersHorizontal,
  Square,
  Table,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Trash2,
  Type,
  Undo2,
  Redo2,
  Upload,
  Variable,
  X,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';
import React from 'react';

export type IconName =
  | 'menu'
  | 'settings'
  | 'panelLeft'
  | 'panelRight'
  | 'layers'
  | 'undo'
  | 'redo'
  | 'eye'
  | 'folder'
  | 'reset'
  | 'download'
  | 'upload'
  | 'save'
  | 'trash'
  | 'copy'
  | 'close'
  | 'plus'
  | 'minus'
  | 'chevronDown'
  | 'search'
  | 'grip'
  | 'loop'
  | 'table'
  | 'barcode'
  | 'line'
  | 'image'
  | 'text'
  | 'variable'
  | 'lock'
  | 'pointer'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'alignTop'
  | 'alignMiddle'
  | 'alignBottom'
  | 'shape'
  | 'square'
  | 'circle'
  | 'check'
  | 'book';

const GLYPHS: Record<IconName, LucideIcon> = {
  menu: SlidersHorizontal,
  settings: SlidersHorizontal,
  panelLeft: PanelLeft,
  panelRight: PanelRight,
  layers: Layers,
  undo: Undo2,
  redo: Redo2,
  eye: Eye,
  folder: FolderOpen,
  reset: RotateCcw,
  download: Download,
  upload: Upload,
  save: Save,
  trash: Trash2,
  copy: Copy,
  close: X,
  plus: Plus,
  minus: Minus,
  chevronDown: ChevronDown,
  search: Search,
  grip: GripVertical,
  loop: Repeat,
  table: Table,
  barcode: Barcode,
  line: Minus,
  image: ImageIcon,
  text: Type,
  variable: Variable,
  lock: Lock,
  pointer: MousePointer2,
  alignLeft: TextAlignStart,
  alignCenter: TextAlignCenter,
  alignRight: TextAlignEnd,
  alignTop: AlignVerticalJustifyStart,
  alignMiddle: AlignVerticalJustifyCenter,
  alignBottom: AlignVerticalJustifyEnd,
  shape: Shapes,
  square: Square,
  circle: Circle,
  check: Check,
  book: BookOpen,
};

export const FILE_ICON: LucideIcon = FolderOpen;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/** Slot kotak tetap agar semua ikon punya bobot visual sama di dalam daftar/toolbar. */
export const IconBox: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span
    className={
      className
        ? `flex h-7 w-7 shrink-0 items-center justify-center rounded-control ${className}`
        : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-control'
    }
  >
    {children}
  </span>
);

export const Icon: React.FC<IconProps> = ({ name, size = 14, className, strokeWidth }) => {
  const Glyph = GLYPHS[name];
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth ?? (size <= 16 ? 2 : 1.75)}
      className={className ? `shrink-0 ${className}` : 'shrink-0'}
      aria-hidden="true"
    />
  );
};

/** Ikon + label dalam satu flex row. */
export const IconText: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={className ? `inline-flex items-center gap-1.5 ${className}` : 'inline-flex items-center gap-1.5'}>{children}</span>
);
