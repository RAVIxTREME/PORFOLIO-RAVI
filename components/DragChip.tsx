'use client'

import type { CSSProperties } from 'react'
import { useSpringDrag } from '@/lib/useSpringDrag'
import { TechIcon, type TechIconName } from './icons'

// a stack badge you can flick around; it springs back into the row
export function DragChip({ name, icon, color }: { name: string; icon: TechIconName; color: string }) {
  const ref = useSpringDrag<HTMLLIElement>({ lean: 0.04 })
  return (
    <li ref={ref} className="chip-drag" style={{ '--dot': color } as CSSProperties}>
      <TechIcon name={icon} />
      {name}
    </li>
  )
}
