import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  EffectSettings,
  CaptionSettings,
  ImperfectionSettings,
  CaptionSize,
  FilmPresetKey
} from './types';
import { filmPresets } from './presets';
import { processImage, generatePolaroidCanvas, generatePrintSheet } from './imageProcessor';
import ImageEditor from './ImageEditor';




// Feature Card Component
const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  delay: number;
}> = ({ icon, title, description, delay }) => {
  return (
    <div
      className="feature-card bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border border-white/50"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl flex items-center justify-center mb-4 text-amber-600">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
};

// Film Pack Preview Card
const FilmPackCard: React.FC<{
  name: string;
  gradient: string;
  description: string;
  onClick: () => void;
}> = ({ name, gradient, description, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="group relative overflow-hidden rounded-2xl aspect-[3/4] shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
    >
      <div className={`absolute inset-0 ${gradient}`} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4 text-left">
        <p className="text-white font-semibold text-lg">{name}</p>
        <p className="text-white/70 text-xs mt-1">{description}</p>
      </div>
      <div className="absolute top-3 right-3 w-8 h-8 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </button>
  );
};

// Before/After Comparison
const BeforeAfterCard: React.FC = () => {
  const [position, setPosition] = useState(50);

  return (
    <div className="relative w-full max-w-md mx-auto aspect-square rounded-3xl overflow-hidden shadow-2xl">
      {/* Before Image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=400&fit=crop"
          alt="Before"
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full text-white text-xs font-medium">
          Original
        </div>
      </div>

      {/* After Image (Polaroid style) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <div className="w-full h-full bg-[#F5F2EB] p-3 pb-16">
          <img
            src="https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=400&fit=crop"
            alt="After"
            className="w-full h-full object-cover"
            style={{
              filter: 'sepia(0.15) saturate(0.85) contrast(0.95) brightness(1.02)',
            }}
          />
        </div>
        <div className="absolute bottom-4 right-4 px-3 py-1 bg-amber-500/90 backdrop-blur-md rounded-full text-white text-xs font-medium">
          Polaroid
        </div>
      </div>

      {/* Slider */}
      <div
        className="absolute inset-y-0 w-1 bg-white shadow-lg cursor-ew-resize"
        style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
          </svg>
        </div>
      </div>

      {/* Drag handler */}
      <input
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
      />
    </div>
  );
};

// Homepage Component
const Homepage: React.FC<{ onStart: () => void; onSelectPreset: (preset: FilmPresetKey) => void }> = ({ onStart, onSelectPreset }) => {
  const sampleImages = [
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=200&h=200&fit=crop',
  ];

  return (
    <div className="min-h-screen hero-aurora overflow-hidden relative">
      {/* Sticky top nav with Start button */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/60 border-b border-white/30 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 5h-3.17l-1.24-1.35A1.99 1.99 0 0014.12 3H9.88c-.56 0-1.1.24-1.48.65L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-8 13c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
            </svg>
          </div>
          <span className="font-bold text-gray-800">Polaroid <span className="text-amber-600">Studio</span></span>
        </div>
        <button
          onClick={onStart}
          className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
        >
          Start Creating →
        </button>
      </nav>

      {/* Film grain overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23noise)'/%3E%3C/svg%3E")`,
      }} />

      {/* Animated Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      {/* Floating Polaroids Background — larger, with rocking animation */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {[
          { src: sampleImages[0], top: '4%', left: '4%', w: 140, rot: -14, delay: 0 },
          { src: sampleImages[1], top: '8%', right: '6%', w: 160, rot: 10, delay: 1 },
          { src: sampleImages[2], bottom: '22%', left: '2%', w: 120, rot: 16, delay: 2 },
          { src: sampleImages[3], bottom: '8%', right: '4%', w: 150, rot: -9, delay: 3 },
          { src: sampleImages[4], top: '42%', left: '8%', w: 110, rot: -6, delay: 1.5 },
          { src: sampleImages[5], top: '30%', right: '10%', w: 130, rot: 13, delay: 2.5 },
        ].map((p, i) => (
          <div
            key={i}
            className="absolute parallax-polaroid opacity-70 hover:opacity-100"
            style={{
              ...Object.fromEntries(Object.entries(p).filter(([k]) => ['top', 'left', 'right', 'bottom'].includes(k)).map(([k, v]) => [k, v])),
              width: `${p.w}px`,
              '--rot': `${p.rot}deg`,
              animationDelay: `${p.delay * -1}s`,
            } as React.CSSProperties}
          >
            <div className="bg-[#F5F2EB] p-2 pb-8 shadow-2xl rounded-sm">
              <img src={p.src} alt="" className="w-full aspect-square object-cover" style={{ filter: 'sepia(0.08) saturate(0.9)' }} />
            </div>
          </div>
        ))}
      </div>

      {/* ══════════════ HERO ══════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 py-20">
        {/* Logo */}
        <div className="relative mb-6 animate-fade-in">
          <div className="w-24 h-24 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 rounded-[1.75rem] shadow-2xl shadow-orange-300/50 flex items-center justify-center transform -rotate-6 hover:rotate-0 transition-transform duration-700">
            <svg className="w-12 h-12 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 5h-3.17l-1.24-1.35A1.99 1.99 0 0014.12 3H9.88c-.56 0-1.1.24-1.48.65L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-8 13c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="relative text-6xl md:text-8xl font-extrabold text-center mb-5 tracking-tight animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
          <span className="bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 bg-clip-text text-transparent">
            Polaroid
          </span>
          <span className="text-gray-800"> Studio</span>
        </h1>

        {/* Subtitle */}
        <p className="relative text-xl md:text-2xl text-gray-600 mb-4 text-center max-w-xl leading-relaxed animate-fade-in-up font-medium" style={{ animationDelay: '0.35s' }}>
          Turn your everyday photos into authentic
          <span className="text-amber-600 font-semibold"> instant film prints</span>
        </p>
        <p className="relative text-base text-gray-400 mb-12 text-center max-w-md animate-fade-in-up" style={{ animationDelay: '0.45s' }}>
          5cm × 7cm print-ready Polaroids · Real film presets · PDF print sheets
        </p>

        {/* CTA Button */}
        <button
          onClick={onStart}
          className="relative group px-12 py-5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-lg font-bold rounded-2xl shadow-2xl shadow-orange-300/40 hover:shadow-orange-400/50 transform hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 animate-fade-in-up cta-ring"
          style={{ animationDelay: '0.55s' }}
        >
          <span className="flex items-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Create Your Polaroid
          </span>
          <div className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>

        {/* Trust badges */}
        <div className="relative flex items-center gap-6 mt-10 text-gray-400 text-sm animate-fade-in-up" style={{ animationDelay: '0.7s' }}>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            100% Free
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            No sign-up
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            300 DPI
          </span>
        </div>

        {/* Scroll arrow */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* ══════════════ HOW IT WORKS ══════════════ */}
      <section className="relative py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-20">
            <p className="text-amber-600 font-semibold tracking-widest uppercase text-sm mb-3">Simple & Fun</p>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800">
              How it <span className="bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">works</span>
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
            {/* Connector line (desktop only) */}
            <div className="hidden md:block steps-line" />

            {[
              { num: '1', title: 'Upload Photo', desc: 'Drop any photo — JPG, PNG, WEBP, or HEIC. We handle the rest.', gradient: 'from-amber-400 to-orange-500' },
              { num: '2', title: 'Choose Style', desc: 'Pick from authentic film presets: Classic, Vintage 70s, 90s Disposable & more.', gradient: 'from-orange-400 to-rose-500' },
              { num: '3', title: 'Print & Share', desc: 'Download your 300 DPI Polaroid or create an A4 print sheet PDF.', gradient: 'from-rose-400 to-pink-500' },
            ].map((step, i) => (
              <div key={i} className="flex flex-col items-center text-center">
                <div className={`step-number bg-gradient-to-br ${step.gradient} text-white shadow-lg shadow-orange-200/50 mb-6`}>
                  {step.num}
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{step.title}</h3>
                <p className="text-gray-500 leading-relaxed max-w-xs">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ BEFORE / AFTER ══════════════ */}
      <section className="relative py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-amber-600 font-semibold tracking-widest uppercase text-sm mb-3">See the Difference</p>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              See the <span className="bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">magic</span> happen
            </h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Drag the slider to watch your photo transform into an authentic Polaroid print
            </p>
          </div>
          <BeforeAfterCard />
        </div>
      </section>

      {/* ══════════════ FILM PRESETS ══════════════ */}
      <section className="relative py-28 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-amber-600 font-semibold tracking-widest uppercase text-sm mb-3">Film Collection</p>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              Choose your <span className="bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">film style</span>
            </h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Each preset captures a unique era of instant photography
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-7">
            <FilmPackCard name="Classic Polaroid" gradient="bg-gradient-to-br from-amber-200 via-orange-100 to-yellow-50" description="Authentic SX-70 look" onClick={() => onSelectPreset('classic')} />
            <FilmPackCard name="Vintage 70s" gradient="bg-gradient-to-br from-orange-300 via-amber-200 to-yellow-100" description="Warm nostalgic tones" onClick={() => onSelectPreset('vintage70s')} />
            <FilmPackCard name="90s Disposable" gradient="bg-gradient-to-br from-green-200 via-teal-100 to-cyan-50" description="Flash party vibes" onClick={() => onSelectPreset('disposable90s')} />
            <FilmPackCard name="Dreamy Analog" gradient="bg-gradient-to-br from-pink-200 via-rose-100 to-purple-50" description="Soft ethereal glow" onClick={() => onSelectPreset('dreamy')} />
          </div>
        </div>
      </section>

      {/* ══════════════ FEATURES ══════════════ */}
      <section className="relative py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-amber-600 font-semibold tracking-widest uppercase text-sm mb-3">Pro Features</p>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              Everything you need
            </h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Professional tools to create authentic instant film prints
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard
              icon={<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
              title="AI Smart Crop" description="Automatically detects faces and subjects to perfectly frame your shot" delay={0}
            />
            <FeatureCard
              icon={<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>}
              title="Real Film Filters" description="Authentic color science that matches real Polaroid and instant film chemistry" delay={0.1}
            />
            <FeatureCard
              icon={<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>}
              title="Print Ready PDF" description="Export high-quality A4 print sheets with 3×5 grid at exact physical size" delay={0.2}
            />
            <FeatureCard
              icon={<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>}
              title="Write Captions" description="Add handwritten captions with authentic fonts just like real Polaroids" delay={0.3}
            />
          </div>
        </div>
      </section>

      {/* ══════════════ FINAL CTA ══════════════ */}
      <section className="relative py-28 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="relative bg-white/60 backdrop-blur-2xl rounded-[2.5rem] p-14 shadow-2xl border border-white/40">
            {/* Decorative mini polaroids */}
            <div className="absolute -top-8 -left-6 w-24 h-28 bg-[#F5F2EB] rounded-sm shadow-xl transform -rotate-12 p-2 pb-6">
              <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-50 rounded-[1px]" />
            </div>
            <div className="absolute -top-5 -right-8 w-20 h-24 bg-[#F5F2EB] rounded-sm shadow-xl transform rotate-12 p-1.5 pb-5">
              <div className="w-full h-full bg-gradient-to-br from-rose-100 to-pink-50 rounded-[1px]" />
            </div>

            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              Ready to <span className="bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">create</span>?
            </h2>
            <p className="text-gray-500 mb-10 text-lg">
              Start turning your digital photos into beautiful instant memories
            </p>
            <button
              onClick={onStart}
              className="px-10 py-5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-lg font-bold rounded-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 cta-ring"
            >
              Get Started — It's Free ✨
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 text-center">
        <p className="text-gray-500 text-sm">Made with ♥ for instant photography lovers</p>
        <p className="text-gray-400 text-xs mt-2">5cm × 7cm · 300 DPI · Print-accurate Polaroids</p>
      </footer>
    </div>
  );
};

// Main App Component
function App() {
  const [showEditor, setShowEditor] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [polaroidPreview, setPolaroidPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDeveloping, setIsDeveloping] = useState(false);
  const [activeTab, setActiveTab] = useState<'effects' | 'presets' | 'imperfections' | 'caption'>('presets');
  const [printPhotos, setPrintPhotos] = useState<string[]>([]);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [selectedPresetFromHome, setSelectedPresetFromHome] = useState<FilmPresetKey | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [effects, setEffects] = useState<EffectSettings>({
    grain: 0.4,
    warmth: 0.5,
    contrast: 0.45,
    fade: 0.35,
    vignette: 0.5,
    blur: 0.15,
  });

  const [selectedPreset, setSelectedPreset] = useState<FilmPresetKey>('classic');

  const [caption, setCaption] = useState<CaptionSettings>({
    text: '',
    font: 'caveat',
    align: 'center',
    size: 'medium',
  });

  const [showDate, setShowDate] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [imperfections, setImperfections] = useState<ImperfectionSettings>({
    dust: 0.3,
    scratches: 0.2,
    lightLeaks: 0.25,
    filmBurn: 0.15,
    chemicalStains: 0.1,
  });

  // Handle starting from homepage
  const handleStart = useCallback(() => {
    setShowEditor(true);
  }, []);

  // Handle selecting preset from homepage
  const handleSelectPresetFromHome = useCallback((preset: FilmPresetKey) => {
    setSelectedPresetFromHome(preset);
    setSelectedPreset(preset);
    setShowEditor(true);
  }, []);

  // Process image when settings change
  useEffect(() => {
    if (!croppedImage) return;

    const process = async () => {
      setIsProcessing(true);
      try {
        // Pass the preset key to enable special processing (e.g., Flash Polaroid)
        const processed = await processImage(croppedImage, effects, imperfections, selectedPreset);

        const dateStr = showDate ? new Date(selectedDate).toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric'
        }).toUpperCase().replace(',', '') : undefined;

        const polaroid = await generatePolaroidCanvas(processed, caption, dateStr, imperfections);
        setPolaroidPreview(polaroid);
      } catch (error) {
        console.error('Error processing image:', error);
      }
      setIsProcessing(false);
    };

    const timeoutId = setTimeout(process, 300);
    return () => clearTimeout(timeoutId);
  }, [croppedImage, effects, selectedPreset, caption, showDate, selectedDate, imperfections]);

  // Handle file upload
  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.heic')) {
      alert('Please upload an image file');
      return;
    }

    let fileToRead: File | Blob = file;

    // Convert HEIC files to JPEG using heic2any
    if (file.name.toLowerCase().endsWith('.heic') || file.type === 'image/heic') {
      try {
        const heic2any = (await import('heic2any')).default;
        const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
        fileToRead = Array.isArray(converted) ? converted[0] : converted;
      } catch (err) {
        console.error('HEIC conversion failed:', err);
        alert('Failed to convert HEIC file. Please try a JPG or PNG instead.');
        return;
      }
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedImage(e.target?.result as string);
      setShowImageEditor(true); // Show the image editor after upload
    };
    reader.readAsDataURL(fileToRead);
  }, []);

  // Handle image editor confirm
  const handleImageEditorConfirm = useCallback((editedImage: string) => {
    setCroppedImage(editedImage);
    setShowImageEditor(false);
    setIsProcessing(true);
    setIsDeveloping(true);
    setTimeout(() => setIsDeveloping(false), 4000);
  }, []);

  // Handle image editor cancel
  const handleImageEditorCancel = useCallback(() => {
    setUploadedImage(null);
    setCroppedImage(null);
    setShowImageEditor(false);
  }, []);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  // File input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  // Apply preset
  const applyPreset = useCallback((presetKey: FilmPresetKey) => {
    setSelectedPreset(presetKey);
    const preset = filmPresets[presetKey];
    setEffects(preset.effects);
    setImperfections(preset.imperfections);
  }, []);

  // Apply preset from home if selected
  useEffect(() => {
    if (selectedPresetFromHome && showEditor) {
      applyPreset(selectedPresetFromHome);
      setSelectedPresetFromHome(null);
    }
  }, [selectedPresetFromHome, showEditor, applyPreset]);

  // Download functions
  const downloadImage = useCallback(async (format: 'png' | 'jpg' | 'pdf') => {
    if (!polaroidPreview) return;

    if (format === 'pdf') {
      const blobUrl = await generatePrintSheet([polaroidPreview]);
      const link = document.createElement('a');
      link.download = 'polaroid-print.pdf';
      link.href = blobUrl;
      link.click();
      URL.revokeObjectURL(blobUrl);
    } else {
      const link = document.createElement('a');
      link.download = `polaroid.${format}`;
      link.href = polaroidPreview;
      link.click();
    }
  }, [polaroidPreview]);

  // Add to print sheet (no hard cap — pages auto-created)
  const addToPrintSheet = useCallback(() => {
    if (polaroidPreview) {
      setPrintPhotos(prev => [...prev, polaroidPreview]);
    }
  }, [polaroidPreview]);

  // Generate print sheet PDF
  const downloadPrintSheet = useCallback(async () => {
    if (printPhotos.length === 0) return;
    const blobUrl = await generatePrintSheet(printPhotos);
    const link = document.createElement('a');
    link.download = 'polaroid-print-sheet.pdf';
    link.href = blobUrl;
    link.click();
    URL.revokeObjectURL(blobUrl);
  }, [printPhotos]);

  // Share functions
  const shareToSocial = useCallback((platform: string) => {
    if (!polaroidPreview) return;

    if (navigator.share) {
      fetch(polaroidPreview)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'polaroid.png', { type: 'image/png' });
          navigator.share({
            title: 'My Polaroid',
            files: [file]
          }).catch(console.error);
        });
    } else {
      const urls: Record<string, string> = {
        whatsapp: 'https://wa.me/?text=Check%20out%20my%20Polaroid!',
        instagram: 'https://instagram.com',
        tiktok: 'https://tiktok.com',
      };
      window.open(urls[platform], '_blank');
    }
  }, [polaroidPreview]);

  // Reset
  const resetEditor = useCallback(() => {
    setUploadedImage(null);
    setCroppedImage(null);
    setShowImageEditor(false);
    setPolaroidPreview(null);
    setEffects({
      grain: 0.4,
      warmth: 0.5,
      contrast: 0.45,
      fade: 0.35,
      vignette: 0.5,
      blur: 0.15,
    });
    setCaption({ text: '', font: 'caveat', align: 'center', size: 'medium' });
    setShowDate(false);
    setImperfections({
      dust: 0.3,
      scratches: 0.2,
      lightLeaks: 0.25,
      filmBurn: 0.15,
      chemicalStains: 0.1,
    });
  }, []);

  // Show homepage if not in editor mode
  if (!showEditor) {
    return <Homepage onStart={handleStart} onSelectPreset={handleSelectPresetFromHome} />;
  }

  // Show image editor after image upload
  if (showImageEditor && uploadedImage) {
    return (
      <ImageEditor
        imageSrc={uploadedImage}
        onConfirm={handleImageEditorConfirm}
        onCancel={handleImageEditorCancel}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-100 via-amber-50 to-orange-50">
      {/* Film grain overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.02]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23noise)'/%3E%3C/svg%3E")`,
      }} />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setShowEditor(false)}
            className="flex items-center gap-3 hover:opacity-70 transition-opacity"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 5h-3.17l-1.24-1.35A1.99 1.99 0 0014.12 3H9.88c-.56 0-1.1.24-1.48.65L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-8 13c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
              </svg>
            </div>
            <span className="font-semibold text-gray-800 hidden sm:block">Polaroid Studio</span>
          </button>

          <div className="flex items-center gap-2">
            {uploadedImage && (
              <button
                onClick={resetEditor}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                New Photo
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {!croppedImage ? (
          /* Upload Section — Premium Design */
          <div className="max-w-3xl mx-auto pt-8">
            {/* Decorative floating elements */}
            <div className="absolute top-32 left-10 w-16 h-20 bg-[#F5F2EB] rounded-sm shadow-lg transform -rotate-12 p-1.5 pb-4 opacity-30 pointer-events-none hidden lg:block">
              <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-50" />
            </div>
            <div className="absolute top-40 right-14 w-14 h-18 bg-[#F5F2EB] rounded-sm shadow-lg transform rotate-8 p-1 pb-3 opacity-25 pointer-events-none hidden lg:block">
              <div className="w-full h-full bg-gradient-to-br from-rose-100 to-pink-50" />
            </div>

            <div className="text-center mb-10">
              <p className="text-amber-600 font-semibold tracking-widest uppercase text-xs mb-3 animate-fade-in">Step 1 of 3</p>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-3 animate-fade-in-up">
                Create Your <span className="bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">Polaroid</span>
              </h1>
              <p className="text-gray-500 text-lg animate-fade-in-up" style={{ animationDelay: '0.1s' }}>Upload a photo to transform it into an instant film print</p>
            </div>

            <div
              className={`relative border-2 border-dashed rounded-[2rem] p-14 text-center transition-all duration-300 bg-white/60 backdrop-blur-xl shadow-xl upload-zone-glow ${isDragging
                ? 'border-amber-400 bg-amber-50/60 shadow-amber-200/30'
                : 'border-amber-200/60 hover:border-amber-400 hover:bg-white/70'
                }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {/* Upload icon with glow */}
              <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-200 to-orange-200 rounded-[1.5rem] blur-xl opacity-50" />
                <div className="relative w-full h-full bg-gradient-to-br from-amber-100 to-orange-100 rounded-[1.5rem] flex items-center justify-center">
                  <svg className="w-12 h-12 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>

              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                Drop your photo here
              </h3>
              <p className="text-gray-400 mb-8">or choose an option below</p>

              <div className="flex flex-wrap justify-center gap-4">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-semibold rounded-2xl shadow-lg shadow-orange-200/40 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2.5"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Upload Photo
                </button>
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-8 py-4 bg-white/80 text-gray-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2.5 border border-gray-200/60 backdrop-blur-sm"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Take Photo
                </button>
              </div>

              {/* Format badges */}
              <div className="flex justify-center gap-2 mt-8">
                {['JPG', 'PNG', 'WEBP', 'HEIC'].map(fmt => (
                  <span key={fmt} className="px-3 py-1 bg-gray-100/80 text-gray-400 text-xs font-medium rounded-full border border-gray-200/50">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>

            {/* Step indicators */}
            <div className="flex justify-center items-center gap-4 mt-10">
              {[
                { label: 'Upload', active: true },
                { label: 'Edit & Style', active: false },
                { label: 'Download', active: false },
              ].map((step, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <div className={`w-12 h-0.5 rounded-full bg-gray-200`} />}
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${step.active ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md' : 'bg-gray-100 text-gray-400'}`}>
                      {i + 1}
                    </div>
                    <span className={`text-sm font-medium ${step.active ? 'text-gray-800' : 'text-gray-400'}`}>{step.label}</span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : (
          /* Editor Section */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Preview Panel */}
            <div className="order-1 lg:order-1">
              <div className="sticky top-24">
                <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/50">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-gray-800">Preview</h2>
                    {isProcessing && (
                      <div className="flex items-center gap-2 text-sm text-amber-600">
                        <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                        Processing...
                      </div>
                    )}
                  </div>

                  <div className="relative flex items-center justify-center min-h-[400px] bg-gradient-to-br from-gray-100 to-gray-50 rounded-2xl overflow-hidden">
                    {polaroidPreview ? (
                      <div className={`transition-all duration-1000 ${isDeveloping ? 'polaroid-developing' : ''}`}>
                        <img
                          src={polaroidPreview}
                          alt="Polaroid Preview"
                          className="max-w-full max-h-[500px] object-contain drop-shadow-2xl"
                        />
                      </div>
                    ) : (
                      <div className="text-center text-gray-400">
                        <div className="w-16 h-16 border-4 border-gray-200 border-t-amber-500 rounded-full animate-spin mx-auto mb-4" />
                        <p>Generating preview...</p>
                      </div>
                    )}
                  </div>

                  {/* Download & Share Buttons */}
                  {polaroidPreview && (
                    <div className="mt-6 space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => downloadImage('png')}
                          className="flex-1 px-4 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          Download PNG
                        </button>
                        <button
                          onClick={() => downloadImage('jpg')}
                          className="px-4 py-3 bg-white text-gray-700 font-medium rounded-xl shadow-md hover:shadow-lg transition-all border border-gray-200"
                        >
                          JPG
                        </button>
                        <button
                          onClick={() => downloadImage('pdf')}
                          className="px-4 py-3 bg-white text-gray-700 font-medium rounded-xl shadow-md hover:shadow-lg transition-all border border-gray-200"
                        >
                          PDF
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => shareToSocial('instagram')}
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
                        >
                          Instagram
                        </button>
                        <button
                          onClick={() => shareToSocial('whatsapp')}
                          className="flex-1 px-4 py-2 bg-green-500 text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
                        >
                          WhatsApp
                        </button>
                        <button
                          onClick={() => shareToSocial('tiktok')}
                          className="flex-1 px-4 py-2 bg-black text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
                        >
                          TikTok
                        </button>
                      </div>

                      <button
                        onClick={addToPrintSheet}
                        className="w-full px-4 py-2 text-amber-600 font-medium rounded-xl border-2 border-amber-200 hover:bg-amber-50 transition-colors flex items-center justify-center gap-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Add to Print Sheet ({printPhotos.length})
                      </button>

                      {printPhotos.length > 0 && (
                        <button
                          onClick={() => setShowPrintModal(true)}
                          className="w-full px-4 py-2 text-gray-600 font-medium rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                          View Print Sheet
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Controls Panel */}
            <div className="order-2 lg:order-2">
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/50">
                {/* Tab Navigation */}
                <div className="flex gap-1 p-1 bg-gray-100 rounded-xl mb-6">
                  {[
                    { key: 'presets', label: 'Presets' },
                    { key: 'effects', label: 'Effects' },
                    { key: 'imperfections', label: 'Film' },
                    { key: 'caption', label: 'Caption' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as typeof activeTab)}
                      className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === tab.key
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Presets Tab */}
                {activeTab === 'presets' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Film Packs</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(filmPresets).map(([key, preset]) => (
                        <button
                          key={key}
                          onClick={() => applyPreset(key as FilmPresetKey)}
                          className={`p-4 rounded-2xl text-left transition-all duration-300 ${selectedPreset === key
                            ? 'bg-gradient-to-br from-amber-100 to-orange-100 border-2 border-amber-300 shadow-lg'
                            : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                            }`}
                        >
                          <div className={`w-full aspect-video rounded-lg mb-3 ${key === 'classic' ? 'bg-gradient-to-br from-amber-200 to-orange-100' :
                            key === 'vintage70s' ? 'bg-gradient-to-br from-orange-300 to-yellow-100' :
                              key === 'disposable90s' ? 'bg-gradient-to-br from-green-200 to-cyan-100' :
                                key === 'kodak' ? 'bg-gradient-to-br from-yellow-200 to-amber-100' :
                                  key === 'fuji' ? 'bg-gradient-to-br from-teal-200 to-green-100' :
                                    key === 'faded' ? 'bg-gradient-to-br from-gray-200 to-stone-100' :
                                      key === 'flashPolaroid' ? 'bg-gradient-to-br from-slate-100 via-white to-cyan-50' :
                                        key === 'dreamy' ? 'bg-gradient-to-br from-pink-200 to-purple-100' :
                                          'bg-gradient-to-br from-amber-100 to-orange-50'
                            }`} />
                          <p className="font-medium text-gray-800 text-sm">{preset.name}</p>
                          <p className="text-xs text-gray-400 mt-1">{preset.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Effects Tab */}
                {activeTab === 'effects' && (
                  <div className="space-y-6">
                    {[
                      { key: 'grain', label: 'Film Grain', icon: '✨' },
                      { key: 'warmth', label: 'Warmth', icon: '🌅' },
                      { key: 'contrast', label: 'Contrast', icon: '◐' },
                      { key: 'fade', label: 'Fade', icon: '🌫️' },
                      { key: 'vignette', label: 'Vignette', icon: '⬤' },
                      { key: 'blur', label: 'Soft Focus', icon: '○' },
                    ].map(({ key, label, icon }) => (
                      <div key={key}>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                            <span>{icon}</span>
                            {label}
                          </label>
                          <span className="text-sm text-gray-400">
                            {Math.round(effects[key as keyof EffectSettings] * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={effects[key as keyof EffectSettings]}
                          onChange={(e) => setEffects({ ...effects, [key]: parseFloat(e.target.value) })}
                          className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer slider-thumb"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Imperfections Tab */}
                {activeTab === 'imperfections' && (
                  <div className="space-y-6">
                    {[
                      { key: 'dust', label: 'Dust Particles', icon: '•' },
                      { key: 'scratches', label: 'Scratches', icon: '/' },
                      { key: 'lightLeaks', label: 'Light Leaks', icon: '☀️' },
                      { key: 'filmBurn', label: 'Film Burn', icon: '🔥' },
                      { key: 'chemicalStains', label: 'Chemical Stains', icon: '💧' },
                    ].map(({ key, label, icon }) => (
                      <div key={key}>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                            <span>{icon}</span>
                            {label}
                          </label>
                          <span className="text-sm text-gray-400">
                            {Math.round(imperfections[key as keyof ImperfectionSettings] * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={imperfections[key as keyof ImperfectionSettings]}
                          onChange={(e) => setImperfections({ ...imperfections, [key]: parseFloat(e.target.value) })}
                          className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer slider-thumb"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Caption Tab */}
                {activeTab === 'caption' && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Caption Text
                      </label>
                      <input
                        type="text"
                        value={caption.text}
                        onChange={(e) => setCaption({ ...caption, text: e.target.value })}
                        placeholder="Write something..."
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-300 focus:border-transparent transition-all"
                        maxLength={50}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Font Style
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'caveat', label: 'Handwritten', font: "'Caveat', cursive" },
                          { key: 'marker', label: 'Marker', font: "'Permanent Marker', cursive" },
                          { key: 'patrick', label: 'Casual', font: "'Patrick Hand', cursive" },
                        ].map(({ key, label, font }) => (
                          <button
                            key={key}
                            onClick={() => setCaption({ ...caption, font: key as CaptionSettings['font'] })}
                            className={`px-3 py-2 rounded-xl text-sm transition-all ${caption.font === key
                              ? 'bg-amber-100 text-amber-700 border-2 border-amber-300'
                              : 'bg-gray-50 text-gray-600 border-2 border-transparent hover:bg-gray-100'
                              }`}
                            style={{ fontFamily: font }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Caption Size
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'small', label: 'Aa', size: 'text-xs' },
                          { key: 'medium', label: 'Aa', size: 'text-base' },
                          { key: 'large', label: 'Aa', size: 'text-xl' },
                        ].map(({ key, label, size }) => (
                          <button
                            key={key}
                            onClick={() => setCaption({ ...caption, size: key as CaptionSize })}
                            className={`px-3 py-2 rounded-xl transition-all flex items-center justify-center ${caption.size === key
                              ? 'bg-amber-100 text-amber-700 border-2 border-amber-300'
                              : 'bg-gray-50 text-gray-600 border-2 border-transparent hover:bg-gray-100'
                              } ${size}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Alignment
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'left', icon: '☰' },
                          { key: 'center', icon: '☰' },
                          { key: 'right', icon: '☰' },
                        ].map(({ key }) => (
                          <button
                            key={key}
                            onClick={() => setCaption({ ...caption, align: key as CaptionSettings['align'] })}
                            className={`px-3 py-2 rounded-xl text-sm transition-all ${caption.align === key
                              ? 'bg-amber-100 text-amber-700 border-2 border-amber-300'
                              : 'bg-gray-50 text-gray-600 border-2 border-transparent hover:bg-gray-100'
                              }`}
                          >
                            {key.charAt(0).toUpperCase() + key.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between mb-4">
                        <label className="text-sm font-medium text-gray-700">
                          Date Stamp
                        </label>
                        <button
                          onClick={() => setShowDate(!showDate)}
                          className={`w-12 h-6 rounded-full transition-all duration-300 ${showDate ? 'bg-amber-500' : 'bg-gray-200'
                            }`}
                        >
                          <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${showDate ? 'translate-x-6' : 'translate-x-0.5'
                            }`} />
                        </button>
                      </div>
                      {showDate && (
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-300"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Print Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-800">Print Sheet</h2>
              <button
                onClick={() => setShowPrintModal(false)}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Page info */}
            <div className="text-sm text-gray-500 mb-3">
              {printPhotos.length} photo{printPhotos.length !== 1 ? 's' : ''} · {Math.ceil(printPhotos.length / 16) || 1} page{Math.ceil(printPhotos.length / 16) > 1 ? 's' : ''} (4 × 4 grid per A4 page)
            </div>

            <div className="grid grid-cols-4 gap-3 mb-6">
              {printPhotos.map((photo, index) => (
                <div key={index} className="relative">
                  <img src={photo} alt={`Print ${index + 1}`} className="w-full rounded-lg shadow-md" />
                  <button
                    onClick={() => setPrintPhotos(printPhotos.filter((_, i) => i !== index))}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] hover:bg-red-600 transition-colors"
                  >
                    ×
                  </button>
                </div>
              ))}
              {/* Show empty slots for current page (fill up to next multiple of 16) */}
              {Array.from({ length: Math.max(0, (Math.ceil((printPhotos.length + 1) / 16) * 16) - printPhotos.length) }).slice(0, 16 - (printPhotos.length % 16 || 16)).map((_, index) => (
                <div
                  key={`empty-${index}`}
                  className="aspect-[50/62] border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-gray-300"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={downloadPrintSheet}
                disabled={printPhotos.length === 0}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Download PDF (A4 · 4×4 · 5×6.2cm · 300 DPI)
              </button>
              <button
                onClick={() => setPrintPhotos([])}
                className="px-6 py-3 bg-gray-100 text-gray-600 font-medium rounded-xl hover:bg-gray-200 transition-colors"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
