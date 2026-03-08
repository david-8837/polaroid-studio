import React, { useState, useRef, useEffect, useCallback } from 'react';

interface ImageEditorProps {
  imageSrc: string;
  onConfirm: (croppedImage: string) => void;
  onCancel: () => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ imageSrc, onConfirm, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  
  // Image state
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Transform state
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  // Interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(false);
  
  // Adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  
  // Active tab
  const [activeTab, setActiveTab] = useState<'transform' | 'adjust' | 'crop'>('transform');
  
  // Polaroid photo aspect ratio (520:579)
  const ASPECT_RATIO = 520 / 579;
  
  // Container size
  const [containerSize, setContainerSize] = useState({ width: 400, height: Math.round(400 / ASPECT_RATIO) });

  // Load image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImage(img);
      setImageLoaded(true);
      
      // Calculate initial zoom to fit square
      const maxDim = Math.max(img.width, img.height);
      const minDim = Math.min(img.width, img.height);
      const initialZoom = maxDim / minDim;
      setZoom(Math.max(1, initialZoom * 0.5));
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Update container size — measure the actual canvas area (inside the frame)
  useEffect(() => {
    const updateSize = () => {
      if (canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        setContainerSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    
    // Delay slightly to allow layout to settle
    const timer = setTimeout(updateSize, 50);
    window.addEventListener('resize', updateSize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Get rotated dimensions
  const getRotatedDimensions = useCallback(() => {
    if (!image) return { width: 1, height: 1 };
    
    const radians = (rotation * Math.PI) / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    
    const rotatedWidth = image.width * cos + image.height * sin;
    const rotatedHeight = image.width * sin + image.height * cos;
    
    return { width: rotatedWidth, height: rotatedHeight };
  }, [image, rotation]);

  // Calculate boundaries
  const calculateBoundaries = useCallback(() => {
    if (!image) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    
    const { width: rotatedWidth, height: rotatedHeight } = getRotatedDimensions();
    const cropW = containerSize.width;
    const cropH = containerSize.height;
    
    const scaledWidth = rotatedWidth * zoom;
    const scaledHeight = rotatedHeight * zoom;
    
    const maxOffsetX = Math.max(0, (scaledWidth - cropW) / 2);
    const maxOffsetY = Math.max(0, (scaledHeight - cropH) / 2);
    
    return {
      minX: -maxOffsetX,
      maxX: maxOffsetX,
      minY: -maxOffsetY,
      maxY: maxOffsetY
    };
  }, [image, zoom, containerSize.width, containerSize.height, getRotatedDimensions]);

  // Constrain position
  const constrainPosition = useCallback((pos: { x: number; y: number }) => {
    const bounds = calculateBoundaries();
    return {
      x: Math.max(bounds.minX, Math.min(bounds.maxX, pos.x)),
      y: Math.max(bounds.minY, Math.min(bounds.maxY, pos.y))
    };
  }, [calculateBoundaries]);

  // Draw preview
  useEffect(() => {
    if (!canvasRef.current || !image || !imageLoaded) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const cw = containerSize.width;
    const ch = containerSize.height;
    canvas.width = cw;
    canvas.height = ch;
    
    // Clear
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, cw, ch);
    
    // Save state
    ctx.save();
    
    // Apply filters
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    
    // Move to center
    ctx.translate(cw / 2 + position.x, ch / 2 + position.y);
    
    // Apply rotation
    ctx.rotate((rotation * Math.PI) / 180);
    
    // Apply flip
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    
    // Calculate scaled dimensions — fill the crop rectangle
    const { width: rotatedWidth, height: rotatedHeight } = getRotatedDimensions();
    const scaleX = cw / rotatedWidth;
    const scaleY = ch / rotatedHeight;
    const baseScale = Math.max(scaleX, scaleY); // cover the crop area
    const scale = baseScale * zoom;
    
    // Draw image centered
    ctx.drawImage(
      image,
      -image.width * scale / 2,
      -image.height * scale / 2,
      image.width * scale,
      image.height * scale
    );
    
    // Restore state
    ctx.restore();
    ctx.filter = 'none';
    
    // Draw grid overlay
    if (showGrid) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      
      // Vertical lines
      ctx.beginPath();
      ctx.moveTo(cw / 3, 0);
      ctx.lineTo(cw / 3, ch);
      ctx.moveTo((cw * 2) / 3, 0);
      ctx.lineTo((cw * 2) / 3, ch);
      
      // Horizontal lines
      ctx.moveTo(0, ch / 3);
      ctx.lineTo(cw, ch / 3);
      ctx.moveTo(0, (ch * 2) / 3);
      ctx.lineTo(cw, (ch * 2) / 3);
      ctx.stroke();
    }
    
  }, [image, imageLoaded, rotation, flipH, flipV, zoom, position, brightness, contrast, saturation, showGrid, containerSize, getRotatedDimensions]);

  // Mouse/Touch handlers
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [position]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;
    
    const newPos = {
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    };
    
    setPosition(constrainPosition(newPos));
  }, [isDragging, dragStart, constrainPosition]);

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newZoom = Math.max(0.5, Math.min(3, zoom + delta));
    setZoom(newZoom);
    
    // Constrain position after zoom change
    setTimeout(() => {
      setPosition(prev => constrainPosition(prev));
    }, 0);
  }, [zoom, constrainPosition]);

  // Rotation controls
  const rotate90 = useCallback((direction: 'cw' | 'ccw') => {
    setRotation(prev => {
      const newRotation = direction === 'cw' ? prev + 90 : prev - 90;
      return newRotation % 360;
    });
    setPosition({ x: 0, y: 0 });
  }, []);

  // Flip controls
  const toggleFlipH = useCallback(() => {
    setFlipH(prev => !prev);
  }, []);

  const toggleFlipV = useCallback(() => {
    setFlipV(prev => !prev);
  }, []);

  // Reset all
  const resetAll = useCallback(() => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
  }, []);

  // Auto center (simple center crop)
  const autoCenter = useCallback(() => {
    setPosition({ x: 0, y: 0 });
    
    if (image) {
      const { width: rotatedWidth, height: rotatedHeight } = getRotatedDimensions();
      const maxDim = Math.max(rotatedWidth, rotatedHeight);
      const minDim = Math.min(rotatedWidth, rotatedHeight);
      setZoom(maxDim / minDim);
    }
  }, [image, getRotatedDimensions]);

  // Generate final cropped image (matches Polaroid photo aspect ratio)
  const generateCroppedImage = useCallback((): string => {
    if (!image) return '';
    
    const outputW = 1200; // High resolution output
    const outputH = Math.round(outputW / ASPECT_RATIO); // ~1336
    const canvas = document.createElement('canvas');
    canvas.width = outputW;
    canvas.height = outputH;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    
    // Apply filters
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    
    // Calculate scale factor from preview to output
    const scaleFactorX = outputW / containerSize.width;
    const scaleFactorY = outputH / containerSize.height;
    
    // Move to center
    ctx.translate(outputW / 2 + position.x * scaleFactorX, outputH / 2 + position.y * scaleFactorY);
    
    // Apply rotation
    ctx.rotate((rotation * Math.PI) / 180);
    
    // Apply flip
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    
    // Calculate scaled dimensions — match preview logic
    const { width: rotatedWidth, height: rotatedHeight } = getRotatedDimensions();
    const previewScaleX = containerSize.width / rotatedWidth;
    const previewScaleY = containerSize.height / rotatedHeight;
    const baseScale = Math.max(previewScaleX, previewScaleY);
    const scale = baseScale * zoom * scaleFactorX;
    
    // Draw image centered
    ctx.drawImage(
      image,
      -image.width * scale / 2,
      -image.height * scale / 2,
      image.width * scale,
      image.height * scale
    );
    
    return canvas.toDataURL('image/jpeg', 0.95);
  }, [image, rotation, flipH, flipV, zoom, position, brightness, contrast, saturation, containerSize.width, containerSize.height, ASPECT_RATIO, getRotatedDimensions]);

  // Handle confirm
  const handleConfirm = useCallback(() => {
    const croppedImage = generateCroppedImage();
    if (croppedImage) {
      onConfirm(croppedImage);
    }
  }, [generateCroppedImage, onConfirm]);

  if (!imageLoaded) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white">Loading image...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-black/30 backdrop-blur-xl border-b border-white/10">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-white/70 hover:text-white transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Cancel
        </button>
        
        <h1 className="text-white font-semibold">Edit Photo</h1>
        
        <button
          onClick={handleConfirm}
          className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium rounded-full hover:shadow-lg hover:shadow-orange-500/30 transition-all"
        >
          Done
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Preview Area */}
        <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
          <div 
            ref={containerRef}
            className="relative w-full max-w-[500px]" style={{ aspectRatio: '520 / 579' }}
          >
            {/* Polaroid Frame Preview */}
            <div className="absolute inset-0 bg-[#F5F2EB] rounded-sm shadow-2xl p-[3%] pb-[15%]">
              {/* Canvas Container */}
              <div ref={canvasContainerRef} className="relative w-full h-full overflow-hidden bg-gray-900">
                <canvas
                  ref={canvasRef}
                  className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  onWheel={handleWheel}
                />
                
                {/* Crop overlay hint */}
                <div className="absolute inset-0 pointer-events-none border-2 border-white/20" />
              </div>
            </div>
            
            {/* Zoom indicator */}
            <div className="absolute bottom-[18%] left-1/2 -translate-x-1/2 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full text-white text-sm">
              {Math.round(zoom * 100)}%
            </div>
          </div>
        </div>

        {/* Controls Panel */}
        <div className="lg:w-80 bg-black/30 backdrop-blur-xl border-t lg:border-t-0 lg:border-l border-white/10 p-4">
          {/* Tab Navigation */}
          <div className="flex gap-1 p-1 bg-white/10 rounded-xl mb-6">
            {[
              { key: 'transform', label: 'Transform', icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              )},
              { key: 'crop', label: 'Crop', icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
              )},
              { key: 'adjust', label: 'Adjust', icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
                </svg>
              )},
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  activeTab === tab.key
                    ? 'bg-white text-gray-800 shadow-sm'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Transform Tab */}
          {activeTab === 'transform' && (
            <div className="space-y-6">
              {/* Rotation */}
              <div>
                <label className="block text-white/70 text-sm font-medium mb-3">Rotation</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => rotate90('ccw')}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                    </svg>
                    Rotate Left
                  </button>
                  <button
                    onClick={() => rotate90('cw')}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
                  >
                    <svg className="w-5 h-5 transform scale-x-[-1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                    </svg>
                    Rotate Right
                  </button>
                </div>
                
                {/* Fine rotation slider */}
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white/50 text-xs">Fine rotation</span>
                    <span className="text-white/70 text-xs">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => {
                      setRotation(parseInt(e.target.value));
                      setPosition(constrainPosition(position));
                    }}
                    className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* Flip */}
              <div>
                <label className="block text-white/70 text-sm font-medium mb-3">Flip</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={toggleFlipH}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-colors ${
                      flipH ? 'bg-amber-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                    Horizontal
                  </button>
                  <button
                    onClick={toggleFlipV}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-colors ${
                      flipV ? 'bg-amber-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                    Vertical
                  </button>
                </div>
              </div>

              {/* Reset */}
              <button
                onClick={resetAll}
                className="w-full px-4 py-3 border border-white/20 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition-colors"
              >
                Reset All
              </button>
            </div>
          )}

          {/* Crop Tab */}
          {activeTab === 'crop' && (
            <div className="space-y-6">
              {/* Zoom Control */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-white/70 text-sm font-medium">Zoom</label>
                  <span className="text-white/50 text-sm">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.01"
                  value={zoom}
                  onChange={(e) => {
                    setZoom(parseFloat(e.target.value));
                    setTimeout(() => setPosition(prev => constrainPosition(prev)), 0);
                  }}
                  className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-white/40 text-xs mt-1">
                  <span>50%</span>
                  <span>300%</span>
                </div>
              </div>

              {/* Grid Toggle */}
              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm font-medium">Show Grid</span>
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`w-12 h-6 rounded-full transition-all duration-300 ${
                    showGrid ? 'bg-amber-500' : 'bg-white/20'
                  }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${
                    showGrid ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>

              {/* Auto Center */}
              <button
                onClick={autoCenter}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Auto Center
              </button>

              {/* Reset Position */}
              <button
                onClick={() => setPosition({ x: 0, y: 0 })}
                className="w-full px-4 py-3 border border-white/20 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition-colors"
              >
                Reset Position
              </button>

              {/* Instructions */}
              <div className="p-4 bg-white/5 rounded-xl">
                <p className="text-white/50 text-sm">
                  <strong className="text-white/70">Tips:</strong>
                  <br />• Drag the image to reposition
                  <br />• Scroll or pinch to zoom
                  <br />• The crop matches Polaroid aspect ratio
                </p>
              </div>
            </div>
          )}

          {/* Adjust Tab */}
          {activeTab === 'adjust' && (
            <div className="space-y-6">
              {/* Brightness */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-white/70 text-sm font-medium flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    Brightness
                  </label>
                  <span className="text-white/50 text-sm">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={brightness}
                  onChange={(e) => setBrightness(parseInt(e.target.value))}
                  className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
              </div>

              {/* Contrast */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-white/70 text-sm font-medium flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Contrast
                  </label>
                  <span className="text-white/50 text-sm">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={contrast}
                  onChange={(e) => setContrast(parseInt(e.target.value))}
                  className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
              </div>

              {/* Saturation */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-white/70 text-sm font-medium flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    Saturation
                  </label>
                  <span className="text-white/50 text-sm">{saturation}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={saturation}
                  onChange={(e) => setSaturation(parseInt(e.target.value))}
                  className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
              </div>

              {/* Reset Adjustments */}
              <button
                onClick={() => {
                  setBrightness(100);
                  setContrast(100);
                  setSaturation(100);
                }}
                className="w-full px-4 py-3 border border-white/20 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition-colors"
              >
                Reset Adjustments
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Actions */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-black/30 backdrop-blur-xl border-t border-white/10">
        <button
          onClick={resetAll}
          className="px-6 py-3 border border-white/20 text-white/70 rounded-xl"
        >
          Reset
        </button>
        <button
          onClick={handleConfirm}
          className="px-8 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl shadow-lg"
        >
          Apply & Continue
        </button>
      </div>
    </div>
  );
};

export default ImageEditor;
