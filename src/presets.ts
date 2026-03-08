import { FilmPreset, FilmPresetKey } from './types';

// Film presets as a record for easy key access
export const filmPresets: Record<FilmPresetKey, FilmPreset> = {
  classic: {
    id: 'classic',
    name: 'Classic Polaroid',
    description: 'Authentic SX-70 look',
    effects: {
      grain: 0.35,
      warmth: 0.45,
      contrast: 0.42,
      fade: 0.30,
      vignette: 0.45,
      blur: 0.12,
    },
    imperfections: {
      dust: 0.25,
      scratches: 0.15,
      lightLeaks: 0.20,
      filmBurn: 0.12,
      chemicalStains: 0.08,
    },
    profile: {
      colorShift: { r: 1.03, g: 1.0, b: 0.94 },
      saturation: 0.82,
      blackLevel: 0.10,
      highlightCompression: 0.88,
      shadowTint: { r: 0.94, g: 1.0, b: 1.06 },
      highlightTint: { r: 1.06, g: 1.02, b: 0.94 },
    },
    colorTint: 'rgba(255, 248, 235, 0.12)',
    preview: 'linear-gradient(135deg, #fef9f0 0%, #f5ebe0 100%)',
  },
  vintage70s: {
    id: 'vintage70s',
    name: 'Vintage 70s',
    description: 'Warm nostalgic tones',
    effects: {
      grain: 0.55,
      warmth: 0.65,
      contrast: 0.35,
      fade: 0.50,
      vignette: 0.55,
      blur: 0.18,
    },
    imperfections: {
      dust: 0.45,
      scratches: 0.35,
      lightLeaks: 0.30,
      filmBurn: 0.25,
      chemicalStains: 0.20,
    },
    profile: {
      colorShift: { r: 1.08, g: 1.02, b: 0.88 },
      saturation: 0.72,
      blackLevel: 0.15,
      highlightCompression: 0.80,
      shadowTint: { r: 1.0, g: 0.95, b: 0.90 },
      highlightTint: { r: 1.10, g: 1.04, b: 0.90 },
    },
    colorTint: 'rgba(255, 190, 80, 0.18)',
    preview: 'linear-gradient(135deg, #d4a574 0%, #c48b5c 100%)',
  },
  disposable90s: {
    id: 'disposable90s',
    name: '90s Disposable',
    description: 'Flash party vibes',
    effects: {
      grain: 0.45,
      warmth: 0.30,
      contrast: 0.55,
      fade: 0.28,
      vignette: 0.40,
      blur: 0.15,
    },
    imperfections: {
      dust: 0.30,
      scratches: 0.25,
      lightLeaks: 0.35,
      filmBurn: 0.15,
      chemicalStains: 0.10,
    },
    profile: {
      colorShift: { r: 0.98, g: 1.04, b: 1.0 },
      saturation: 0.90,
      blackLevel: 0.06,
      highlightCompression: 0.95,
      shadowTint: { r: 0.96, g: 1.02, b: 1.0 },
      highlightTint: { r: 1.02, g: 1.04, b: 0.98 },
    },
    colorTint: 'rgba(180, 255, 180, 0.08)',
    preview: 'linear-gradient(135deg, #b8e6c1 0%, #98d4a5 100%)',
  },
  kodak: {
    id: 'kodak',
    name: 'Kodak Film',
    description: 'Golden warmth',
    effects: {
      grain: 0.30,
      warmth: 0.55,
      contrast: 0.50,
      fade: 0.22,
      vignette: 0.35,
      blur: 0.10,
    },
    imperfections: {
      dust: 0.20,
      scratches: 0.15,
      lightLeaks: 0.18,
      filmBurn: 0.10,
      chemicalStains: 0.08,
    },
    profile: {
      colorShift: { r: 1.06, g: 1.02, b: 0.92 },
      saturation: 0.88,
      blackLevel: 0.08,
      highlightCompression: 0.90,
      shadowTint: { r: 1.02, g: 0.98, b: 0.94 },
      highlightTint: { r: 1.08, g: 1.04, b: 0.92 },
    },
    colorTint: 'rgba(255, 210, 160, 0.14)',
    preview: 'linear-gradient(135deg, #ffd89b 0%, #e8b860 100%)',
  },
  fuji: {
    id: 'fuji',
    name: 'Fuji Film',
    description: 'Cool tones with punch',
    effects: {
      grain: 0.25,
      warmth: 0.35,
      contrast: 0.55,
      fade: 0.20,
      vignette: 0.32,
      blur: 0.08,
    },
    imperfections: {
      dust: 0.18,
      scratches: 0.12,
      lightLeaks: 0.15,
      filmBurn: 0.08,
      chemicalStains: 0.06,
    },
    profile: {
      colorShift: { r: 0.98, g: 1.02, b: 1.04 },
      saturation: 0.92,
      blackLevel: 0.06,
      highlightCompression: 0.92,
      shadowTint: { r: 0.95, g: 1.0, b: 1.05 },
      highlightTint: { r: 1.0, g: 1.02, b: 1.02 },
    },
    colorTint: 'rgba(160, 220, 200, 0.1)',
    preview: 'linear-gradient(135deg, #a8d8d0 0%, #8fc8c0 100%)',
  },
  faded: {
    id: 'faded',
    name: 'Faded Memories',
    description: 'Decades-old prints',
    effects: {
      grain: 0.45,
      warmth: 0.50,
      contrast: 0.32,
      fade: 0.60,
      vignette: 0.55,
      blur: 0.22,
    },
    imperfections: {
      dust: 0.50,
      scratches: 0.40,
      lightLeaks: 0.25,
      filmBurn: 0.30,
      chemicalStains: 0.35,
    },
    profile: {
      colorShift: { r: 1.04, g: 1.02, b: 0.94 },
      saturation: 0.65,
      blackLevel: 0.18,
      highlightCompression: 0.75,
      shadowTint: { r: 1.0, g: 0.98, b: 0.94 },
      highlightTint: { r: 1.06, g: 1.02, b: 0.96 },
    },
    colorTint: 'rgba(255, 235, 215, 0.22)',
    preview: 'linear-gradient(135deg, #e8dcd0 0%, #d4c8b8 100%)',
  },
  dreamy: {
    id: 'dreamy',
    name: 'Dreamy Analog',
    description: 'Soft ethereal glow',
    effects: {
      grain: 0.28,
      warmth: 0.45,
      contrast: 0.38,
      fade: 0.42,
      vignette: 0.45,
      blur: 0.28,
    },
    imperfections: {
      dust: 0.15,
      scratches: 0.10,
      lightLeaks: 0.35,
      filmBurn: 0.20,
      chemicalStains: 0.12,
    },
    profile: {
      colorShift: { r: 1.02, g: 1.0, b: 0.98 },
      saturation: 0.78,
      blackLevel: 0.12,
      highlightCompression: 0.82,
      shadowTint: { r: 0.98, g: 0.98, b: 1.02 },
      highlightTint: { r: 1.04, g: 1.02, b: 1.0 },
    },
    colorTint: 'rgba(255, 220, 240, 0.12)',
    preview: 'linear-gradient(135deg, #ffe8f0 0%, #ffd0e0 100%)',
  },
  flashPolaroid: {
    id: 'flashPolaroid',
    name: 'Flash Polaroid',
    description: 'Indoor flash snapshot',
    effects: {
      // Medium film grain for authentic texture
      grain: 0.38,
      // Slightly cool temperature (lower warmth)
      warmth: 0.25,
      // Soft contrast for flash photography look
      contrast: 0.40,
      // Faded blacks characteristic of flash photos
      fade: 0.35,
      // Slight vignette around edges
      vignette: 0.38,
      // Slight optical blur for vintage lens feel
      blur: 0.15,
    },
    imperfections: {
      // Light dust particles
      dust: 0.22,
      // Subtle scratches
      scratches: 0.12,
      // Minimal light leaks (flash dominates)
      lightLeaks: 0.08,
      // No film burn (flash exposure is controlled)
      filmBurn: 0.05,
      // Light chemical stains for film texture
      chemicalStains: 0.10,
    },
    profile: {
      // Slight green tint characteristic of indoor flash
      colorShift: { r: 0.96, g: 1.04, b: 1.02 },
      // Reduced saturation for flash-washed look
      saturation: 0.75,
      // Lifted blacks (flash fills shadows)
      blackLevel: 0.14,
      // Strong highlight compression (flash blows out highlights)
      highlightCompression: 0.70,
      // Cool shadow tint
      shadowTint: { r: 0.94, g: 0.98, b: 1.04 },
      // Bright, slightly cool highlights (flash reflection)
      highlightTint: { r: 1.0, g: 1.02, b: 1.04 },
    },
    // Subtle cool green tint overlay
    colorTint: 'rgba(200, 230, 210, 0.10)',
    // Preview gradient with cool flash tones
    preview: 'linear-gradient(135deg, #e8f4f0 0%, #d0e8e0 50%, #f8f8f8 100%)',
  },
};


