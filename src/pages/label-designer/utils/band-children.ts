import { LabelElement, LabelTemplate } from '../types';

export const bandDesignHeight = (band: LabelElement): number => band.height || 8;

export const collectBandChildren = (template: LabelTemplate, band: LabelElement): LabelElement[] => {
  const bh = bandDesignHeight(band);
  return template.elements.filter(
    (el) => el.id !== band.id && el.type !== 'band' && (el.bandId === band.id || (el.y >= band.y && el.y < band.y + bh))
  );
};
