export const GESTURES = {
  PEACE: 'PEACE',
  FACEPALM: 'FACEPALM',
  THUMBS_UP: 'THUMBS_UP',
  /** Meme pool: public/memes/PRAY — detected as two-hand “heart” shape */
  PRAY: 'PRAY',
  NONE: 'NONE',
};

// MediaPipe hand: 0 wrist; thumb 1–4; index 5–8; middle 9–12; ring 13–16; pinky 17–20
// Pose: nose for “hand near face” (facepalm)
const POSE = {
  NOSE: 0,
};

const GESTURE_PRIORITY = {
  [GESTURES.PEACE]: 5,
  [GESTURES.THUMBS_UP]: 4,
  [GESTURES.PRAY]: 4,
  [GESTURES.FACEPALM]: 2,
  [GESTURES.NONE]: -1,
};

const dist = (a, b) =>
  Math.hypot((a.x ?? 0) - (b.x ?? 0), (a.y ?? 0) - (b.y ?? 0));

const fingerExtended = (wrist, pip, tip) => {
  if (!wrist || !pip || !tip) return false;
  return dist(wrist, tip) > dist(wrist, pip) * 1.08;
};

const classifyHandShape = (hand, nose) => {
  const w = hand[0];
  const MIDDLE_MCP = hand[9];
  const INDEX_PIP = hand[6];
  const INDEX_TIP = hand[8];
  const MIDDLE_PIP = hand[10];
  const MIDDLE_TIP = hand[12];
  const RING_PIP = hand[14];
  const RING_TIP = hand[16];
  const PINKY_PIP = hand[18];
  const PINKY_TIP = hand[20];
  const THUMB_IP = hand[3];
  const THUMB_TIP = hand[4];

  const iExt = fingerExtended(w, INDEX_PIP, INDEX_TIP);
  const mExt = fingerExtended(w, MIDDLE_PIP, MIDDLE_TIP);
  const rExt = fingerExtended(w, RING_PIP, RING_TIP);
  const pExt = fingerExtended(w, PINKY_PIP, PINKY_TIP);
  const tExt = fingerExtended(w, THUMB_IP, THUMB_TIP);

  const handSpan = dist(w, MIDDLE_MCP) + 1e-4;
  const peaceSpread = dist(INDEX_TIP, MIDDLE_TIP) / handSpan;
  const looksLikePeace = iExt && mExt && !rExt && !pExt && peaceSpread > 0.32;

  const othersFurled = !iExt && !mExt && !rExt && !pExt;
  const tipD = (tip) => dist(w, tip);
  const maxOtherTip = Math.max(
    tipD(INDEX_TIP),
    tipD(MIDDLE_TIP),
    tipD(RING_TIP),
    tipD(PINKY_TIP)
  );
  const looksLikeThumbsUp = tExt && othersFurled && tipD(THUMB_TIP) >= maxOtherTip * 0.92;

  let looksLikeFacepalm = false;
  if (nose) {
    const handCenter = hand[9];
    const toFace = dist(handCenter, nose);
    const nearFace = toFace < 0.2;
    const notThumbs = !looksLikeThumbsUp;
    const notPeace = !looksLikePeace;
    const fingersCompact = peaceSpread < 0.3;
    if (nearFace && notPeace && notThumbs && (fingersCompact || toFace < 0.1)) {
      looksLikeFacepalm = true;
    }
  }

  if (looksLikePeace) return { gesture: GESTURES.PEACE, strength: 3 + peaceSpread };
  if (looksLikeThumbsUp) return { gesture: GESTURES.THUMBS_UP, strength: 3.5 };
  if (looksLikeFacepalm) return { gesture: GESTURES.FACEPALM, strength: 2 };

  return { gesture: GESTURES.NONE, strength: 0 };
};

/**
 * Two hands forming a “heart” (thumbs / bases together, index arch above).
 * Uses the PRAY meme folder.
 */
const classifyHeartHands = (handLandmarksList) => {
  const hands = handLandmarksList;
  if (hands.length < 2) return { gesture: GESTURES.NONE, strength: 0 };
  const sorted = [...hands].sort((a, b) => (a[0].x ?? 0) - (b[0].x ?? 0));
  const L = sorted[0];
  const R = sorted[sorted.length - 1];
  const dW = dist(L[0], R[0]);
  const dThumb = dist(L[4], R[4]);
  const dIndex = dist(L[8], R[8]);
  if (dW < 0.04 || dW > 0.55) return { gesture: GESTURES.NONE, strength: 0 };
  if (dThumb > 0.24) return { gesture: GESTURES.NONE, strength: 0 };
  if (dIndex < 0.05 || dIndex > 0.5) return { gesture: GESTURES.NONE, strength: 0 };
  const s =
    2.6 +
    (0.2 - dThumb) * 5 +
    Math.max(0, 0.28 - Math.abs(0.22 - dIndex)) * 3;
  return { gesture: GESTURES.PRAY, strength: s };
};

const bestHandFromList = (handLandmarksList, nose) => {
  if (!handLandmarksList?.length) return null;

  const center = { x: 0.5, y: 0.5 };
  const scored = handLandmarksList.map((hand) => {
    const w = hand[0];
    const dCenter = 1 - Math.hypot((w.x ?? 0) - center.x, (w.y ?? 0) - center.y) / 0.71;
    const c = classifyHandShape(hand, nose);
    return {
      hand,
      gesture: c.gesture,
      strength: c.strength * (0.6 + 0.4 * Math.max(0, dCenter)),
    };
  });

  const candidates = scored.filter((s) => s.gesture !== GESTURES.NONE);
  if (candidates.length === 0) return { gesture: GESTURES.NONE, strength: 0 };

  candidates.sort(
    (a, b) =>
      GESTURE_PRIORITY[b.gesture] - GESTURE_PRIORITY[a.gesture] || b.strength - a.strength
  );
  return { gesture: candidates[0].gesture, strength: candidates[0].strength };
};

/**
 * Two-hand heart (→ PRAY pool), else peace / facepalm / thumbs-up. Meme folders under public/memes/
 * (plus files at public/memes root in every pool).
 * @param {import('@mediapipe/tasks-vision').NormalizedLandmark[][] | null | undefined} handLandmarksList
 * @param {import('@mediapipe/tasks-vision').NormalizedLandmark[][] | null | undefined} poseLandmarksList
 */
export const detectExpression = (handLandmarksList, poseLandmarksList) => {
  const pose = poseLandmarksList?.[0];
  const nose = pose?.[POSE.NOSE] ?? null;

  if (handLandmarksList?.length >= 2) {
    const heart = classifyHeartHands(handLandmarksList);
    if (heart.gesture === GESTURES.PRAY) {
      return { gesture: GESTURES.PRAY, signature: '' };
    }
  }

  if (handLandmarksList?.length) {
    const fromHands = bestHandFromList(handLandmarksList, nose);
    if (fromHands && fromHands.gesture !== GESTURES.NONE) {
      return { gesture: fromHands.gesture, signature: '' };
    }
  }

  return { gesture: GESTURES.NONE, signature: '' };
};

/** @deprecated use detectExpression */
export const detectGesture = (handLandmarksList, poseLandmarksList) => {
  return detectExpression(handLandmarksList, poseLandmarksList).gesture;
};
