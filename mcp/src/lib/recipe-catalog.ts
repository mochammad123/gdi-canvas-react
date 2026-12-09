import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type LayoutProfile = 'label' | 'struk' | 'a4';

export type RecipeMeta = {
  recipeId: string;
  profile: LayoutProfile;
  paperPresetId: string;
  title: string;
  whenToUse: string;
  fileName: string;
};

export const RECIPE_CATALOG: RecipeMeta[] = [
  {
    recipeId: 'label_80x30',
    profile: 'label',
    paperPresetId: 'label',
    title: 'Label kain 80×30 mm',
    whenToUse: 'Label kecil tetap: teks + barcode, tanpa pagination atau printRegion.',
    fileName: 'label_80x30.json',
  },
  {
    recipeId: 'struk_80_auto',
    profile: 'struk',
    paperPresetId: 'struk',
    title: 'Struk kasir 80 mm auto-height',
    whenToUse: 'Roll struk: lebar 80 mm, auto_height + band baris item, tanpa pagination A4.',
    fileName: 'struk_80_auto.json',
  },
  {
    recipeId: 'a4_portrait_table',
    profile: 'a4',
    paperPresetId: 'a4-portrait',
    title: 'A4 portrait — satu tabel + pagination',
    whenToUse: 'Daftar/laporan satu tabel flat dengan header/footer halaman.',
    fileName: 'a4_portrait_table.json',
  },
  {
    recipeId: 'form_a4_landscape_band',
    profile: 'a4',
    paperPresetId: 'a4-landscape',
    title: 'Formulir A4 landscape (band + tabel nested)',
    whenToUse: 'Master-detail: band items[] + tabel suppliers[] per barang; pagination pada band flow.',
    fileName: 'form_a4_landscape_band.json',
  },
];

const PROFILE_HINTS: Record<LayoutProfile, string[]> = {
  label: [
    'Ukuran fixed kecil (~80×30 mm); margin ~2 mm; jangan set pagination atau printRegion.',
    'Barcode: width/height eksplisit (mm). Font teks 9–12 px tipikal.',
  ],
  struk: ['auto_height: true, lebar 80 mm; konten stack vertikal.', 'Band untuk baris item; pertimbangkan auto_cut untuk roll.'],
  a4: [
    'paper_size A4 + orientation; pagination.enabled + tableElementId (tabel atau band flow).',
    'printRegion: pageHeader / flow / lastPageOnly / pageFooter — lihat go-gdi-printer README_API_CONTRACT.',
    'Σ lebar kolom tabel ≈ lebar area konten (~190 mm portrait, ~277 mm landscape dengan margin 10).',
  ],
};

const recipesDir = (): string => path.join(path.dirname(fileURLToPath(import.meta.url)), '../../recipes');

export const listRecipeCatalog = (): { recipes: RecipeMeta[]; profileHints: typeof PROFILE_HINTS } => ({
  recipes: RECIPE_CATALOG,
  profileHints: PROFILE_HINTS,
});

export const loadRecipeTemplate = (
  recipeId: string
): { ok: true; meta: RecipeMeta; template: Record<string, unknown> } | { ok: false; message: string } => {
  const meta = RECIPE_CATALOG.find((r) => r.recipeId === recipeId);
  if (!meta) {
    return { ok: false, message: `Unknown recipeId: ${recipeId}. Call get_layout_recipe with list: true for catalog.` };
  }
  const abs = path.join(recipesDir(), meta.fileName);
  if (!fs.existsSync(abs)) {
    return { ok: false, message: `Recipe file missing on server: ${meta.fileName}` };
  }
  try {
    const template = JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, unknown>;
    return { ok: true, meta, template };
  } catch {
    return { ok: false, message: `Failed to parse recipe file: ${meta.fileName}` };
  }
};

export const recipeSpecificHints = (meta: RecipeMeta): string[] => {
  const base = [...(PROFILE_HINTS[meta.profile] ?? [])];
  if (meta.recipeId === 'form_a4_landscape_band') {
    base.push(
      'Token di dalam band items[] (mis. nama_barang); token di tabel suppliers[] nested di sample items[].suppliers[].',
      'pagination.tableElementId harus id band flow (item_band), bukan id tabel nested.'
    );
  }
  if (meta.recipeId === 'label_80x30') {
    base.push('Pecah label/kolom/nilai jadi elemen terpisah; beri width pada teks nilai agar mudah diseleksi di canvas.');
  }
  return base;
};
