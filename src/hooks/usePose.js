import { useEffect, useRef, useState } from 'react'
import { PoseLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision'

// Draw a correction arrow on canvas (pixel coordinates)
function drawArrow(ctx, x, y, dx, dy, len, color) {
  const m = Math.hypot(dx, dy) || 1
  const ux = dx / m, uy = dy / m
  const startX = x + ux * 16
  const startY = y + uy * 16
  const tipX   = x + ux * len
  const tipY   = y + uy * len

  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle   = color
  ctx.lineWidth   = 7
  ctx.lineCap     = 'round'
  ctx.lineJoin    = 'round'

  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.lineTo(tipX, tipY)
  ctx.stroke()

  // Arrowhead
  const head = 20
  const ang  = Math.atan2(uy, ux)
  ctx.beginPath()
  ctx.moveTo(tipX, tipY)
  ctx.lineTo(tipX - head * Math.cos(ang - Math.PI / 6), tipY - head * Math.sin(ang - Math.PI / 6))
  ctx.lineTo(tipX - head * Math.cos(ang + Math.PI / 6), tipY - head * Math.sin(ang + Math.PI / 6))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function usePose(videoRef, canvasRef, onLandmarks) {
  const landmarkerRef = useRef(null)
  const rafRef        = useRef(null)
  const callbackRef   = useRef(onLandmarks)
  const [modelLoaded, setModelLoaded] = useState(false)

  useEffect(() => { callbackRef.current = onLandmarks }, [onLandmarks])

  useEffect(() => {
    async function loadModel() {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm'
      )
      landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      })
      setModelLoaded(true)
    }
    loadModel().catch(console.error)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  useEffect(() => {
    if (!modelLoaded) return

    function detect() {
      const video  = videoRef.current
      const canvas = canvasRef.current

      if (!video || !canvas || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(detect)
        return
      }

      if (canvas.width !== video.videoWidth) {
        canvas.width  = video.videoWidth
        canvas.height = video.videoHeight
      }

      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const result = landmarkerRef.current.detectForVideo(video, performance.now())

      if (result.landmarks.length > 0) {
        const lms = result.landmarks[0]
        const W   = canvas.width
        const H   = canvas.height

        // Draw skeleton
        const utils = new DrawingUtils(ctx)
        utils.drawConnectors(lms, PoseLandmarker.POSE_CONNECTIONS, {
          color: 'rgba(255,255,255,0.4)', lineWidth: 2,
        })
        utils.drawLandmarks(lms, { color: '#00FF88', lineWidth: 1, radius: 4 })

        // Call form checker — returns result with arrows
        const formResult = callbackRef.current(lms)

        // Draw correction arrows on canvas
        if (formResult?.arrows?.length) {
          for (const arrow of formResult.arrows) {
            const lm = lms[arrow.idx]
            if (!lm) continue
            // Convert normalized → pixel. Canvas is CSS-mirrored so x is natural
            const px = lm.x * W
            const py = lm.y * H
            drawArrow(ctx, px, py, arrow.dir.x, arrow.dir.y, 100, '#FF3030')
          }
        }

      } else {
        callbackRef.current(null)
      }

      rafRef.current = requestAnimationFrame(detect)
    }

    detect()
    return () => cancelAnimationFrame(rafRef.current)
  }, [modelLoaded, videoRef, canvasRef])

  return { modelLoaded }
}
