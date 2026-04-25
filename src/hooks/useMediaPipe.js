import { useEffect, useState } from 'react';
import { FilesetResolver, HandLandmarker, PoseLandmarker, FaceLandmarker } from '@mediapipe/tasks-vision';

const WASM =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const MEDIAPIPE_FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export const useMediaPipe = () => {
  const [state, setState] = useState({
    hand: null,
    pose: null,
    face: null,
    isLoaded: false,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const initModels = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM);

        const [hand, pose] = await Promise.all([
          HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
          }),
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/pose_landmarker_lite.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
          }),
        ]);

        if (!isMounted) return;
        setState((s) => ({ ...s, hand, pose, isLoaded: true, error: null }));

        try {
          const face = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_FACE_MODEL,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numFaces: 1,
            minFaceDetectionConfidence: 0.3,
            minFacePresenceConfidence: 0.3,
            minTrackingConfidence: 0.3,
            outputFaceBlendshapes: true,
          });
          if (isMounted) {
            setState((s) => ({ ...s, face }));
          }
        } catch (faceErr) {
          console.warn('Face landmarker (expressions) failed to load; using pose + hands only.', faceErr);
        }
      } catch (err) {
        if (isMounted) {
          setState((s) => ({ ...s, error: err.message, isLoaded: false }));
          console.error('Failed to load MediaPipe models:', err);
        }
      }
    };

    initModels();

    return () => {
      isMounted = false;
    };
  }, []);

  return {
    isLoaded: state.isLoaded,
    error: state.error,
    handLandmarker: state.hand,
    poseLandmarker: state.pose,
    faceLandmarker: state.face,
  };
};
