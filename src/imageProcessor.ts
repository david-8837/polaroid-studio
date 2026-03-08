import { FilmEffects, Imperfections, CropArea, FilmPresetKey } from './types';

// Re-export FilmProfile type for compatibility
export type { FilmEffects, Imperfections, CropArea };

// Seeded random for reproducible imperfections per image
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }
}

// Generate unique seed from image data
function generateImageSeed(imageData: ImageData): number {
  let seed = 0;
  const step = Math.floor(imageData.data.length / 100);
  for (let i = 0; i < imageData.data.length; i += step) {
    seed = (seed + imageData.data[i]) & 0xffffffff;
  }
  return seed || Date.now();
}

export function detectFaces(imageData: ImageData): { x: number; y: number; width: number; height: number }[] {
  const { data, width, height } = imageData;
  const skinPixels: { x: number; y: number }[] = [];

  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Enhanced skin tone detection
      if (r > 95 && g > 40 && b > 20 &&
        r > g && r > b &&
        Math.abs(r - g) > 15 &&
        r - g > 15 && r - b > 15) {
        skinPixels.push({ x, y });
      }
    }
  }

  if (skinPixels.length < 10) return [];

  let minX = width, maxX = 0, minY = height, maxY = 0;
  for (const p of skinPixels) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }

  return [{
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }];
}

export function detectSubject(imageData: ImageData): CropArea {
  const { data, width, height } = imageData;
  const edgeMap: number[] = new Array(width * height).fill(0);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;
      const top = ((y - 1) * width + x) * 4;
      const bottom = ((y + 1) * width + x) * 4;

      const gx = Math.abs(data[right] - data[left]) +
        Math.abs(data[right + 1] - data[left + 1]) +
        Math.abs(data[right + 2] - data[left + 2]);

      const gy = Math.abs(data[bottom] - data[top]) +
        Math.abs(data[bottom + 1] - data[top + 1]) +
        Math.abs(data[bottom + 2] - data[top + 2]);

      edgeMap[y * width + x] = gx + gy;
    }
  }

  const gridSize = 8;
  const cellWidth = Math.floor(width / gridSize);
  const cellHeight = Math.floor(height / gridSize);
  let maxDensity = 0;
  let maxCell = { x: gridSize / 2, y: gridSize / 2 };

  for (let cy = 0; cy < gridSize; cy++) {
    for (let cx = 0; cx < gridSize; cx++) {
      let density = 0;
      for (let py = cy * cellHeight; py < (cy + 1) * cellHeight; py++) {
        for (let px = cx * cellWidth; px < (cx + 1) * cellWidth; px++) {
          density += edgeMap[py * width + px] || 0;
        }
      }
      const centerBias = 1 - (Math.abs(cx - gridSize / 2) + Math.abs(cy - gridSize / 2)) / gridSize * 0.3;
      density *= centerBias;

      if (density > maxDensity) {
        maxDensity = density;
        maxCell = { x: cx, y: cy };
      }
    }
  }

  const faces = detectFaces(imageData);
  if (faces.length > 0) {
    const face = faces[0];
    const centerX = face.x + face.width / 2;
    const centerY = face.y + face.height / 2;
    const size = Math.min(width, height);

    return {
      x: Math.max(0, Math.min(width - size, centerX - size / 2)),
      y: Math.max(0, Math.min(height - size, centerY - size / 2)),
      width: size,
      height: size
    };
  }

  const centerX = (maxCell.x + 0.5) * cellWidth;
  const centerY = (maxCell.y + 0.5) * cellHeight;
  const size = Math.min(width, height);

  return {
    x: Math.max(0, Math.min(width - size, centerX - size / 2)),
    y: Math.max(0, Math.min(height - size, centerY - size / 2)),
    width: size,
    height: size
  };
}

export function applySmartCrop(
  _canvas: HTMLCanvasElement,
  image: HTMLImageElement
): CropArea {
  const analysisSize = 200;
  const analysisCanvas = document.createElement('canvas');
  const analysisCtx = analysisCanvas.getContext('2d')!;

  const scale = Math.min(analysisSize / image.width, analysisSize / image.height);
  analysisCanvas.width = image.width * scale;
  analysisCanvas.height = image.height * scale;

  analysisCtx.drawImage(image, 0, 0, analysisCanvas.width, analysisCanvas.height);
  const imageData = analysisCtx.getImageData(0, 0, analysisCanvas.width, analysisCanvas.height);

  const crop = detectSubject(imageData);

  return {
    x: crop.x / scale,
    y: crop.y / scale,
    width: crop.width / scale,
    height: crop.height / scale
  };
}

// ==========================================
// AUTHENTIC POLAROID FILM SIMULATION
// ==========================================

interface ColorScienceParams {
  warmth: number;       // 0-100
  desaturation: number; // 0-100
  blackLift: number;    // 0-100
  contrast: number;     // -100 to 100
}

// 1. COLOR SCIENCE - Authentic analog color grading
function applyColorScience(
  data: Uint8ClampedArray,
  params: ColorScienceParams
): void {
  const warmthFactor = params.warmth / 100;
  const desatFactor = params.desaturation / 100;
  const blackLift = params.blackLift / 100 * 25; // Max 25 level lift
  const contrastFactor = 1 + params.contrast / 200; // Range 0.5 to 1.5

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // === WARM WHITE BALANCE ===
    // Reduce blue tones, boost warm tones
    r = r + warmthFactor * 12;
    g = g + warmthFactor * 8;
    b = b - warmthFactor * 18;

    // === BOOST GREEN/YELLOW TONES ===
    // Characteristic Polaroid color shift
    const yellowBoost = warmthFactor * 6;
    r = r + yellowBoost;
    g = g + yellowBoost * 1.2;

    // === DESATURATION ===
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = r + (gray - r) * desatFactor * 0.3;
    g = g + (gray - g) * desatFactor * 0.3;
    b = b + (gray - b) * desatFactor * 0.3;

    // === LIFT BLACK LEVELS ===
    // Polaroid films don't have true blacks
    const liftAmount = blackLift * (1 - Math.max(r, g, b) / 255);
    r = r + liftAmount;
    g = g + liftAmount;
    b = b + liftAmount;

    // === SOFTEN CONTRAST ===
    // Apply S-curve with softer midtones
    r = ((r / 255 - 0.5) * contrastFactor + 0.5) * 255;
    g = ((g / 255 - 0.5) * contrastFactor + 0.5) * 255;
    b = ((b / 255 - 0.5) * contrastFactor + 0.5) * 255;

    // === SUBTLE YELLOW TINT ===
    // Overall warm cast typical of instant film
    r = r + warmthFactor * 4;
    g = g + warmthFactor * 3;
    b = b - warmthFactor * 3;

    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }
}

// FLASH POLAROID SIMULATION
// Simulates indoor flash photography with instant film
function applyFlashSimulation(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number = 100
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const centerX = width / 2;
  const centerY = height / 2;
  const maxDist = Math.sqrt(centerX * centerX + centerY * centerY);

  // Flash parameters
  const flashIntensity = intensity / 100;
  const flashFalloff = 0.6; // How quickly flash falls off from center

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      // Calculate distance from center (flash source)
      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const normalizedDist = dist / maxDist;

      // === FLASH LIGHTING SIMULATION ===
      // Bright center, darker edges (inverse vignette for flash)
      const flashBrightness = Math.pow(1 - normalizedDist * flashFalloff, 1.5) * flashIntensity;

      // Add brightness from flash (center is brighter)
      const brightnessBoost = flashBrightness * 40;
      r = r + brightnessBoost;
      g = g + brightnessBoost;
      b = b + brightnessBoost;

      // === STRONG HIGHLIGHTS ON SKIN/SUBJECTS ===
      // Detect potential skin/face tones and boost them
      const isSkinTone = r > 100 && g > 60 && b > 50 && r > g && r > b;
      if (isSkinTone) {
        const skinBoost = flashBrightness * 25;
        r = r + skinBoost * 1.1;
        g = g + skinBoost * 0.95;
        b = b + skinBoost * 0.85;
      }

      // === DARKER BACKGROUND ===
      // Areas far from center (background) get darker
      const backgroundDarkening = Math.max(0, normalizedDist - 0.4) * 35 * flashIntensity;
      r = r - backgroundDarkening;
      g = g - backgroundDarkening;
      b = b - backgroundDarkening;

      // === COOL COLOR TEMPERATURE ===
      // Flash photos have slightly cool/neutral tone
      r = r - flashIntensity * 6;
      g = g + flashIntensity * 2;
      b = b + flashIntensity * 8;

      // === SLIGHT GREEN TINT ===
      // Indoor flash often has greenish cast from fluorescent mixing
      g = g + flashIntensity * 5;
      b = b + flashIntensity * 2;

      // === REDUCE SATURATION ===
      // Flash washes out colors slightly
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const desatAmount = 0.18 * flashIntensity;
      r = r + (gray - r) * desatAmount;
      g = g + (gray - g) * desatAmount;
      b = b + (gray - b) * desatAmount;

      // === FADED BLACKS ===
      // Flash fills in shadows, lifting black levels
      const minLevel = 12 * flashIntensity;
      r = Math.max(r, minLevel);
      g = Math.max(g, minLevel);
      b = Math.max(b, minLevel);

      // === SOFT CONTRAST ===
      // Flash photos have flatter contrast
      const contrastReduction = 0.92;
      r = ((r / 255 - 0.5) * contrastReduction + 0.5) * 255;
      g = ((g / 255 - 0.5) * contrastReduction + 0.5) * 255;
      b = ((b / 255 - 0.5) * contrastReduction + 0.5) * 255;

      // === HIGHLIGHT COMPRESSION ===
      // Bright areas get compressed (flash blowout)
      const highlightThreshold = 200;
      if (r > highlightThreshold) {
        r = highlightThreshold + (r - highlightThreshold) * 0.5;
      }
      if (g > highlightThreshold) {
        g = highlightThreshold + (g - highlightThreshold) * 0.5;
      }
      if (b > highlightThreshold) {
        b = highlightThreshold + (b - highlightThreshold) * 0.5;
      }

      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

// Apply flash-specific highlight bloom (stronger, more centered)
function applyFlashHighlightBloom(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
): void {
  if (intensity <= 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Create highlight mask
  const highlightCanvas = document.createElement('canvas');
  highlightCanvas.width = width;
  highlightCanvas.height = height;
  const highlightCtx = highlightCanvas.getContext('2d')!;
  const highlightData = highlightCtx.createImageData(width, height);

  const centerX = width / 2;
  const centerY = height / 2;
  const maxDist = Math.sqrt(centerX * centerX + centerY * centerY);

  // Extract highlights with center-weighted bias (flash origin)
  const threshold = 180;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const luminance = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

      // Center-weighted (flash comes from camera)
      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy) / maxDist;
      const centerWeight = 1 - dist * 0.3;

      if (luminance > threshold) {
        const factor = ((luminance - threshold) / (255 - threshold)) * centerWeight;
        highlightData.data[i] = data[i] * factor;
        highlightData.data[i + 1] = data[i + 1] * factor;
        highlightData.data[i + 2] = data[i + 2] * factor;
        highlightData.data[i + 3] = 255;
      }
    }
  }

  highlightCtx.putImageData(highlightData, 0, 0);

  // Stronger blur for flash bloom
  const bloomRadius = 12 + intensity / 8;
  highlightCtx.filter = `blur(${bloomRadius}px)`;
  highlightCtx.drawImage(highlightCanvas, 0, 0);
  highlightCtx.filter = 'none';

  // Blend with screen mode
  ctx.globalAlpha = intensity / 100 * 0.55;
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(highlightCanvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// Detect if preset is Flash Polaroid
function isFlashPreset(presetKey?: FilmPresetKey): boolean {
  return presetKey === 'flashPolaroid';
}

// 2. REALISTIC FILM GRAIN - Organic grain simulation
function applyRealisticGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number,
  rng: SeededRandom
): void {
  if (intensity <= 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Grain parameters for authentic look
  const grainSize = 2; // Medium grain
  const grainIntensity = intensity * 0.4;

  // Create grain pattern at lower resolution for organic look
  const grainWidth = Math.ceil(width / grainSize);
  const grainHeight = Math.ceil(height / grainSize);
  const grainPattern: number[] = [];

  for (let i = 0; i < grainWidth * grainHeight; i++) {
    // Use gaussian-like distribution for more organic grain
    const u1 = rng.next();
    const u2 = rng.next();
    const gaussian = Math.sqrt(-2 * Math.log(u1 + 0.001)) * Math.cos(2 * Math.PI * u2);
    grainPattern.push(gaussian * grainIntensity);
  }

  // Apply grain with luminance-dependent intensity
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const grainIdx = Math.floor(y / grainSize) * grainWidth + Math.floor(x / grainSize);

      const luminance = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;

      // More grain in midtones, less in shadows and highlights
      const midtoneFactor = 1 - Math.abs(luminance - 0.5) * 1.2;
      const noise = grainPattern[grainIdx] * midtoneFactor * (0.5 + rng.next() * 0.5);

      // Apply with slight color variation for realism
      data[idx] = Math.max(0, Math.min(255, data[idx] + noise * (1 + (rng.next() - 0.5) * 0.3)));
      data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + noise));
      data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + noise * (1 + (rng.next() - 0.5) * 0.2)));
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

// 3. SOFT FOCUS - Vintage lens optical softness
function applySoftFocus(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
): void {
  if (intensity <= 0) return;

  // Create soft overlay
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const tempCtx = tempCanvas.getContext('2d')!;

  // Copy current image
  tempCtx.drawImage(ctx.canvas, 0, 0);

  // Apply gaussian blur
  const blurRadius = intensity / 25; // Very subtle blur
  tempCtx.filter = `blur(${blurRadius}px)`;
  tempCtx.drawImage(tempCanvas, 0, 0);
  tempCtx.filter = 'none';

  // Blend blurred version with original using soft light
  ctx.globalAlpha = intensity / 100 * 0.35;
  ctx.globalCompositeOperation = 'soft-light';
  ctx.drawImage(tempCanvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// 4. HIGHLIGHT BLOOM - Glowing highlights like instant film
function applyHighlightBloom(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
): void {
  if (intensity <= 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Create highlight mask
  const highlightCanvas = document.createElement('canvas');
  highlightCanvas.width = width;
  highlightCanvas.height = height;
  const highlightCtx = highlightCanvas.getContext('2d')!;
  const highlightData = highlightCtx.createImageData(width, height);

  // Extract highlights
  const threshold = 200;
  for (let i = 0; i < data.length; i += 4) {
    const luminance = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    if (luminance > threshold) {
      const factor = (luminance - threshold) / (255 - threshold);
      highlightData.data[i] = data[i] * factor;
      highlightData.data[i + 1] = data[i + 1] * factor;
      highlightData.data[i + 2] = data[i + 2] * factor;
      highlightData.data[i + 3] = 255;
    }
  }

  highlightCtx.putImageData(highlightData, 0, 0);

  // Blur highlights for bloom effect
  const bloomRadius = 8 + intensity / 10;
  highlightCtx.filter = `blur(${bloomRadius}px)`;
  highlightCtx.drawImage(highlightCanvas, 0, 0);
  highlightCtx.filter = 'none';

  // Blend bloom with original
  ctx.globalAlpha = intensity / 100 * 0.5;
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(highlightCanvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// 5. AUTHENTIC VIGNETTE - Soft edge darkening
function applyAuthenticVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
): void {
  if (intensity <= 0) return;

  // Create multi-layer vignette for realism
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = Math.sqrt(centerX * centerX + centerY * centerY);

  // Outer vignette (darker edges)
  const gradient1 = ctx.createRadialGradient(
    centerX, centerY, maxRadius * 0.3,
    centerX, centerY, maxRadius
  );
  gradient1.addColorStop(0, 'rgba(0,0,0,0)');
  gradient1.addColorStop(0.5, 'rgba(0,0,0,0)');
  gradient1.addColorStop(0.8, `rgba(0,0,0,${intensity / 100 * 0.25})`);
  gradient1.addColorStop(1, `rgba(0,0,0,${intensity / 100 * 0.5})`);

  ctx.fillStyle = gradient1;
  ctx.fillRect(0, 0, width, height);

  // Warm edge tint (characteristic of some Polaroid films)
  const gradient2 = ctx.createRadialGradient(
    centerX, centerY, maxRadius * 0.5,
    centerX, centerY, maxRadius
  );
  gradient2.addColorStop(0, 'rgba(0,0,0,0)');
  gradient2.addColorStop(0.7, 'rgba(0,0,0,0)');
  gradient2.addColorStop(1, `rgba(60,30,10,${intensity / 100 * 0.15})`);

  ctx.fillStyle = gradient2;
  ctx.fillRect(0, 0, width, height);
}

// 6. ANALOG COLOR SHIFT - RGB channel separation
export function applyAnalogColorShift(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number,
  rng: SeededRandom
): void {
  if (intensity <= 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const originalData = new Uint8ClampedArray(data);

  // Random but consistent shift per image
  const redShiftX = Math.floor((rng.next() - 0.5) * intensity / 15);
  const redShiftY = Math.floor((rng.next() - 0.5) * intensity / 20);
  const blueShiftX = Math.floor((rng.next() - 0.5) * intensity / 15);
  const blueShiftY = Math.floor((rng.next() - 0.5) * intensity / 20);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      // Shift red channel
      const redX = Math.max(0, Math.min(width - 1, x + redShiftX));
      const redY = Math.max(0, Math.min(height - 1, y + redShiftY));
      const redIdx = (redY * width + redX) * 4;

      // Shift blue channel
      const blueX = Math.max(0, Math.min(width - 1, x + blueShiftX));
      const blueY = Math.max(0, Math.min(height - 1, y + blueShiftY));
      const blueIdx = (blueY * width + blueX) * 4;

      // Apply shifts
      data[idx] = originalData[redIdx]; // Red from shifted position
      // Green stays in place
      data[idx + 2] = originalData[blueIdx + 2]; // Blue from shifted position
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

// 7. RANDOM FILM IMPERFECTIONS
function applyRandomImperfections(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  imperfections: Imperfections,
  rng: SeededRandom
): void {
  // DUST PARTICLES - White/light specks
  if (imperfections.dust > 0) {
    const numParticles = Math.floor(imperfections.dust / 3) + Math.floor(rng.next() * 5);

    for (let i = 0; i < numParticles; i++) {
      const x = rng.next() * width;
      const y = rng.next() * height;
      const size = rng.next() * 2.5 + 0.5;
      const brightness = 200 + rng.next() * 55;
      const alpha = 0.2 + rng.next() * 0.4;

      ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness - 20}, ${alpha})`;
      ctx.beginPath();

      // Irregular dust shape
      if (rng.next() > 0.7) {
        // Elongated dust
        ctx.ellipse(x, y, size * 2, size * 0.5, rng.next() * Math.PI, 0, Math.PI * 2);
      } else {
        ctx.arc(x, y, size, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  // SCRATCHES - Thin vertical/diagonal lines
  if (imperfections.scratches > 0) {
    const numScratches = Math.floor(imperfections.scratches / 20) + 1;

    for (let i = 0; i < numScratches; i++) {
      const x = rng.next() * width;
      const startY = rng.next() * height * 0.2;
      const endY = startY + height * (0.3 + rng.next() * 0.6);
      const wobble = (rng.next() - 0.5) * 15;

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 + rng.next() * 0.12})`;
      ctx.lineWidth = 0.5 + rng.next() * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, startY);

      // Add slight wobble to scratch
      const midY = (startY + endY) / 2;
      ctx.quadraticCurveTo(x + wobble, midY, x + wobble * 0.5, endY);
      ctx.stroke();
    }
  }

  // LIGHT LEAKS - Colored gradients from edges
  if (imperfections.lightLeaks > 0) {
    const alpha = imperfections.lightLeaks / 100 * 0.5;
    const leakType = Math.floor(rng.next() * 4);

    ctx.globalCompositeOperation = 'screen';

    if (leakType === 0 || leakType === 2) {
      // Top-left warm leak
      const gradient1 = ctx.createRadialGradient(
        -width * 0.2, -height * 0.2, 0,
        width * 0.3, height * 0.3, width * 0.6
      );
      gradient1.addColorStop(0, `rgba(255, ${150 + rng.next() * 50}, 80, ${alpha})`);
      gradient1.addColorStop(0.5, `rgba(255, 200, 100, ${alpha * 0.3})`);
      gradient1.addColorStop(1, 'rgba(255, 200, 100, 0)');
      ctx.fillStyle = gradient1;
      ctx.fillRect(0, 0, width, height);
    }

    if (leakType === 1 || leakType === 3) {
      // Bottom-right orange/red leak
      const gradient2 = ctx.createRadialGradient(
        width * 1.1, height * 1.1, 0,
        width * 0.7, height * 0.7, width * 0.5
      );
      gradient2.addColorStop(0, `rgba(255, ${100 + rng.next() * 80}, ${50 + rng.next() * 50}, ${alpha * 0.8})`);
      gradient2.addColorStop(0.6, `rgba(255, 150, 80, ${alpha * 0.2})`);
      gradient2.addColorStop(1, 'rgba(255, 150, 80, 0)');
      ctx.fillStyle = gradient2;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  // FILM BURN - Overexposed edges
  if (imperfections.filmBurn > 0) {
    const alpha = imperfections.filmBurn / 100 * 0.4;
    const burnEdge = Math.floor(rng.next() * 4);

    ctx.globalCompositeOperation = 'screen';

    if (burnEdge === 0 || burnEdge === 2) {
      // Top burn
      const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.25);
      gradient.addColorStop(0, `rgba(255, ${220 + rng.next() * 35}, ${180 + rng.next() * 40}, ${alpha})`);
      gradient.addColorStop(0.3, `rgba(255, 230, 200, ${alpha * 0.5})`);
      gradient.addColorStop(1, 'rgba(255, 230, 200, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height * 0.25);
    }

    if (burnEdge === 1 || burnEdge === 3) {
      // Side burn
      const gradient = ctx.createLinearGradient(width, 0, width * 0.75, 0);
      gradient.addColorStop(0, `rgba(255, ${200 + rng.next() * 30}, ${150 + rng.next() * 50}, ${alpha * 0.7})`);
      gradient.addColorStop(1, 'rgba(255, 220, 180, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(width * 0.75, 0, width * 0.25, height);
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  // CHEMICAL STAINS - Uneven development marks
  if (imperfections.chemicalStains > 0) {
    const numStains = Math.floor(imperfections.chemicalStains / 30) + 1;

    for (let i = 0; i < numStains; i++) {
      const x = rng.next() * width;
      const y = rng.next() * height;
      const radius = 20 + rng.next() * 50;
      const alpha = (0.03 + rng.next() * 0.07) * (imperfections.chemicalStains / 100);

      // Irregular stain shape using multiple overlapping circles
      for (let j = 0; j < 3; j++) {
        const offsetX = (rng.next() - 0.5) * radius * 0.5;
        const offsetY = (rng.next() - 0.5) * radius * 0.5;
        const subRadius = radius * (0.5 + rng.next() * 0.5);

        const gradient = ctx.createRadialGradient(
          x + offsetX, y + offsetY, 0,
          x + offsetX, y + offsetY, subRadius
        );

        const r = Math.floor(180 + rng.next() * 50);
        const g = Math.floor(150 + rng.next() * 50);
        const b = Math.floor(80 + rng.next() * 40);

        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
        gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${alpha * 0.5})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(x - subRadius, y - subRadius, subRadius * 2, subRadius * 2);
      }
    }
  }
}

// 8. PAPER TEXTURE - Authentic Polaroid frame texture
function addAuthenticPaperTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  imageAreaTop: number,
  imageAreaHeight: number,
  rng: SeededRandom
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      // Skip the image area
      if (y >= imageAreaTop && y < imageAreaTop + imageAreaHeight) {
        const sideBorder = width * 0.06;
        if (x >= sideBorder && x < width - sideBorder) {
          continue;
        }
      }

      // Paper fiber texture - fine noise
      const fineNoise = (rng.next() - 0.5) * 6;

      // Larger paper grain
      const coarseNoise = (rng.next() - 0.5) * 3;

      // Slight yellowing variation
      const yellowVariation = rng.next() * 3;

      // Age spots (very subtle)
      const hasAgeSpot = rng.next() > 0.998;
      const ageSpotIntensity = hasAgeSpot ? rng.next() * 8 : 0;

      data[idx] = Math.max(0, Math.min(255, data[idx] + fineNoise + coarseNoise - ageSpotIntensity));
      data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + fineNoise + coarseNoise - yellowVariation - ageSpotIntensity));
      data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + fineNoise + coarseNoise - yellowVariation * 1.5 - ageSpotIntensity));
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Add subtle emboss effect for paper texture depth
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const tempCtx = tempCanvas.getContext('2d')!;
  tempCtx.drawImage(ctx.canvas, 0, 0);

  ctx.globalAlpha = 0.02;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(tempCanvas, 1, 1);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// Main film effects application
export function applyFilmEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effects: FilmEffects,
  imperfections: Imperfections,
  presetKey?: FilmPresetKey
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const rng = new SeededRandom(generateImageSeed(imageData));

  // Check if this is the Flash Polaroid preset
  const isFlash = isFlashPreset(presetKey);

  if (isFlash) {
    // === FLASH POLAROID PROCESSING PIPELINE ===
    ctx.putImageData(imageData, 0, 0);

    // 1. Apply flash lighting simulation (subtle)
    applyFlashSimulation(ctx, width, height, 60);

    // 2. Apply flash-specific highlight bloom (gentle)
    applyFlashHighlightBloom(ctx, width, height, 20);

    // 3. Apply very slight optical blur
    applySoftFocus(ctx, width, height, effects.blur * 0.3);

    // 4. Apply subtle film grain
    applyRealisticGrain(ctx, width, height, effects.grain * 0.35, rng);

    // 5. Apply subtle vignette
    applyAuthenticVignette(ctx, width, height, effects.vignette * 0.4);

    // 6. Apply light imperfections (very subtle)
    applyRandomImperfections(ctx, width, height, {
      dust: imperfections.dust * 0.3,
      scratches: imperfections.scratches * 0.2,
      lightLeaks: imperfections.lightLeaks * 0.15,
      filmBurn: imperfections.filmBurn * 0.1,
      chemicalStains: imperfections.chemicalStains * 0.15,
    }, rng);

  } else {
    // === STANDARD POLAROID PROCESSING PIPELINE ===

    // 1. Apply color science (gentler)
    applyColorScience(imageData.data, {
      warmth: effects.warmth * 0.5,
      desaturation: 10 + effects.fade * 0.15,
      blackLift: 8 + effects.fade * 0.25,
      contrast: (effects.contrast - 15) * 0.5
    });
    ctx.putImageData(imageData, 0, 0);

    // 2. Apply subtle highlight bloom
    applyHighlightBloom(ctx, width, height, 12 + effects.warmth * 0.1);

    // 3. Apply very gentle soft focus
    applySoftFocus(ctx, width, height, effects.blur * 0.3);

    // 4. Skip analog color shift (causes ugly chromatic aberration)

    // 5. Apply subtle realistic grain
    applyRealisticGrain(ctx, width, height, effects.grain * 0.35, rng);

    // 6. Apply gentle vignette
    applyAuthenticVignette(ctx, width, height, effects.vignette * 0.5);

    // 7. Apply subtle imperfections
    applyRandomImperfections(ctx, width, height, {
      dust: imperfections.dust * 0.3,
      scratches: imperfections.scratches * 0.2,
      lightLeaks: imperfections.lightLeaks * 0.2,
      filmBurn: imperfections.filmBurn * 0.15,
      chemicalStains: imperfections.chemicalStains * 0.15,
    }, rng);
  }
}

// Original generatePolaroidCanvas moved to wrapper section below

function addFrameEdgeEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rng: SeededRandom
): void {
  // Subtle corner wear
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: 0, y: height },
    { x: width, y: height }
  ];

  corners.forEach(corner => {
    if (rng.next() > 0.5) {
      const gradient = ctx.createRadialGradient(
        corner.x, corner.y, 0,
        corner.x, corner.y, 30
      );
      gradient.addColorStop(0, `rgba(220, 215, 200, ${rng.next() * 0.3})`);
      gradient.addColorStop(1, 'rgba(220, 215, 200, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(
        corner.x - 30, corner.y - 30,
        60, 60
      );
    }
  });

  // Very subtle edge darkening
  ctx.strokeStyle = 'rgba(180, 170, 150, 0.1)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
}

// ==========================================
// SIMPLIFIED WRAPPER FUNCTIONS
// ==========================================

/**
 * Process an image with film effects and return as data URL
 */
export async function processImage(
  imageDataUrl: string,
  effects: FilmEffects,
  imperfections: Imperfections,
  presetKey?: FilmPresetKey
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Create canvas matching the image aspect ratio (may be rectangular)
      const canvas = document.createElement('canvas');
      const maxDim = 1200;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;

      // Draw the image directly — user has already cropped in ImageEditor
      ctx.drawImage(img, 0, 0, w, h);

      // Apply film effects with preset key for special processing
      applyFilmEffects(ctx, w, h, effects, imperfections, presetKey);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = imageDataUrl;
  });
}

/**
 * Generate a complete Polaroid with frame, caption, and date.
 * Recommended Polaroid Size (scaled) at 300 DPI.
 *
 * Canvas:  591px × 732px  (5.0cm × 6.2cm)
 * Top border:    24px  (0.2cm)
 * Side borders:  35px  (0.3cm each)
 * Photo area:   520px × 579px  (4.4cm × 4.9cm) — rectangular
 * Bottom area:   129px  (~0.9cm + remaining)
 */
export async function generatePolaroidCanvas(
  processedImageUrl: string,
  caption: { text: string; font: string; align: string; size?: string },
  dateStr?: string,
  _imperfections?: Imperfections
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Exact print dimensions at 300 DPI
      const frameWidth = 591;    // 5.0 cm
      const frameHeight = 732;   // 6.2 cm
      const borderTop = 24;      // 0.2 cm
      const imageWidth = 520;    // 4.4 cm  (591 - 35*2 ≈ 521, use 520 for 4.4cm)
      const imageHeight = 579;   // 4.9 cm
      // Bottom area = frameHeight - borderTop - imageHeight = 129px (~1.09cm)

      // Center photo horizontally (account for rounding: 591-520=71, 71/2=35.5)
      const imageX = Math.round((frameWidth - imageWidth) / 2); // 36px

      const canvas = document.createElement('canvas');
      canvas.width = frameWidth;
      canvas.height = frameHeight;
      const ctx = canvas.getContext('2d')!;

      const rng = new SeededRandom(frameWidth * 1000 + frameHeight);

      // Draw frame background
      ctx.fillStyle = '#F5F2EB';
      ctx.fillRect(0, 0, frameWidth, frameHeight);

      // Draw the processed image in the rectangular photo area (center-crop to preserve aspect ratio)
      const imgAspect = img.width / img.height;
      const areaAspect = imageWidth / imageHeight;
      let sx: number, sy: number, sw: number, sh: number;
      if (imgAspect > areaAspect) {
        // Image is wider than area — crop sides
        sh = img.height;
        sw = img.height * areaAspect;
        sx = (img.width - sw) / 2;
        sy = 0;
      } else {
        // Image is taller than area — crop top/bottom
        sw = img.width;
        sh = img.width / areaAspect;
        sx = 0;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, imageX, borderTop, imageWidth, imageHeight);

      // Add paper texture to frame
      addAuthenticPaperTexture(ctx, frameWidth, frameHeight, borderTop, imageHeight, rng);

      // Add inner shadow at top of photo area
      const shadowDepth = Math.round(imageHeight * 0.035); // ~20px
      const innerShadowGradient = ctx.createLinearGradient(
        imageX, borderTop,
        imageX, borderTop + shadowDepth
      );
      innerShadowGradient.addColorStop(0, 'rgba(0,0,0,0.06)');
      innerShadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = innerShadowGradient;
      ctx.fillRect(imageX, borderTop, imageWidth, shadowDepth);

      // --- Caption in bottom area ---
      const bottomAreaTop = borderTop + imageHeight; // y = 603
      const bottomAreaHeight = frameHeight - bottomAreaTop; // 129px

      if (caption.text) {
        const captionY = bottomAreaTop + bottomAreaHeight * 0.55;

        ctx.fillStyle = '#2a2a2a';
        ctx.textAlign = caption.align as CanvasTextAlign;

        let sizeMultiplier = 1;
        switch (caption.size) {
          case 'small':
            sizeMultiplier = 0.7;
            break;
          case 'large':
            sizeMultiplier = 1.4;
            break;
          default:
            sizeMultiplier = 1;
        }

        const fontSize = Math.round(frameWidth * 0.038 * sizeMultiplier);
        switch (caption.font) {
          case 'marker':
            ctx.font = `${fontSize}px "Permanent Marker", cursive`;
            break;
          case 'patrick':
            ctx.font = `${fontSize}px "Patrick Hand", cursive`;
            break;
          default:
            ctx.font = `${fontSize}px "Caveat", cursive`;
        }

        let textX = frameWidth / 2;
        if (caption.align === 'left') textX = imageX + 10;
        if (caption.align === 'right') textX = imageX + imageWidth - 10;

        ctx.fillText(caption.text, textX, captionY);
      }

      // Draw date stamp (bottom-right of photo area)
      if (dateStr) {
        const dateY = borderTop + imageHeight - 10;
        const dateX = imageX + imageWidth - 8;

        ctx.fillStyle = 'rgba(255, 140, 40, 0.85)';
        ctx.font = `bold ${Math.round(frameWidth * 0.026)}px "Courier New", monospace`;
        ctx.textAlign = 'right';
        ctx.shadowColor = 'rgba(255, 100, 0, 0.5)';
        ctx.shadowBlur = 2;
        ctx.fillText(dateStr, dateX, dateY);
        ctx.shadowBlur = 0;
      }

      // Add frame edge effects
      addFrameEdgeEffects(ctx, frameWidth, frameHeight, rng);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = processedImageUrl;
  });
}

/**
 * Generate a printable A4 PDF with multiple Polaroids arranged in a grid.
 *
 * A4: 21cm × 29.7cm
 * Polaroid: 5cm × 6.2cm
 * Grid: 4 columns × 4 rows = 16 per page
 * Margin: 0.1cm around the page
 * Gap: 0.2cm between photos
 *
 * Positioning formula:
 *   x = margin + col * (photoWidth + gap)
 *   y = margin + row * (photoHeight + gap)
 *
 * Dashed cutting guides are drawn around each photo position.
 * Returns a Blob URL for the PDF.
 */
export async function generatePrintSheet(polaroidUrls: string[]): Promise<string> {
  const { jsPDF } = await import('jspdf');

  const polW = 5;      // Polaroid width in cm
  const polH = 6.2;    // Polaroid height in cm
  const cols = 4;
  const rows = 4;
  const perPage = cols * rows; // 16
  const margin = 0.1;  // cm around the page
  const gap = 0.2;     // cm between photos

  const doc = new jsPDF({ orientation: 'portrait', unit: 'cm', format: 'a4' });

  // Helper: load image data URL as an HTMLImageElement
  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  };

  // Draw dashed cutting guides around a photo slot
  const drawCuttingGuides = (x: number, y: number, w: number, h: number) => {
    doc.setDrawColor(180, 180, 180); // light gray
    doc.setLineWidth(0.02);          // thin line
    // jsPDF setLineDash: [dash, gap]
    (doc as any).setLineDashPattern([0.15, 0.1], 0);

    // Rectangle around the photo
    doc.line(x, y, x + w, y);         // top
    doc.line(x + w, y, x + w, y + h); // right
    doc.line(x + w, y + h, x, y + h); // bottom
    doc.line(x, y + h, x, y);         // left

    // Reset to solid line
    (doc as any).setLineDashPattern([], 0);
  };

  const totalPages = Math.ceil(polaroidUrls.length / perPage);

  for (let page = 0; page < totalPages; page++) {
    if (page > 0) doc.addPage();

    const startIdx = page * perPage;
    const endIdx = Math.min(startIdx + perPage, polaroidUrls.length);

    // Draw cutting guides for all slots on this page
    const slotsOnPage = Math.min(perPage, polaroidUrls.length - startIdx);
    for (let s = 0; s < slotsOnPage; s++) {
      const col = s % cols;
      const row = Math.floor(s / cols);
      const x = margin + col * (polW + gap);
      const y = margin + row * (polH + gap);
      drawCuttingGuides(x, y, polW, polH);
    }

    // Place images
    for (let i = startIdx; i < endIdx; i++) {
      const posInPage = i - startIdx;
      const col = posInPage % cols;
      const row = Math.floor(posInPage / cols);

      const x = margin + col * (polW + gap);
      const y = margin + row * (polH + gap);

      try {
        await loadImage(polaroidUrls[i]); // pre-validate
        doc.addImage(polaroidUrls[i], 'PNG', x, y, polW, polH);
      } catch (error) {
        console.error('Failed to add polaroid image to PDF:', error);
      }
    }
  }

  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

