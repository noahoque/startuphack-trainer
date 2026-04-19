import { getAngle, lm, visible, allVisible, backLean, scoreAngle, midpoint, pickVisible, avgAngle } from './angles.js'

// Landmark indices
const NOSE=0, LS=11, RS=12, LE=13, RE=14, LW=15, RW=16
const LH=23, RH=24, LK=25, RK=26, LA=27, RA=28

// Direction constants for correction arrows (canvas y grows downward)
const UP   = { x: 0, y: -1 }
const DOWN = { x: 0, y:  1 }

// ---------------------------------------------------------------------------
// Visibility helpers
// ---------------------------------------------------------------------------

const SQUAT_REQUIRED = [
  { name: 'a shoulder', indices: [LS, RS] },
  { name: 'a hip',      indices: [LH, RH] },
  { name: 'a knee',     indices: [LK, RK] },
  { name: 'an ankle',   indices: [LA, RA] },
]

const UPPER_REQUIRED = [
  { name: 'a shoulder', indices: [LS, RS] },
  { name: 'an elbow',   indices: [LE, RE] },
  { name: 'a wrist',    indices: [LW, RW] },
  { name: 'a hip',      indices: [LH, RH] },
]

const PUSHUP_REQUIRED = [
  ...UPPER_REQUIRED,
  { name: 'an ankle',   indices: [LA, RA] },
]

const LUNGE_REQUIRED = [
  { name: 'your left knee',   indices: [LK] },
  { name: 'your right knee',  indices: [RK] },
  { name: 'your left ankle',  indices: [LA] },
  { name: 'your right ankle', indices: [RA] },
  { name: 'your hips',        indices: [LH, RH] },
]

function getMissing(landmarks, groups) {
  const missing = []
  for (const g of groups) {
    if (!g.indices.some(i => visible(landmarks, i))) missing.push(g.name)
  }
  return missing
}

function listJoin(items) {
  if (!items.length) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1]
}

function missingResult(missing) {
  return {
    issues: [`Can't see ${listJoin(missing)} — step into frame`],
    arrows: [],
    poseVisible: false,
    isEngaged: false,
    visibilityMessage: `Can't see ${listJoin(missing)} — step into frame`,
    metrics: { isSquatting: false, isAtBottom: false, isStanding: true, avgKneeAngle: null },
    score: 0,
  }
}

// ---------------------------------------------------------------------------
// SQUAT
// ---------------------------------------------------------------------------

function checkSquatForm(landmarks) {
  const missing = getMissing(landmarks, SQUAT_REQUIRED)
  if (missing.length) return missingResult(missing)

  const issues = [], arrows = [], parts = []

  // ── Knee angles (bilateral) ────────────────────────────────────────────
  const lKnee = allVisible(landmarks, [LH, LK, LA])
    ? getAngle(lm(landmarks, LH), lm(landmarks, LK), lm(landmarks, LA)) : null
  const rKnee = allVisible(landmarks, [RH, RK, RA])
    ? getAngle(lm(landmarks, RH), lm(landmarks, RK), lm(landmarks, RA)) : null
  const avgKnee = lKnee !== null && rKnee !== null ? (lKnee + rKnee) / 2 : (lKnee ?? rKnee)

  // ── Hip hinge angle ────────────────────────────────────────────────────
  const lHip = allVisible(landmarks, [LS, LH, LK])
    ? getAngle(lm(landmarks, LS), lm(landmarks, LH), lm(landmarks, LK)) : null
  const rHip = allVisible(landmarks, [RS, RH, RK])
    ? getAngle(lm(landmarks, RS), lm(landmarks, RH), lm(landmarks, RK)) : null
  const avgHip = lHip !== null && rHip !== null ? (lHip + rHip) / 2 : (lHip ?? rHip)

  // ── Forward lean via Z-depth (works with front-facing camera) ──────────
  // MediaPipe z: more negative = closer to camera.
  // When leaning forward, shoulders come toward camera → shoulder.z < hip.z
  // leanZ > 0 means shoulders further back = upright; leanZ < -8 = leaning forward
  function zOf(idxA, idxB) {
    const a = visible(landmarks, idxA) ? landmarks[idxA].z : null
    const b = visible(landmarks, idxB) ? landmarks[idxB].z : null
    if (a !== null && b !== null) return (a + b) / 2
    return a ?? b
  }
  const shoulderZ = zOf(LS, RS)
  const hipZ      = zOf(LH, RH)
  const leanZ     = (shoulderZ !== null && hipZ !== null)
    ? (shoulderZ - hipZ) * 100   // positive = shoulder in front of hip = leaning forward
    : null

  // ── Also try x/y lean for side-camera fallback ────────────────────────
  const shoulderPt = pickVisible(landmarks, LS, RS)
  const hipPt      = pickVisible(landmarks, LH, RH)
  const leanXY     = shoulderPt && hipPt ? backLean(shoulderPt, hipPt) : null

  // Use whichever lean metric is more meaningful:
  // leanZ works from front camera, leanXY works from side camera
  const isLeaningForward =
    (leanZ !== null && leanZ > 10) ||      // significant z-depth lean
    (leanXY !== null && leanXY > 55)        // significant x/y lean (side cam)

  const isVeryLeaningForward =
    (leanZ !== null && leanZ > 18) ||
    (leanXY !== null && leanXY > 65)

  // ── Knee cave detection (front camera) ────────────────────────────────
  // If both knees AND both hips are visible, check if knees are narrower than hips
  const lKneePt = visible(landmarks, LK) ? landmarks[LK] : null
  const rKneePt = visible(landmarks, RK) ? landmarks[RK] : null
  const lHipPt  = visible(landmarks, LH) ? landmarks[LH] : null
  const rHipPt  = visible(landmarks, RH) ? landmarks[RH] : null
  const kneeCaveRatio = (lKneePt && rKneePt && lHipPt && rHipPt)
    ? Math.abs(lKneePt.x - rKneePt.x) / (Math.abs(lHipPt.x - rHipPt.x) + 1e-6)
    : null

  // ── State ──────────────────────────────────────────────────────────────
  const isSquatting = avgKnee !== null && avgKnee < 160
  const isAtBottom  = avgKnee !== null && avgKnee < 90   // stricter — true depth
  const isStanding  = avgKnee !== null && avgKnee > 155
  const isEngaged   = avgKnee !== null && avgKnee < 150

  const c = (cond, msg, arrowSpecs = []) => {
    if (cond) { issues.push({ cue: msg, type: msg, severity: 'high' }); for (const a of arrowSpecs) arrows.push(a) }
  }

  if (isSquatting) {
    // Depth — graduated feedback
    if (avgKnee !== null && avgKnee > 130) {
      c(true, 'Lower your hips', [{ idx: LH, dir: DOWN }, { idx: RH, dir: DOWN }])
    } else if (avgKnee !== null && avgKnee > 105) {
      c(true, 'A little deeper', [{ idx: LK, dir: DOWN }, { idx: RK, dir: DOWN }])
    }

    // Back lean / rounding — dual detection (front + side camera)
    if (isVeryLeaningForward) {
      c(true, 'Chest up, back straight', [{ idx: LS, dir: UP }, { idx: RS, dir: UP }])
    } else if (isLeaningForward) {
      c(true, 'Lift your chest', [{ idx: LS, dir: UP }])
    }

    // Knee cave
    if (kneeCaveRatio !== null && kneeCaveRatio < 0.78 && avgKnee < 150) {
      c(true, 'Push your knees out', [])
    }

    // Hip hinge
    if (avgHip !== null && avgHip > 125) {
      c(true, 'Push your hips back', [{ idx: LH, dir: DOWN }, { idx: RH, dir: DOWN }])
    }
  }

  // ── Score ──────────────────────────────────────────────────────────────
  if (avgKnee  !== null) parts.push(scoreAngle(avgKnee, 90))
  if (leanXY   !== null) parts.push(scoreAngle(leanXY, 35))
  if (avgHip   !== null) parts.push(scoreAngle(avgHip, 80))
  const score = parts.length ? Math.round(parts.reduce((a, b) => a + b) / parts.length) : 100

  return { issues, arrows, poseVisible: true, isEngaged, visibilityMessage: null, score,
    metrics: { avgKneeAngle: avgKnee !== null ? Math.round(avgKnee) : null, isSquatting, isAtBottom, isStanding } }
}

// ---------------------------------------------------------------------------
// LUNGE
// ---------------------------------------------------------------------------

function checkLungeForm(landmarks) {
  const missing = getMissing(landmarks, LUNGE_REQUIRED)
  if (missing.length) return missingResult(missing)

  const issues = [], arrows = [], parts = []

  const lKnee = allVisible(landmarks, [LH, LK, LA])
    ? getAngle(lm(landmarks, LH), lm(landmarks, LK), lm(landmarks, LA)) : null
  const rKnee = allVisible(landmarks, [RH, RK, RA])
    ? getAngle(lm(landmarks, RH), lm(landmarks, RK), lm(landmarks, RA)) : null

  const shoulderPt = pickVisible(landmarks, LS, RS)
  const hipPt      = pickVisible(landmarks, LH, RH)
  const lean = shoulderPt && hipPt ? backLean(shoulderPt, hipPt) : null

  const minKnee = lKnee !== null && rKnee !== null ? Math.min(lKnee, rKnee) : (lKnee ?? rKnee)
  const isEngaged = minKnee !== null && minKnee < 150

  const c = (cond, msg, arrowSpecs) => {
    if (cond) { issues.push({ cue: msg, type: msg, severity: 'high' }); for (const a of arrowSpecs) arrows.push(a) }
  }

  c(lKnee !== null && lKnee > 110, 'Lower your left knee', [{ idx: LK, dir: DOWN }])
  c(rKnee !== null && rKnee > 110, 'Lower your right knee', [{ idx: RK, dir: DOWN }])
  c(lKnee !== null && lKnee < 65,  'Left knee too deep — rise up', [{ idx: LK, dir: UP }])
  c(rKnee !== null && rKnee < 65,  'Right knee too deep — rise up', [{ idx: RK, dir: UP }])
  c(lean !== null && lean > 18,    'Stand tall — keep your torso upright', [{ idx: LS, dir: UP }, { idx: RS, dir: UP }])

  if (lKnee !== null) parts.push(scoreAngle(lKnee, 90))
  if (rKnee !== null) parts.push(scoreAngle(rKnee, 90))
  if (lean  !== null) parts.push(Math.max(0, 100 - lean * 2))
  const score = parts.length ? Math.round(parts.reduce((a, b) => a + b) / parts.length) : 100

  return { issues, arrows, poseVisible: true, isEngaged, visibilityMessage: null, score,
    metrics: { avgKneeAngle: minKnee !== null ? Math.round(minKnee) : null,
      isSquatting: isEngaged, isAtBottom: minKnee !== null && minKnee < 100, isStanding: minKnee !== null && minKnee > 155 } }
}

// ---------------------------------------------------------------------------
// PUSH-UP
// ---------------------------------------------------------------------------

function checkPushupForm(landmarks) {
  const missing = getMissing(landmarks, PUSHUP_REQUIRED)
  if (missing.length) return missingResult(missing)

  const issues = [], arrows = []

  const shoulderPt = pickVisible(landmarks, LS, RS)
  const hipPt      = pickVisible(landmarks, LH, RH)
  const anklePt    = pickVisible(landmarks, LA, RA)

  const lElbow = allVisible(landmarks, [LS, LE, LW])
    ? getAngle(lm(landmarks, LS), lm(landmarks, LE), lm(landmarks, LW)) : null
  const rElbow = allVisible(landmarks, [RS, RE, RW])
    ? getAngle(lm(landmarks, RS), lm(landmarks, RE), lm(landmarks, RW)) : null
  const elbow  = lElbow !== null && rElbow !== null ? (lElbow + rElbow) / 2 : (lElbow ?? rElbow)

  let hipDev = 0, bodyAngle = 0
  if (shoulderPt && hipPt && anklePt) {
    const dx = anklePt.x - shoulderPt.x
    const dy = anklePt.y - shoulderPt.y
    const bodyLen = Math.hypot(dx, dy) + 1e-6
    const t = ((hipPt.x - shoulderPt.x) * dx + (hipPt.y - shoulderPt.y) * dy) / (bodyLen * bodyLen)
    const projY = shoulderPt.y + t * dy
    hipDev = (hipPt.y - projY) / bodyLen
    bodyAngle = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI
  }

  const isEngaged = bodyAngle < 20

  const c = (cond, msg, arrowSpecs) => {
    if (cond) { issues.push({ cue: msg, type: msg, severity: 'high' }); for (const a of arrowSpecs) arrows.push(a) }
  }

  c(hipDev >  0.06, 'Hips sagging — brace your core', [{ idx: LH, dir: UP }, { idx: RH, dir: UP }])
  c(hipDev > 0.04 && hipDev <= 0.06, 'Squeeze your core — hips dropping', [{ idx: LH, dir: UP }])
  c(hipDev < -0.04, 'Lower your hips — keep a straight line', [{ idx: LH, dir: DOWN }, { idx: RH, dir: DOWN }])
  c(bodyAngle > 20, 'Straighten your body — head to heels', [{ idx: LH, dir: DOWN }, { idx: RH, dir: DOWN }])
  c(elbow !== null && elbow > 110 && elbow < 160 && bodyAngle < 20 && Math.abs(hipDev) < 0.10,
    'Lower your chest to the floor', [{ idx: LS, dir: DOWN }, { idx: RS, dir: DOWN }])

  const parts = [Math.max(0, 100 - Math.abs(hipDev) * 800), Math.max(0, 100 - bodyAngle * 3)]
  const score = Math.round(parts.reduce((a, b) => a + b) / parts.length)

  return { issues, arrows, poseVisible: true, isEngaged, visibilityMessage: null, score,
    metrics: { avgKneeAngle: elbow !== null ? Math.round(elbow) : null,
      isSquatting: isEngaged, isAtBottom: elbow !== null && elbow < 100,
      isStanding: elbow !== null && elbow > 160 } }
}

// ---------------------------------------------------------------------------
// SHOULDER PRESS (Palms-in press)
// ---------------------------------------------------------------------------

function checkShoulderPressForm(landmarks) {
  const missing = getMissing(landmarks, UPPER_REQUIRED)
  if (missing.length) return missingResult(missing)

  const issues = [], arrows = []

  const lElbow = allVisible(landmarks, [LS, LE, LW])
    ? getAngle(lm(landmarks, LS), lm(landmarks, LE), lm(landmarks, LW)) : null
  const rElbow = allVisible(landmarks, [RS, RE, RW])
    ? getAngle(lm(landmarks, RS), lm(landmarks, RE), lm(landmarks, RW)) : null
  const elbow  = lElbow !== null && rElbow !== null ? (lElbow + rElbow) / 2 : (lElbow ?? rElbow)

  const shoulderPt = pickVisible(landmarks, LS, RS)
  const hipPt      = pickVisible(landmarks, LH, RH)
  const wristPt    = pickVisible(landmarks, LW, RW)
  const nosePt     = visible(landmarks, NOSE) ? lm(landmarks, NOSE) : null

  const torsoLean  = shoulderPt && hipPt ? backLean(shoulderPt, hipPt) : null

  // Engaged = wrists at chest level or higher
  const chestY = shoulderPt && hipPt ? (shoulderPt.y + hipPt.y) / 2 : null
  const isEngaged = wristPt !== null && chestY !== null && wristPt.y < chestY

  const c = (cond, msg, arrowSpecs) => {
    if (cond) { issues.push({ cue: msg, type: msg, severity: 'high' }); for (const a of arrowSpecs) arrows.push(a) }
  }

  // Wrists above nose but arms not locked out
  const needsLockout = elbow !== null && nosePt && wristPt
    && wristPt.y < nosePt.y && elbow > 120 && elbow < 165
  c(needsLockout,                                         'Fully extend — lock out your arms', [{ idx: LW, dir: UP }, { idx: RW, dir: UP }])
  c(torsoLean !== null && torsoLean > 15,                 'Keep your torso upright — brace your core', [{ idx: LS, dir: UP }, { idx: RS, dir: UP }])
  c(torsoLean !== null && torsoLean > 8 && torsoLean <= 15, 'Slight lean — tuck your ribs in', [{ idx: LS, dir: UP }])

  const score = Math.max(0, 100 - issues.length * 30)

  return { issues, arrows, poseVisible: true, isEngaged, visibilityMessage: null, score,
    metrics: { avgKneeAngle: elbow !== null ? Math.round(elbow) : null,
      isSquatting: isEngaged, isAtBottom: elbow !== null && elbow < 100,
      isStanding: elbow !== null && elbow > 165 } }
}

// ---------------------------------------------------------------------------
// Exercise registry
// ---------------------------------------------------------------------------

export const exercises = {
  squat: {
    id: 'squat',
    name: 'Squat',
    tagline: 'King of lower-body movements',
    difficulty: 'Beginner',
    muscles: 'Legs · Glutes · Core',
    primaryMuscles: 'Thighs, Glutes',
    secondaryMuscles: 'Hamstrings, Core, Calves',
    color: '#5B6CF9',
    demoGifUrl: '/squat.gif.mp4',
    description: 'The squat is the most fundamental lower-body movement. Done correctly it builds strength through your entire lower body and core, and teaches your body to move safely under load.',
    setup: 'Stand with feet shoulder-width apart, toes turned slightly outward. Keep your weight in your heels throughout the movement.',
    cameraInstruction: 'Place phone to your side at hip height, 2–3 m away',
    commonErrors: [
      { label: 'Not going deep enough',    fix: 'Lower until hip crease reaches knee level' },
      { label: 'Rounding the lower back',  fix: 'Keep chest up and core braced throughout' },
      { label: 'Not hinging at the hips',  fix: 'Push your hips back as you descend' },
    ],
    repConfig: { enterBottom: 118, enterTop: 158, deepEnough: 90 },
    checkForm: checkSquatForm,
  },

  lunge: {
    id: 'lunge',
    name: 'Lunge',
    tagline: 'Unilateral strength and balance',
    difficulty: 'Beginner',
    muscles: 'Legs · Glutes · Core',
    primaryMuscles: 'Thighs, Glutes',
    secondaryMuscles: 'Hamstrings, Hip flexors, Core, Calves',
    color: '#F59E0B',
    demoGifUrl: '/lunge.gif.mp4',
    description: 'The lunge trains each leg independently, building balance and correcting strength imbalances. Step forward and lower until both knees reach roughly 90 degrees.',
    setup: 'Stand tall, feet hip-width apart. Step one foot forward, keeping your torso upright throughout. Alternate legs each rep.',
    cameraInstruction: 'Place phone to your side at hip height, 2–3 m away',
    commonErrors: [
      { label: 'Knee not bending to 90°',  fix: 'Lower your back knee closer to the floor' },
      { label: 'Torso leaning forward',     fix: 'Keep your chest tall and shoulders back' },
      { label: 'Front knee over toes',      fix: 'Take a longer stride and keep weight in heel' },
    ],
    repConfig: {
      enterBottom: 120, enterTop: 160, deepEnough: 100,
      measureBoth: true,  // track the more-bent knee for alternating lunges
    },
    checkForm: checkLungeForm,
  },

  pushup: {
    id: 'pushup',
    name: 'Push-up',
    tagline: 'Upper body pushing strength',
    difficulty: 'Beginner',
    muscles: 'Chest · Shoulders · Arms · Core',
    primaryMuscles: 'Chest, Shoulders, Triceps',
    secondaryMuscles: 'Core, Glutes',
    color: '#EF4444',
    demoGifUrl: '/pushup.gif.mp4',
    description: 'The push-up builds horizontal pushing strength and requires full-body tension. Maintaining a rigid plank position throughout is as important as the pressing motion.',
    setup: 'Place hands slightly wider than shoulder-width. Form a straight line from head to heels, engage your core, and lower until your chest is close to the floor.',
    cameraInstruction: 'Place phone to your side at ground level, 2–3 m away',
    commonErrors: [
      { label: 'Hips sagging',             fix: 'Squeeze glutes and brace core throughout' },
      { label: 'Not going low enough',      fix: 'Lower until chest is near the floor' },
      { label: 'Hips too high',             fix: 'Lower your hips to form a straight line' },
    ],
    repConfig: { enterBottom: 130, enterTop: 160, deepEnough: 100 },
    checkForm: checkPushupForm,
  },

  shoulderPress: {
    id: 'shoulderPress',
    name: 'Shoulder Press',
    tagline: 'Vertical pushing strength',
    difficulty: 'Beginner',
    muscles: 'Shoulders · Arms · Upper back · Core',
    primaryMuscles: 'Shoulders, Triceps',
    secondaryMuscles: 'Upper back, Chest, Core',
    color: '#10B981',
    demoGifUrl: null,
    description: 'The overhead press builds shoulder strength and stability. Full lockout at the top and controlled descent are the key cues to get right from day one.',
    setup: 'Hold weights at shoulder height, palms facing inward. Press directly overhead until arms are fully locked out. Avoid arching your lower back.',
    cameraInstruction: 'Place phone in front of you at chest height, 2 m away',
    commonErrors: [
      { label: 'Not locking out at top',    fix: 'Press until arms are fully straight' },
      { label: 'Arching the lower back',    fix: 'Brace your core and tuck your ribs' },
      { label: 'Pressing forward not up',   fix: 'Press the bar in a straight line upward' },
    ],
    repConfig: { enterBottom: 130, enterTop: 170, deepEnough: 100 },
    checkForm: checkShoulderPressForm,
  },
}

export const exerciseList = Object.values(exercises)
