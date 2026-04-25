import { useState, useCallback } from 'react';
import { CameraFeed } from './components/CameraFeed';
import { MemePreview } from './components/MemePreview';
import { GESTURES } from './utils/gestureDetection';
import { Search } from 'lucide-react';

function App() {
  const [currentGesture, setCurrentGesture] = useState(GESTURES.NONE);
  const onExpressionMatch = useCallback((m) => {
    setCurrentGesture((g) => (g === m.gesture ? g : m.gesture));
  }, []);

  return (
    <div className="min-h-dvh text-white font-sans flex flex-col relative overflow-x-hidden">
      {/* Ambient orbs — cyber / lavender depth */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-[28rem] h-[28rem] rounded-full bg-fuchsia-500/25 blur-[120px]" />
        <div className="absolute top-1/2 -right-20 w-80 h-80 rounded-full bg-cyan-400/15 blur-[100px]" />
        <div className="absolute bottom-0 left-0 w-[22rem] h-[22rem] rounded-full bg-violet-600/20 blur-[90px]" />
      </div>

      <header className="relative z-20 px-4 sm:px-6 pt-4 pb-2 flex items-start justify-between gap-4 max-w-6xl mx-auto w-full">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            MemeSnap
          </h1>
          <p className="text-sm text-white/55 mt-0.5 max-w-xs leading-snug">
            Focus on the moments that matter
          </p>
        </div>
        <button
          type="button"
          className="shrink-0 h-11 w-11 flex items-center justify-center rounded-full glass-pill text-white/90 hover:bg-white/15 transition-colors"
          aria-label="Search"
        >
          <Search className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </header>

      <main className="relative z-10 flex-1 flex flex-col lg:flex-row gap-4 px-3 sm:px-4 pb-6 lg:pb-8 max-w-6xl mx-auto w-full min-h-0">
        <section
          id="section-camera"
          className="flex-1 flex flex-col min-h-[44vh] lg:min-h-0 relative"
        >
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/40 mb-2 px-1">
            Live camera
          </p>
          <div className="flex-1 min-h-[280px] relative rounded-3xl overflow-hidden border border-white/20 bg-black/20 shadow-2xl shadow-fuchsia-950/30">
            <CameraFeed onExpressionMatch={onExpressionMatch} />
          </div>
        </section>

        <section
          id="section-memes"
          className="flex-1 flex flex-col min-h-[44vh] lg:min-h-0 relative"
        >
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/40 mb-2 px-1">
            Gesture memes
          </p>
          <div className="flex-1 min-h-[280px] relative rounded-3xl overflow-hidden border border-white/20 bg-white/[0.03] shadow-2xl shadow-fuchsia-950/20">
            <MemePreview currentGesture={currentGesture} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
