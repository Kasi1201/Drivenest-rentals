'use client'

import { useEffect, useState } from 'react'

export default function SplashGate({ children }: { children: React.ReactNode }) {
  const [show, setShow] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    // Check if splash was already shown in current browser session
    const seen = sessionStorage.getItem('drivenest-splash-seen')
    if (seen) return

    setShow(true)
    const startTime = Date.now()
    const DURATION = 10000 // 10 seconds

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime
      const pct = Math.min(100, Math.round((elapsed / DURATION) * 100))
      setProgress(pct)

      if (elapsed >= DURATION) {
        clearInterval(timer)
        sessionStorage.setItem('drivenest-splash-seen', '1')
        setShow(false)
      }
    }, 50)

    return () => clearInterval(timer)
  }, [])

  if (!show) return <>{children}</>

  return (
    <div className="splash-shell">
      <div className="splash-content">
        <img src="/logo.png" alt="DriveNest" className="splash-logo-img" />
        <h1 className="splash-title">DriveNest</h1>
        <p className="splash-subtitle">Rent Today • Drive Tomorrow</p>

        <div className="car-motion-container">
          <div className="road-line">
            <div className="car-icon" style={{ left: `${Math.min(92, Math.max(0, progress))}%` }}>
              🚘
            </div>
            <div className="road-track" />
          </div>
        </div>

        <div className="progress-container">
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="progress-info">
            <span>Initializing vehicle rental marketplace…</span>
            <span className="pct-num">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  )
}
