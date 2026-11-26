'use client'

import { useEffect, useState } from 'react'

const fmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
})

/** India (IST) local time, ticking every second (blank until mounted to avoid a hydration mismatch) */
export function LiveClock({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    const first = window.setTimeout(() => setNow(new Date()), 0)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(first)
    }
  }, [])

  return (
    <time className={className} dateTime={now?.toISOString()}>
      {now ? fmt.format(now).toUpperCase() : '--:--:--'}
    </time>
  )
}
