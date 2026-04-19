/**
 * Voice feedback — robust cross-platform implementation.
 *
 * iOS Safari fixes:
 * 1. unlockAudio() must be called inside a user gesture (button tap)
 * 2. We speak a real (audible but short) utterance to unlock, not silent
 * 3. We never call cancel() during normal feedback — just queue naturally
 * 4. Keepalive fires every 5s to prevent iOS from killing the synthesis queue
 */

const TTS = typeof window !== 'undefined' ? window.speechSynthesis : null

const spokenIssues   = new Map()
const FORGET_MS      = 4000
const MIN_GAP_MS     = 4500

let currentUtterance = null
let announcePending  = false
let lastSpeakTime    = 0
let selectedVoice    = null
let audioUnlocked    = false

function pickVoice() {
  const voices = TTS?.getVoices() || []
  if (!voices.length) return null

  const tiers = [
    v => /^en/i.test(v.lang) && /natural/i.test(v.name),
    v => /^en/i.test(v.lang) && /(online|neural)/i.test(v.name),
    v => /^en-US/i.test(v.lang),
    v => /^en/i.test(v.lang),
  ]
  for (const match of tiers) {
    const found = voices.find(match)
    if (found) return found
  }
  return voices[0] || null
}

function getVoice() {
  if (selectedVoice) return selectedVoice
  selectedVoice = pickVoice()
  return selectedVoice
}

if (TTS) {
  TTS.addEventListener('voiceschanged', () => {
    selectedVoice = null
    getVoice()
  })
}

// Aggressive iOS keepalive — fires every 5s
// iOS kills the synthesis queue after ~15s of inactivity
let keepaliveId = null
function startKeepalive() {
  if (keepaliveId) return
  keepaliveId = setInterval(() => {
    if (!TTS || !audioUnlocked) return
    // iOS trick: pause + resume keeps the context alive even if nothing is speaking
    if (TTS.paused) TTS.resume()
    if (!TTS.speaking && !TTS.pending) {
      // Queue is empty and idle — iOS may have killed it
      // Speak a zero-length pause to keep it warm
      const keepWarm = new SpeechSynthesisUtterance('\u200b')
      keepWarm.volume = 0
      keepWarm.rate   = 10
      TTS.speak(keepWarm)
    }
    if (TTS.speaking) { TTS.pause(); TTS.resume() }
  }, 5000)
}

function makeSpeech(text, rate = 0.95, pitch = 0.9, volume = 1.0) {
  const u   = new SpeechSynthesisUtterance(text)
  const v   = getVoice()
  if (v) u.voice = v
  u.rate   = rate
  u.pitch  = pitch
  u.volume = volume
  u.lang   = 'en-US'
  return u
}

/**
 * MUST be called inside a user gesture (button tap).
 * Speaks a real short word — iOS requires actual audio output to unlock,
 * not just a zero-volume utterance.
 */
export function unlockAudio() {
  if (!TTS || audioUnlocked) return
  audioUnlocked = true

  // Cancel anything pending first
  TTS.cancel()

  // Speak a real utterance — iOS needs actual audio output in the gesture
  const u = makeSpeech('Ready', 1.0, 1.0, 0.01)  // very quiet but real
  u.onend   = () => { startKeepalive() }
  u.onerror = () => { startKeepalive() }
  TTS.speak(u)
}

/**
 * One-shot celebration (e.g. "Just like that!" on first rep).
 */
export function announce(text) {
  if (!TTS || !audioUnlocked) return
  TTS.cancel()
  currentUtterance = null
  announcePending  = true
  lastSpeakTime    = Date.now()

  const u = makeSpeech(text, 1.0, 1.1, 1.0)
  u.onend   = () => { announcePending = false }
  u.onerror = () => { announcePending = false }
  TTS.speak(u)
}

/**
 * Called every frame. Speaks newly-appearing issues one at a time.
 */
export function giveFeedback(issues, isEngaged = true) {
  if (!TTS || !audioUnlocked) return
  if (announcePending) return

  const now       = Date.now()
  const activeSet = new Set(issues.map(i => i.cue))

  // Refresh last-seen timestamps
  for (const issue of issues) {
    if (spokenIssues.has(issue.cue)) spokenIssues.set(issue.cue, now)
  }

  // Speak next new issue if engaged, nothing playing, gap elapsed
  if (isEngaged && currentUtterance === null && now - lastSpeakTime >= MIN_GAP_MS) {
    for (const issue of issues) {
      if (spokenIssues.has(issue.cue)) continue
      const u      = makeSpeech(issue.cue)
      const spoken = issue.cue
      u.onend   = () => { if (currentUtterance === spoken) currentUtterance = null }
      u.onerror = () => { if (currentUtterance === spoken) currentUtterance = null }
      currentUtterance = spoken
      lastSpeakTime    = now
      spokenIssues.set(spoken, now)
      TTS.speak(u)
      break
    }
  }

  // Forget stale issues
  for (const [cue, lastSeen] of spokenIssues) {
    if (!activeSet.has(cue) && now - lastSeen > FORGET_MS) {
      spokenIssues.delete(cue)
    }
  }
}

export function resetFeedback() {
  spokenIssues.clear()
  currentUtterance = null
  announcePending  = false
  TTS?.cancel()
}
