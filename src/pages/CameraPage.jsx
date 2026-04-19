import { useState, useCallback, useRef, useEffect } from 'react'
import { CameraView }              from '../components/CameraView'
import { resetFeedback, announce } from '../utils/feedback'

export function CameraPage({ exercise, onBack, onFinish }) {
  const [repCount, setRepCount]   = useState(0)
  const [elapsed, setElapsed]     = useState(0)
  const [feedbackMsg, setFeedbackMsg] = useState(null)

  const repPhaseRef    = useRef('top')
  const minAngleRef    = useRef(null)
  const repCountRef    = useRef(0)
  const justCounted    = useRef(false)
  const startTimeRef   = useRef(Date.now())
  const issueCountsRef = useRef({})

  useEffect(() => {
    resetFeedback()
    return () => resetFeedback()
  }, [])

  useEffect(() => {
    const id = setInterval(() =>
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000)), 1000)
    return () => clearInterval(id)
  }, [])

  const handleFormUpdate = useCallback((data) => {
    const { metrics, issues, poseVisible, visibilityMessage, isEngaged } = data

    if (!poseVisible) {
      setFeedbackMsg({ text: visibilityMessage || 'Step into frame', type: 'info' })
      return
    }

    for (const issue of issues) {
      issueCountsRef.current[issue.cue] = (issueCountsRef.current[issue.cue] || 0) + 1
    }

    // Rep counter
    const cfg   = exercise.repConfig
    const angle = metrics.avgKneeAngle
    if (cfg && angle !== null) {
      if (repPhaseRef.current === 'top' && angle < cfg.enterBottom) {
        repPhaseRef.current = 'bottom'
        minAngleRef.current = angle
      } else if (repPhaseRef.current === 'bottom') {
        if (angle < minAngleRef.current) minAngleRef.current = angle
        if (angle > cfg.enterTop) {
          if (minAngleRef.current <= cfg.deepEnough) {
            repCountRef.current += 1
            justCounted.current  = true
            setRepCount(repCountRef.current)
          }
          repPhaseRef.current = 'top'
          minAngleRef.current = null
        }
      }
    }

    if (justCounted.current) {
      justCounted.current = false
      if (repCountRef.current === 1) announce('Just like that!')
    }

    if (!isEngaged) {
      setFeedbackMsg({ text: `Ready — start your ${exercise.name.toLowerCase()}`, type: 'ready' })
    } else if (issues.length > 0) {
      const top = issues.find(i => i.severity === 'high') || issues[0]
      setFeedbackMsg({ text: top.cue, type: 'error' })
    } else {
      setFeedbackMsg({ text: 'Good form — keep going', type: 'good' })
    }
  }, [exercise])

  const handleFinish = () => {
    onFinish({
      reps:        repCountRef.current,
      seconds:     Math.floor((Date.now() - startTimeRef.current) / 1000),
      exercise,
      issueCounts: { ...issueCountsRef.current },
    })
  }

  const min = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const sec = String(elapsed % 60).padStart(2, '0')

  const pc = {
    good:  { bg: 'rgba(16,185,129,0.92)',  text: '#fff' },
    error: { bg: 'rgba(220,38,38,0.92)',   text: '#fff' },
    ready: { bg: 'rgba(0,0,0,0.55)',       text: 'rgba(255,255,255,0.8)' },
    info:  { bg: 'rgba(0,0,0,0.55)',       text: 'rgba(255,255,255,0.8)' },
  }[feedbackMsg?.type || 'ready']

  return (
    // Full-screen layout — camera fills everything, overlays float on top
    <div style={{
      width: '100vw', height: '100dvh',
      background: '#000',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative', overflow: 'hidden',
    }}>

      {/* Camera — fills entire screen */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <CameraView exercise={exercise} onFormUpdate={handleFormUpdate} />
      </div>

      {/* Top bar — floats over camera */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        display: 'flex', alignItems: 'center',
        padding: '14px 16px',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, transparent 100%)',
        gap: 10, zIndex: 20,
      }}>
        <button onClick={onBack} style={{
          background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.3)',
          borderRadius: 12, width: 48, height: 48, cursor: 'pointer',
          fontSize: 24, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>‹</button>

        <span style={{ fontWeight: 800, fontSize: 18, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
          {exercise.name}
        </span>

        <span style={{ marginLeft: 'auto', fontSize: 18, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums', textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
          {min}:{sec}
        </span>

        <button onClick={handleFinish} style={{
          background: 'rgba(91,108,249,0.95)', backdropFilter: 'blur(8px)',
          border: 'none', borderRadius: 12,
          padding: '12px 22px', color: 'white', fontSize: 16, fontWeight: 700, cursor: 'pointer',
        }}>
          Done
        </button>
      </div>

      {/* Rep counter — large, bottom centre, floats over camera */}
      <div style={{
        position: 'absolute', bottom: 100, left: 0, right: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        zIndex: 20,
        pointerEvents: 'none',
      }}>
        <div style={{
          fontSize: 96, fontWeight: 900, color: '#fff', lineHeight: 1,
          textShadow: '0 4px 24px rgba(0,0,0,0.7)',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {repCount}
        </div>
        <div style={{
          fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.65)',
          letterSpacing: 2, textTransform: 'uppercase', marginTop: 2,
          textShadow: '0 2px 8px rgba(0,0,0,0.6)',
        }}>
          Reps
        </div>
      </div>

      {/* Feedback pill — bottom, floats over camera */}
      <div style={{
        position: 'absolute', bottom: 28, left: 20, right: 20,
        zIndex: 20,
      }}>
        <div style={{
          padding: '18px 24px', borderRadius: 18,
          background: pc.bg, backdropFilter: 'blur(12px)',
          textAlign: 'center', minHeight: 60,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background 0.25s',
        }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: pc.text }}>
            {feedbackMsg?.text || 'Get in front of the camera'}
          </span>
        </div>
      </div>
    </div>
  )
}
