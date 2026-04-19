import { useEffect, useRef, useState } from 'react'

export function useCamera() {
  const videoRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [error, setError]   = useState(null)

  useEffect(() => {
    setStatus('loading')
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then(stream => {
        if (!videoRef.current) return
        videoRef.current.srcObject = stream
        videoRef.current.onloadeddata = () => setStatus('ready')
      })
      .catch(err => {
        setError(err.name === 'NotAllowedError'
          ? 'Camera permission denied — please allow access and reload.'
          : err.message)
        setStatus('error')
      })

    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  return { videoRef, status, error }
}
