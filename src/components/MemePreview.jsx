import { useState, useRef, useMemo, useEffect } from 'react';
import { GESTURES } from '../utils/gestureDetection';
import { MEME_POOLS } from 'virtual:meme-pools';
import { Copy, CheckCircle2, Image as ImageIcon, Download } from 'lucide-react';

const GESTURE_LABEL = {
  [GESTURES.PEACE]: 'Peace',
  [GESTURES.FACEPALM]: 'Facepalm',
  [GESTURES.THUMBS_UP]: 'Thumbs up',
  [GESTURES.PRAY]: 'Heart hands',
};

/** Copy as PNG — ClipboardItem is picky about MIME (Safari needs image/png; fetch blobs often have wrong/empty type). */
async function getMemeAsPngBlob(url, imgElement) {
  const drawToPng = (img) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx || !img.naturalWidth) return null;
    ctx.drawImage(img, 0, 0);
    return new Promise((resolve, reject) => {
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('toBlob failed'))),
        'image/png'
      );
    });
  };

  if (imgElement?.complete && imgElement.naturalWidth > 0) {
    try {
      const blob = await drawToPng(imgElement);
      if (blob) return blob;
    } catch {
      // Fall through: reload as Image (e.g. first decode not ready, or toBlob hiccup).
    }
  }

  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = async () => {
      try {
        const blob = await drawToPng(im);
        if (blob) resolve(blob);
        else reject(new Error('could not encode image'));
      } catch (e) {
        reject(e);
      }
    };
    im.onerror = () => reject(new Error('image load failed'));
    im.src = url;
  });
}

export const MemePreview = ({ currentGesture }) => {
  const [copied, setCopied] = useState(false);
  const imgRef = useRef(null);
  const [imageUrl, setImageUrl] = useState(null);
  const pool = useMemo(() => MEME_POOLS[currentGesture] ?? [], [currentGesture]);

  useEffect(() => {
    if (currentGesture === GESTURES.NONE || pool.length === 0) {
      setImageUrl(null);
      return;
    }
    setImageUrl(pool[Math.floor(Math.random() * pool.length)]);
  }, [currentGesture, pool]);

  const hasPool = currentGesture !== GESTURES.NONE && pool.length > 0;
  const canAct = hasPool && imageUrl;

  const handleCopy = async () => {
    if (!imageUrl) return;
    if (!navigator.clipboard?.write) {
      console.error('Clipboard API not available (use a secure context: HTTPS or localhost).');
      return;
    }

    try {
      const pngBlob = await getMemeAsPngBlob(imageUrl, imgRef.current);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob }),
      ]);

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy image to clipboard:', err);
    }
  };

  const openInNewTab = () => {
    if (!imageUrl) return;
    window.open(imageUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="relative w-full h-full flex flex-col min-h-0">
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
        <div className="absolute -bottom-1/4 left-1/2 -translate-x-1/2 w-[120%] h-1/2 bg-fuchsia-500/10 blur-3xl rounded-full" />
        <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-400/10 blur-3xl rounded-full" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-stretch p-4 sm:p-5 min-h-0 overflow-y-auto">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md mx-auto min-h-0">
          <div className="relative z-10 w-full max-w-sm min-h-10 flex items-center justify-center mb-3 text-center">
            {currentGesture === GESTURES.NONE ? (
              <div className="glass-pill px-4 py-1.5 flex items-center gap-2 text-xs text-white/70">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400/50 opacity-60 animate-ping" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-300" />
                </span>
                Show a gesture to load a meme
              </div>
            ) : !hasPool ? (
              <div className="text-xs text-amber-200/80 px-3 max-w-xs leading-relaxed">
                Add <code className="text-white/90">.png</code>, <code className="text-white/90">.jpg</code>…
                in <code className="text-cyan-200/90">public/memes</code> or in{' '}
                <code className="text-cyan-200/90">PEACE</code>, <code className="text-cyan-200/90">FACEPALM</code>,{' '}
                <code className="text-cyan-200/90">THUMBS_UP</code>, or <code className="text-cyan-200/90">PRAY</code> (heart
                hands; root memes are mixed into each pool).
              </div>
            ) : (
              <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-primary/90 to-fuchsia-500/90 border border-white/20 text-xs font-bold tracking-widest uppercase text-white shadow-lg shadow-fuchsia-500/20">
                {GESTURE_LABEL[currentGesture]} · detected
              </div>
            )}
          </div>

          <div className="relative z-10 w-full max-w-sm aspect-square group shrink-0">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/12 to-white/[0.02] border border-white/20 shadow-2xl overflow-hidden">
              <div
                className="absolute inset-0 z-[1] pointer-events-none grid-editor-overlay opacity-25"
                aria-hidden
              />
              {imageUrl ? (
                <img
                  ref={imgRef}
                  src={imageUrl}
                  alt=""
                  className="relative z-0 w-full h-full object-cover"
                  crossOrigin="anonymous"
                />
              ) : (
                <div className="relative z-0 flex h-full w-full flex-col items-center justify-center text-white/25 gap-2 p-6">
                  <ImageIcon className="w-16 h-16" strokeWidth={1} />
                  <p className="text-xs font-medium tracking-widest uppercase text-center">
                    {currentGesture === GESTURES.NONE ? 'Waiting for a match' : 'No images yet'}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 w-full max-w-sm mt-5 flex items-stretch gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!canAct || copied}
              className={`
                flex-1 min-h-[3.25rem] rounded-2xl font-semibold text-sm tracking-wide
                flex items-center justify-center gap-2 transition-all
                ${!canAct
                  ? 'bg-white/5 text-white/25 border border-white/5 cursor-not-allowed' 
                  : copied
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'bg-gradient-to-r from-primary to-fuchsia-500 text-white border border-white/25 shadow-lg shadow-fuchsia-600/20 hover:brightness-110 active:scale-[0.99]'
                }
              `}
            >
              {copied ? (
                <>
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Saved to clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5 shrink-0" />
                  <span>Copy meme</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={openInNewTab}
              disabled={!canAct}
              className="shrink-0 w-[4.5rem] rounded-2xl flex flex-col items-center justify-center gap-0.5
                border border-white/20 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white
                disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-semibold leading-tight"
              title="Open source image"
            >
              <Download className="w-4 h-4" />
              <span>Open</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
