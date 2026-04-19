import { useRef, useCallback, useState } from 'react'
import { useCamera }    from '../hooks/useCamera'
import { usePose }      from '../hooks/usePose'
import { giveFeedback } from '../utils/feedback'

export function CameraView({ exercise, onFormUpdate }) {
  const { videoRef, status, error } = useCamera()
  const canvasRef = useRef(null)
  const [poseStatus, setPoseStatus] = useState('waiting')
  const [visMsg, setVisMsg]         = useState(null)

  const handleLandmarks = useCallback((landmarks) => {
    if (!landmarks) {
      setPoseStatus('waiting')
      setVisMsg(null)
      onFormUpdate({
        issues: [], arrows: [], poseVisible: false,
        visibilityMessage: 'Position your full body in frame',
        metrics: { isSquatting: false, isAtBottom: false, isStanding: true, avgKneeAngle: null },
      })
      return null
    }

    const result = exercise.checkForm(landmarks)

    if (!result.poseVisible) {
      setPoseStatus('partial')
      setVisMsg(result.visibilityMessage)
    } else {
      setPoseStatus('good')
      setVisMsg(null)
    }

    if (result.poseVisible) giveFeedback(result.issues, result.isEngaged)
    onFormUpdate(result)
    return result
  }, [exercise, onFormUpdate])

  const { modelLoaded } = usePose(videoRef, canvasRef, handleLandmarks)

  const notInFrame  = poseStatus !== 'good'
  const borderColor = notInFrame ? '#EF4444' : '#10B981'
  const showOverlay = notInFrame && status === 'ready' && modelLoaded

  return (
    <>
      <style>{`
        @keyframes framePulse   { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes overlayPulse { 0%,100%{opacity:0.85} 50%{opacity:0.6} }
      `}</style>

      <div style={{
        position: 'relative', width: '100%', background: '#000', overflow: 'hidden',
        outline: `${notInFrame ? 8 : 3}px solid ${borderColor}`,
        outlineOffset: `${notInFrame ? -8 : -3}px`,
        transition: 'outline-color 0.3s, outline-width 0.3s',
        animation: showOverlay ? 'framePulse 1s ease-in-out infinite' : 'none',
        height: '100%',
      }}>
        <video
          ref={videoRef}
          autoPlay playsInline muted
          style={{
            width: '100%', height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)',
          }}
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute', top: 0, left: 0,
            width: '100%', height: '100%',
            pointerEvents: 'none',
            transform: 'scaleX(-1)',
          }}
        />

        <Corner pos="tl" color={borderColor} />
        <Corner pos="tr" color={borderColor} />
        <Corner pos="bl" color={borderColor} />
        <Corner pos="br" color={borderColor} />

        {showOverlay && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(200, 20, 20, 0.82)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 16,
            animation: 'overlayPulse 1s ease-in-out infinite',
          }}>
            <BodySVG />
            <div style={{
              color: '#fff', fontSize: 34, fontWeight: 900, letterSpacing: 1,
              textAlign: 'center', textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}>
              {poseStatus === 'partial' ? 'BODY NOT VISIBLE' : 'NOT IN FRAME'}
            </div>
            <div style={{
              color: 'rgba(255,255,255,0.9)', fontSize: 18, fontWeight: 600,
              textAlign: 'center', padding: '0 28px',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}>
              Step back — full body must be visible
            </div>
          </div>
        )}

        {status === 'loading'               && <Overlay>Accessing camera…</Overlay>}
        {status === 'ready' && !modelLoaded && <Overlay>Loading AI model…</Overlay>}
        {status === 'error'                 && <Overlay accent>{error}</Overlay>}
      </div>
    </>
  )
}

function Corner({ pos, color }) {
  const size = 40, thick = 6, offset = 16
  const positions = {
    tl: { top: offset, left: offset,     borderTopWidth: thick,    borderLeftWidth: thick    },
    tr: { top: offset, right: offset,    borderTopWidth: thick,    borderRightWidth: thick   },
    bl: { bottom: offset, left: offset,  borderBottomWidth: thick, borderLeftWidth: thick    },
    br: { bottom: offset, right: offset, borderBottomWidth: thick, borderRightWidth: thick   },
  }
  return <div style={{
    position: 'absolute', width: size, height: size,
    borderStyle: 'solid', borderColor: color, borderWidth: 0,
    transition: 'border-color 0.3s', zIndex: 10,
    ...positions[pos],
  }} />
}

function BodySVG() {
  const s = 'rgba(255,255,255,0.95)'
  return (
    <svg width="90" height="140" viewBox="0 0 90 140" fill="none">
      <circle cx="45" cy="16" r="14" stroke={s} strokeWidth="4.5"/>
      <line x1="45" y1="30" x2="45" y2="76" stroke={s} strokeWidth="4.5" strokeLinecap="round"/>
      <line x1="18" y1="46" x2="72" y2="46" stroke={s} strokeWidth="4.5" strokeLinecap="round"/>
      <line x1="18" y1="46" x2="10" y2="74" stroke={s} strokeWidth="4" strokeLinecap="round"/>
      <line x1="72" y1="46" x2="80" y2="74" stroke={s} strokeWidth="4" strokeLinecap="round"/>
      <line x1="45" y1="76" x2="27" y2="112" stroke={s} strokeWidth="4.5" strokeLinecap="round"/>
      <line x1="45" y1="76" x2="63" y2="112" stroke={s} strokeWidth="4.5" strokeLinecap="round"/>
      <line x1="27" y1="112" x2="20" y2="130" stroke={s} strokeWidth="4" strokeLinecap="round"/>
      <line x1="63" y1="112" x2="70" y2="130" stroke={s} strokeWidth="4" strokeLinecap="round"/>
    </svg>
  )
}

function Overlay({ children, accent }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: accent ? 'rgba(192,57,43,0.85)' : 'rgba(0,0,0,0.75)',
      color: 'white', fontSize: 16, fontWeight: 600, padding: 16, textAlign: 'center',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {children}
    </div>
  )
}
