export type ElementType = 'text' | 'barcode' | 'line' | 'image' | 'table' | 'band' | 'shape';

export type PrintRegion = 'pageHeader' | 'pageFooter' | 'firstPageOnly' | 'lastPageOnly' | 'flow';

export type PaginationConfig = {
  enabled?: boolean;
  repeatTableHeader?: boolean;
  tableElementId?: string;
};

export type PaperOrientation = 'portrait' | 'landscape';
export type TextAlign = 'left' | 'center' | 'right';
export type TextValign = 'top' | 'middle' | 'bottom';
export type ShapeKind = 'rect' | 'circle';
export type CellShape = 'box' | 'circle';

export interface TableColumn {
  key: string; // e.g. "kain", "qty", "harga"
  title: string; // e.g. "Nama Kain", "Qty"
  width: number; // in mm
  align?: TextAlign; // 'left' | 'center' | 'right' (data cell)
  headerAlign?: TextAlign; // 'left' | 'center' | 'right' (header cell)
  valign?: TextValign; // posisi vertikal teks sel data (default: 'middle')
  headerValign?: TextValign; // posisi vertikal teks header kolom (default: 'middle')
  cellShape?: CellShape; // sel body digambar sebagai kotak/lingkaran (outline)
  cellShapeWidth?: number; // lebar bentuk dalam mm; 0/kosong = otomatis
  cellShapeHeight?: number; // tinggi bentuk dalam mm; 0/kosong = otomatis
}

export interface LabelElement {
  id: string;
  type: ElementType;
  x: number; // in mm
  y: number; // in mm
  text?: string;
  fontSize?: number; // in px (e.g. 9, 10, 12, 14, 16)
  fontFamily?: string; // 'Arial' | 'Tahoma' | 'Verdana' | 'Courier New'
  bold?: boolean;
  align?: TextAlign; // 'left' | 'center' | 'right'
  width?: number; // in mm (barcode, line, image, area teks, atau lebar tabel/band)
  height?: number; // in mm (barcode, image, area teks, atau tinggi tabel/band)
  dashed?: boolean; // for line
  dot_width?: number; // 1: Padat, 2: Standar, 3: Renggang
  locked?: boolean; // kunci posisi/ukuran
  src?: string; // Path file, URL, Base64 (data:image/...) atau tag variabel {{logo}}
  // Properti Band / Area Data Berulang:
  bandId?: string; // ID band jika elemen ini berada di dalam Area Data Berulang
  dataKey?: string; // Nama field array JSON (default: "data")
  itemGapMm?: number; // band: jarak vertikal antar item (mm), setelah tabel penawaran
  // Properti Tabel Dinamis:
  columns?: TableColumn[]; // Daftar kolom tabel
  rowHeight?: number; // Tinggi tiap baris dalam mm (default: 5.5)
  autoRowHeight?: boolean; // true = tinggi baris otomatis menyesuaikan isi teks (word-wrap), false = fixed
  cellPadding?: number; // Padding sel tabel dalam mm (default: 1.0)
  headerAlign?: TextAlign; // Default perataan teks header tabel ('left' | 'center' | 'right')
  showHeader?: boolean; // Tampilkan header judul kolom
  fullBorder?: boolean; // Tampilkan garis penuh di seluruh sel tabel
  // Properti Shape (kotak / lingkaran):
  shape?: ShapeKind; // 'rect' | 'circle'
  printRegion?: PrintRegion;
}

export type PaperPaddingMm = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

export interface LabelTemplate {
  name: string;
  width_mm: number;
  height_mm: number;
  paper_size?: string;
  orientation?: PaperOrientation;
  auto_height?: boolean; // true = panjang kertas dinamis mengikuti isi data
  auto_cut?: boolean; // true = otomatis potong kertas di akhir dokumen
  paper_padding_mm?: PaperPaddingMm;
  pagination?: PaginationConfig;
  elements: LabelElement[];
}

export interface TemplatePreset {
  id: string;
  template: LabelTemplate;
  createdAt: string;
}

export type SavedLayout = {
  id: string;
  template: LabelTemplate;
  createdAt: string;
  updatedAt: string;
};

export interface TagItem {
  label: string;
  tag: string;
  isCustom?: boolean;
}

export interface ZoomOption {
  label: string;
  value: number;
}

export interface PaperSizeOption {
  id: string;
  label: string;
  width_mm: number;
  height_mm: number; // untuk Struk dipakai sebagai tinggi minimum saat auto_height aktif
  auto_height: boolean;
}

/** Data baris untuk token preview ({{key}} → value, termasuk nested band/tabel). */
export interface TokenData {
  [key: string]: string | number | boolean | TokenData | TokenData[] | null | undefined;
}
