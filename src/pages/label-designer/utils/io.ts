import { LabelTemplate, TemplatePreset } from '../types';
import { normalizePaperPadding } from './paper-layout';
import { STORAGE_KEY_PRESETS } from '../constants';

/** Membersihkan format template agar angka numerik valid. */
export const sanitizeTemplate = (template: LabelTemplate): LabelTemplate => ({
  ...template,
  width_mm: Number(template.width_mm) || 80,
  height_mm: Number(template.height_mm) || 30,
  auto_height: template.auto_height ?? false,
  auto_cut: template.auto_cut ?? false,
  paper_size: template.paper_size,
  orientation: template.orientation,
  paper_padding_mm: normalizePaperPadding(template.paper_padding_mm),
  pagination: template.pagination,
  elements: template.elements.map((el) => {
    const { locked: _locked, ...rest } = el;
    return {
      ...rest,
      x: Number(el.x) || 0,
      y: Number(el.y) || 0,
      fontSize: el.fontSize !== undefined ? Number(el.fontSize) || 10 : undefined,
      width: el.width !== undefined ? Number(el.width) || (el.type === 'line' ? 76 : el.type === 'shape' ? 20 : 34) : undefined,
      height: el.height !== undefined ? Number(el.height) || (el.type === 'shape' ? 20 : 7.5) : undefined,
    };
  }),
});

/** Slug aman untuk nama file export dari nama dokumen. */
export const slugifyTemplateFilename = (name: string, fallback = 'layout_template'): string => {
  const slug = (name || fallback)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '_');
  return slug || fallback;
};

/** Mengunduh template sebagai file JSON. */
export const downloadTemplateJson = (template: LabelTemplate, filename?: string) => {
  const safeName = slugifyTemplateFilename(template.name ?? '');
  const targetFilename = filename || `${safeName}.json`;

  const cleanTemplate = sanitizeTemplate(template);
  const jsonStr = JSON.stringify(cleanTemplate, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = targetFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/** Membaca dan memvalidasi file JSON template yang diunggah. */
export const parseTemplateJson = (file: File, onSuccess: (template: LabelTemplate) => void, onError: (errorMsg: string) => void) => {
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target?.result as string);
      if (parsed.width_mm && parsed.height_mm && Array.isArray(parsed.elements)) {
        onSuccess(parsed);
      } else {
        onError('Format JSON template tidak valid.');
      }
    } catch (err) {
      onError('Gagal membaca file JSON: ' + err);
    }
  };
  reader.readAsText(file);
};

/** Membaca dan memvalidasi file JSON preset yang diunggah sama seperti template. */
export const parsePresetJson = (file: File, onSuccess: (template: LabelTemplate) => void, onError: (errorMsg: string) => void) => {
  parseTemplateJson(file, onSuccess, (errorMsg) => onError(errorMsg.replace('template', 'preset')));
};

/** Memeriksa bentuk dasar sebuah objek preset. */
export const isValidPreset = (preset: unknown): preset is TemplatePreset =>
  !!preset &&
  typeof (preset as TemplatePreset).id === 'string' &&
  !!(preset as TemplatePreset).template &&
  typeof (preset as TemplatePreset).template.name === 'string' &&
  !!(preset as TemplatePreset).template.width_mm &&
  !!(preset as TemplatePreset).template.height_mm &&
  Array.isArray((preset as TemplatePreset).template.elements);

/** Membaca daftar preset tersimpan dari localStorage, membuang item korup. */
export const readStoredPresets = (): TemplatePreset[] => {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidPreset);
  } catch {
    return [];
  }
};
