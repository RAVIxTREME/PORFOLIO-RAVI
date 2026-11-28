'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { content } from '@/lib/content'
import { Avatar } from './Avatar'

const STRING = 80 // resting string length, px
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * The hanging ID card from the about section. It's a damped pendulum: drag it
 * to swing it (or stretch the string), let go and it swings back; a light
 * breeze keeps it moving and scrolling the page knocks it about. Tap flips it.
 */
export function IdCard() {
  const swingRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<HTMLSpanElement>(null)
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    const swing = swingRef.current
    const card = cardRef.current
    const pin = pinRef.current
    if (!swing || !card || !pin) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // theta is the CSS rotation in radians (positive = clockwise)
    let theta = 0.06, omega = 0
    let len = STRING, vLen = 0
    let dragging = false
    let pointer = -1
    let grabAngle = 0, grabTheta = 0, grabDist = 0, grabLen = 0
    let startX = 0, startY = 0, moved = 0
    let lastMoveT = 0, lastT = 0, raf = 0
    let visible = false

    const pivot = () => {
      const r = pin.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }

    const write = () => {
      swing.style.setProperty('--theta', `${((theta * 180) / Math.PI).toFixed(3)}deg`)
      swing.style.setProperty('--len', `${len.toFixed(2)}px`)
    }

    const step = (t: number) => {
      const dt = Math.min(0.032, (t - lastT) / 1000 || 0.016)
      lastT = t
      if (!dragging) {
        const breeze = reduceMotion ? 0 : 0.45 * Math.sin(t / 1000 * 1.3)
        omega += (-18 * Math.sin(theta) - 1.1 * omega + breeze) * dt
        theta += omega * dt
        vLen += (-160 * (len - STRING) - 9 * vLen) * dt
        len += vLen * dt
      }
      write()
      raf = visible || dragging ? requestAnimationFrame(step) : 0
    }
    const run = () => {
      if (raf) return
      lastT = performance.now()
      raf = requestAnimationFrame(step)
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) run()
    })
    io.observe(card)

    let lastScroll = window.scrollY
    const onScroll = () => {
      const dy = window.scrollY - lastScroll
      lastScroll = window.scrollY
      if (visible && !dragging && !reduceMotion) omega += clamp(dy * 0.0007, -0.5, 0.5)
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || dragging) return
      const p = pivot()
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      dragging = true
      pointer = e.pointerId
      grabAngle = Math.atan2(dx, dy)
      grabTheta = theta
      grabDist = Math.hypot(dx, dy)
      grabLen = len
      startX = e.clientX
      startY = e.clientY
      moved = 0
      omega = 0
      vLen = 0
      lastMoveT = performance.now()
      card.setPointerCapture(pointer)
      card.classList.add('is-dragging')
      run()
    }

    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointer) return
      const p = pivot()
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      // the card swings toward the pointer, so the angle change is mirrored
      let da = Math.atan2(dx, dy) - grabAngle
      if (da > Math.PI) da -= 2 * Math.PI
      if (da < -Math.PI) da += 2 * Math.PI
      const next = clamp(grabTheta - da, -1.3, 1.3)
      const now = performance.now()
      omega = (next - theta) / (Math.max(1, now - lastMoveT) / 1000)
      lastMoveT = now
      theta = next
      len = clamp(grabLen + (Math.hypot(dx, dy) - grabDist), STRING * 0.7, STRING * 2.4)
      moved = Math.max(moved, Math.hypot(e.clientX - startX, e.clientY - startY))
    }

    const release = (e: PointerEvent, cancelled: boolean) => {
      if (!dragging || e.pointerId !== pointer) return
      dragging = false
      if (card.hasPointerCapture(pointer)) card.releasePointerCapture(pointer)
      card.classList.remove('is-dragging')
      if (performance.now() - lastMoveT > 80) omega = 0
      omega = clamp(omega, -9, 9)
      if (!cancelled && moved < 6) setFlipped((f) => !f)
      run()
    }
    const onUp = (e: PointerEvent) => release(e, false)
    const onCancel = (e: PointerEvent) => release(e, true)

    write()
    card.addEventListener('pointerdown', onDown)
    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerup', onUp)
    card.addEventListener('pointercancel', onCancel)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      card.removeEventListener('pointerdown', onDown)
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerup', onUp)
      card.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setFlipped((f) => !f)
    }
  }

  return (
    <div className="lanyard">
      <span className="lanyard-pin" ref={pinRef} />
      <div className="lanyard-swing" ref={swingRef}>
        <span className="lanyard-string" />
        <div
          className="lanyard-card"
          ref={cardRef}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label="ID card — press to flip"
          onKeyDown={onKey}
        >
          <span className="lanyard-clip" />
          <div className={`idcard${flipped ? ' is-flipped' : ''}`}>
            <div className="idcard-face idcard-front">
              <div className="idcard-screen">
                {content.photo ? (
                  <Image src={content.photo} alt={content.name} fill sizes="340px" className="idcard-photo" priority draggable={false} />
                ) : (
                  <Avatar className="idcard-avatar" />
                )}
                <span className="idcard-name">{content.name}</span>
              </div>
            </div>
            <div className="idcard-face idcard-back">
              <div className="idcard-screen idcard-screen--back">
                <span className="idcard-label">Developer ID</span>
                <span className="idcard-big">{content.name}</span>
                <dl className="idcard-fields">
                  <div>
                    <dt>Role</dt>
                    <dd>{content.role}</dd>
                  </div>
                  <div>
                    <dt>Based in</dt>
                    <dd>{content.location.split(',').slice(0, 2).join(',')}</dd>
                  </div>
                  <div>
                    <dt>Studying</dt>
                    <dd>{content.education[1].degree}</dd>
                  </div>
                  <div>
                    {/* <dt>Valid thru</dt>
                    <dd>{content.education[0].period.split('–')[1]?.trim()}</dd> */}
                  </div>
                </dl>
                <span className="idcard-barcode" aria-hidden />
                <span className="idcard-email">{content.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="play-hint">drag me · tap to flip</p>
    </div>
  )
}
