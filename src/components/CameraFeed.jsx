import { useCallback, useEffect, useRef, useState } from 'react';
import { DrawingUtils, HandLandmarker, FaceLandmarker } from '@mediapipe/tasks-vision';
import { useMediaPipe } from '../hooks/useMediaPipe';
import { detectExpression, GESTURES } from '../utils/gestureDetection';
import { CameraOff, Loader2, SlidersHorizontal, Scan, Sparkles, Wand2 } from 'lucide-react';

const MATCH_DEBOUNCE_MS = 180;

export const CameraFeed = ({ onExpressionMatch }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const { isLoaded, handLandmarker, poseLandmarker, faceLandmarker } = useMediaPipe();
  
  const [cameraState, setCameraState] = useState('loading');
  const requestRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  
  const latestMatchRef = useRef({ gesture: GESTURES.NONE, signature: '' });
  const lastGestureRef = useRef('');
  const debounceTimeoutRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    const setupCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720, facingMode: "user" } 
        });
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.onloadedmetadata = () => {
            video.play();
            setCameraState('active');
          };
        }
      } catch (err) {
        console.error("Camera error:", err);
        setCameraState('blocked');
      }
    };

    setupCamera();

    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  const scheduleExpressionUpdate = useCallback(
    (next) => {
      const key = String(next.gesture);
      latestMatchRef.current = next;
      if (key === lastGestureRef.current) {
        return;
      }
      lastGestureRef.current = key;
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      debounceTimeoutRef.current = setTimeout(() => {
        debounceTimeoutRef.current = null;
        onExpressionMatch(latestMatchRef.current);
      }, MATCH_DEBOUNCE_MS);
    },
    [onExpressionMatch]
  );

  useEffect(() => {
    if (!isLoaded || cameraState !== 'active') return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    const drawingUtils = new DrawingUtils(ctx);

    const renderLoop = () => {
      if (video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        
        const startTimeMs = performance.now();
        const handResults = handLandmarker.detectForVideo(video, startTimeMs);
        const poseResults = poseLandmarker.detectForVideo(video, startTimeMs);
        const faceResults = faceLandmarker
          ? faceLandmarker.detectForVideo(video, startTimeMs)
          : { faceLandmarks: [], faceBlendshapes: [] };

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        ctx.save();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (handResults.landmarks) {
          for (const landmarks of handResults.landmarks) {
            drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
              color: "#22d3ee",
              lineWidth: 3
            });
            drawingUtils.drawLandmarks(landmarks, { color: "#ffffff", lineWidth: 2, radius: 3 });
          }
        }

        if (faceResults.faceLandmarks?.[0] && faceLandmarker) {
          const fl = faceResults.faceLandmarks[0];
          drawingUtils.drawConnectors(fl, FaceLandmarker.FACE_LANDMARKS_LIPS, {
            color: 'rgba(244, 114, 182, 0.85)',
            lineWidth: 1.5,
          });
        }

        if (poseResults.landmarks) {
          for (const landmarks of poseResults.landmarks) {
            const faceLandmarks = landmarks.slice(0, 7);
            drawingUtils.drawLandmarks(faceLandmarks, { color: "#a855f780", lineWidth: 1, radius: 1.5 });
          }
        }
        ctx.restore();

        const match = detectExpression(handResults.landmarks, poseResults.landmarks);
        scheduleExpressionUpdate(match);
      }
      requestRef.current = requestAnimationFrame(renderLoop);
    };

    requestRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      lastGestureRef.current = '';
    };
  }, [isLoaded, cameraState, handLandmarker, poseLandmarker, faceLandmarker, scheduleExpressionUpdate]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-black/30">
      {cameraState === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-white/50 space-y-4 bg-violet-950/40">
          <Loader2 className="w-12 h-12 animate-spin text-cyan-300" />
          <p className="text-sm font-medium tracking-wide">Warming up camera…</p>
        </div>
      )}

      {cameraState === 'blocked' && (
        <div className="relative z-20 flex flex-col items-center text-rose-300 space-y-4 max-w-sm text-center p-6 glass-panel rounded-3xl">
          <CameraOff className="w-14 h-14 opacity-80" />
          <h3 className="text-lg font-bold">Camera blocked</h3>
          <p className="text-sm text-white/60 leading-relaxed">
            Allow camera access in your browser to use gesture detection.
          </p>
        </div>
      )}

      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover -scale-x-100"
        playsInline
        muted
        style={{ display: cameraState === 'active' ? 'block' : 'none' }}
      />
      
      <div
        className="absolute inset-0 z-[3] pointer-events-none grid-editor-overlay opacity-30"
        aria-hidden
      />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none z-[4]"
      />

      {!isLoaded && cameraState === 'active' && (
        <div className="absolute inset-0 flex items-center justify-center bg-violet-950/50 backdrop-blur-sm z-10">
          <div className="flex items-center space-x-3 glass-pill px-5 py-2.5 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-cyan-300" />
            <span className="font-medium">Loading models…</span>
          </div>
        </div>
      )}

      {/* Top glass toolbar (editor-style) */}
      {cameraState === 'active' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 glass-pill px-1.5 py-1.5">
          {[
            { Icon: Wand2, label: 'Effects' },
            { Icon: SlidersHorizontal, label: 'Adjust' },
            { Icon: Scan, label: 'Framing' },
            { Icon: Sparkles, label: 'AI' },
          ].map(({ Icon, label }) => (
            <span
              key={label}
              className="p-2 rounded-2xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              title={label}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
            </span>
          ))}
        </div>
      )}

      {/* Status chip */}
      <div className="absolute top-3 left-3 z-20">
        <div className="flex items-center gap-2 glass-pill pl-2 pr-3 py-1.5">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              cameraState === 'active' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-rose-400'
            }`}
          />
          <span className="text-[10px] font-semibold tracking-widest uppercase text-white/90">
            {cameraState === 'active' ? 'Live' : 'Off'}
          </span>
        </div>
      </div>

      {/* Bottom glass label (reference: pill on image) */}
      {cameraState === 'active' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(90%,20rem)]">
          <div className="flex items-center justify-center gap-2 glass-pill py-2.5 px-4 rounded-2xl border-white/30">
            <span className="text-xs font-medium tracking-wide text-white/90">Camera</span>
            <span className="text-[10px] text-white/45 font-mono tabular-nums">· LIVE</span>
          </div>
        </div>
      )}
    </div>
  );
};
