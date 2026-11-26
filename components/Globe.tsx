'use client'

import { useEffect, useRef } from 'react'

// Nashik
const PIN = { lat: 19.99, lon: 73.78 }
const rad = (d: number) => (d * Math.PI) / 180

/**
 * A slowly spinning wireframe globe with a pulsing pin on Nashik. Plain
 * canvas: an orthographic projection of latitude/longitude lines.
 */
export function Globe({ size = 120 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)
    const r = size / 2 - 6
    const c = size / 2
    const tilt = rad(-18)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // project lat/lon onto the disc for a globe rotated by `spin`
    const project = (lat: number, lon: number, spin: number) => {
      const la = rad(lat)
      const lo = rad(lon) + spin
      const x = Math.cos(la) * Math.sin(lo)
      const y0 = Math.sin(la)
      const z0 = Math.cos(la) * Math.cos(lo)
      // tip the north pole toward the viewer a little
      const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt)
      const z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt)
      return { x: c + x * r, y: c - y * r, front: z > 0 }
    }

    const line = (pts: { x: number; y: number; front: boolean }[]) => {
      ctx.beginPath()
      let pen = false
      for (const p of pts) {
        if (!p.front) {
          pen = false
          continue
        }
        if (pen) ctx.lineTo(p.x, p.y)
        else ctx.moveTo(p.x, p.y)
        pen = true
      }
      ctx.stroke()
    }

    let raf = 0
    let visible = true
    // start with Nashik facing the viewer
    let spin = -rad(PIN.lon)
    let last = performance.now()

    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      if (!reduceMotion) spin += dt * 0.25
      ctx.clearRect(0, 0, size, size)

      const g = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r)
      g.addColorStop(0, '#2a2a5c')
      g.addColorStop(1, '#0d0c24')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(c, c, r, 0, Math.PI * 2)
      ctx.fill()

      ctx.lineWidth = 0.7
      ctx.strokeStyle = 'rgba(200, 205, 255, 0.28)'
      for (let lat = -60; lat <= 60; lat += 30) {
        line(Array.from({ length: 73 }, (_, i) => project(lat, i * 5 - 180, spin)))
      }
      for (let lon = 0; lon < 360; lon += 30) {
        line(Array.from({ length: 37 }, (_, i) => project(i * 5 - 90, lon, spin)))
      }

      ctx.strokeStyle = 'rgba(200, 205, 255, 0.5)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(c, c, r, 0, Math.PI * 2)
      ctx.stroke()

      const p = project(PIN.lat, PIN.lon, spin)
      if (p.front) {
        const pulse = (t / 1400) % 1
        ctx.fillStyle = `rgba(227, 20, 30, ${0.45 * (1 - pulse)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3 + pulse * 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ff3b44'
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = visible && !reduceMotion ? requestAnimationFrame(draw) : 0
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
    })
    io.observe(canvas)
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [size])

  return <canvas ref={ref} className="globe" style={{ width: size, height: size }} aria-label="Globe with a pin on Nashik, India" role="img" />
}
