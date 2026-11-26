// Posing for the jointed hiker figure (components/SkyAmbient's <Hiker>) that
// the sky hero walks up the mountain. Angles in degrees; negative swings a
// limb forward (he faces +x).

export type LimbId = 'a' | 'b'
export type Pose = { hip: number; knee: number; shoulder: number; elbow: number }

// keep in sync with HIKER_RIG in SkyAmbient
const THIGH = 5.5
const UPPER_ARM = 3.5

/** one walk-cycle pose for a leg/arm pair at phase φ */
export const walkPose = (phi: number): Pose => ({
  hip: -24 * Math.sin(phi),
  // the knee folds most mid-swing, as the leg comes through
  knee: 4 + 42 * Math.max(0, Math.cos(phi)),
  // arms swing opposite to the leg on the same side
  shoulder: 20 * Math.sin(phi),
  elbow: -14 - 12 * Math.max(0, -Math.sin(phi)),
})

/** standing tall, the far arm (b) punched up in the air */
export const summitPose = (id: LimbId): Pose => ({
  hip: id === 'a' ? -4 : 5,
  knee: 3,
  shoulder: id === 'b' ? -168 : 8,
  elbow: id === 'b' ? -12 : -18,
})

export type HikerRig = ReturnType<typeof bindHiker>

/** find the jointed parts of one <Hiker> inside `root` */
export function bindHiker(root: ParentNode) {
  const q = (sel: string) => root.querySelector<SVGGElement>(sel)
  const joint = (name: string, id: LimbId) => q(`[data-hiker-${name}="${id}"]`)
  return {
    hiker: q('[data-hiker]'),
    face: q('[data-hiker-face]'),
    lean: q('[data-hiker-lean]'),
    bob: q('[data-hiker-bob]'),
    limbs: (['a', 'b'] as const).map((id) => ({
      id,
      thigh: joint('thigh', id),
      shin: joint('shin', id),
      upper: joint('upper', id),
      fore: joint('fore', id),
    })),
  }
}

const rot = (el: Element | null, deg: number, before = '') =>
  el?.setAttribute('transform', `${before}rotate(${deg.toFixed(2)})`)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Pose the limbs: a walk cycle at `stride`, blended toward `still(id)` by
 * `mix` (0 = walking, 1 = fully the still pose). Also bobs the body with the
 * stride while walking.
 */
export function poseHiker(rig: HikerRig, stride: number, still: (id: LimbId) => Pose, mix: number) {
  // hips ride highest as the legs pass each other
  rig.bob?.setAttribute('transform', `translate(0 ${(-0.45 * (1 - Math.abs(Math.sin(stride))) * (1 - mix)).toFixed(2)})`)
  rig.limbs.forEach((l, i) => {
    const w = walkPose(stride + i * Math.PI)
    const s = still(l.id)
    rot(l.thigh, lerp(w.hip, s.hip, mix))
    rot(l.shin, lerp(w.knee, s.knee, mix), `translate(0 ${THIGH}) `)
    rot(l.upper, lerp(w.shoulder, s.shoulder, mix))
    rot(l.fore, lerp(w.elbow, s.elbow, mix), `translate(0 ${UPPER_ARM}) `)
  })
}
