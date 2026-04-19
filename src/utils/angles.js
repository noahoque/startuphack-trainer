/**
 * All functions work with normalized MediaPipe coordinates (0-1).
 * angle() uses dot-product — numerically stable for any coordinate scale.
 */

export function getAngle(a, b, c) {
  const bax = a.x - b.x, bay = a.y - b.y
  const bcx = c.x - b.x, bcy = c.y - b.y
  const dot = bax * bcx + bay * bcy
  const mag = Math.sqrt(bax*bax + bay*bay) * Math.sqrt(bcx*bcx + bcy*bcy) + 1e-6
  return Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180 / Math.PI
}

export function lm(landmarks, idx) {
  return { x: landmarks[idx].x, y: landmarks[idx].y }
}

export function visible(landmarks, idx) {
  const p = landmarks[idx]
  if (!p) return false
  if (p.visibility !== undefined) return p.visibility > 0.5
  return true
}

export function allVisible(landmarks, idxs) {
  return idxs.every(i => visible(landmarks, i))
}

// Degrees of forward lean from vertical (0=upright, 90=horizontal)
export function backLean(shoulder, hip) {
  const dx = shoulder.x - hip.x
  const dy = shoulder.y - hip.y
  return Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI
}

export function scoreAngle(actual, ideal, sensitivity = 1.0) {
  return Math.max(0, 100 - Math.abs(actual - ideal) * sensitivity)
}

// Return midpoint of two points
export function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

// Pick the first visible landmark from a pair (or midpoint if both visible)
export function pickVisible(landmarks, lIdx, rIdx) {
  const lOk = visible(landmarks, lIdx)
  const rOk = visible(landmarks, rIdx)
  if (lOk && rOk) return midpoint(lm(landmarks, lIdx), lm(landmarks, rIdx))
  if (lOk) return lm(landmarks, lIdx)
  if (rOk) return lm(landmarks, rIdx)
  return null
}

// Average angle from two joint triples, using whichever sides are visible
export function avgAngle(landmarks, triA, triB) {
  const aVis = allVisible(landmarks, triA)
  const bVis = allVisible(landmarks, triB)
  const a = aVis ? getAngle(lm(landmarks, triA[0]), lm(landmarks, triA[1]), lm(landmarks, triA[2])) : null
  const b = bVis ? getAngle(lm(landmarks, triB[0]), lm(landmarks, triB[1]), lm(landmarks, triB[2])) : null
  if (a !== null && b !== null) return (a + b) / 2
  return a ?? b
}
