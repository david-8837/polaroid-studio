export interface FilmEffects {
  grain: number;
  warmth: number;
  contrast: number;
  fade: number;
  vignette: number;
  blur: number;
}

export interface Imperfections {
  dust: number;
  scratches: number;
  lightLeaks: number;
  filmBurn: number;
  chemicalStains: number;
}

export interface FilmProfile {
  colorShift: { r: number; g: number; b: number };
  saturation: number;
  blackLevel: number;
  highlightCompression: number;
  shadowTint: { r: number; g: number; b: number };
  highlightTint: { r: number; g: number; b: number };
}

export interface FilmPreset {
  id: string;
  name: string;
  description: string;
  effects: FilmEffects;
  imperfections: Imperfections;
  profile: FilmProfile;
  colorTint: string;
  preview: string;
}

export type FilmPresetKey = 'classic' | 'vintage70s' | 'disposable90s' | 'kodak' | 'fuji' | 'faded' | 'dreamy' | 'flashPolaroid';

export type FontStyle = 'caveat' | 'marker' | 'patrick';
export type TextAlign = 'left' | 'center' | 'right';
export type CaptionSize = 'small' | 'medium' | 'large';

export interface CaptionSettings {
  text: string;
  font: FontStyle;
  align: TextAlign;
  size: CaptionSize;
}

export interface DateSettings {
  enabled: boolean;
  date: Date;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EffectSettings {
  grain: number;
  warmth: number;
  contrast: number;
  fade: number;
  vignette: number;
  blur: number;
}

export interface ImperfectionSettings {
  dust: number;
  scratches: number;
  lightLeaks: number;
  filmBurn: number;
  chemicalStains: number;
}
