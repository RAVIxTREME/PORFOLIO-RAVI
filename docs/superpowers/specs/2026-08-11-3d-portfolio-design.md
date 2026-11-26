# 3D Portfolio Site — Design

**Date:** 2026-08-11
**Status:** Approved design, ready for implementation planning
**Reference:** https://portfolio-zxc.com/ (J. Zhixin Chen) — a real-time 3D room portfolio built on Next.js + three.js

## Goal

A personal portfolio built as a real-time 3D scene: an isometric desk/workspace the visitor can orbit, with clickable objects that open About, Projects, and Contact. Everything is reachable without the 3D layer, so the site works on any device and for any input method.

## Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Fidelity | Full 3D scene | Owner is committed to the concept, not an approximation |
| 3D assets | Free CC0 pack + HDRI | $0, consistent art direction, days rather than weeks |
| Scene | Isometric desk / workspace | Small scene: fast load, easy lighting, natural click targets |
| Mobile | Same scene, lower settings | One codebase; everyone gets the real experience |
| Framework | Next.js (App Router) | Owner already knows it; enables future MDX case studies |
| Owner skill | Comfortable with React, new to 3D | Light on React explanation, heavy on three.js concepts |

## Stack

```
Next.js 15 (App Router) · React 19 · TypeScript
@react-three/fiber · @react-three/drei · @react-three/postprocessing
zustand (state) · gsap (camera + UI motion) · tailwindcss (overlay)
gltfjsx + gltf-transform (asset pipeline)
Deploy: Vercel or Cloudflare Pages (free tier)
```

Non-negotiable regardless of framework:

- **glTF/GLB** as the only model format — the sole sane web format, native Blender export
- **Draco geometry compression + compressed textures** — 5–10× size reduction, the difference between a 2s and 20s load
- **gltfjsx** — generates a typed React component from the GLB so individual meshes are addressable, which hotspots require
- **drei** — `OrbitControls`, `Environment`, `Html`, `useGLTF`, `Preload`, `AdaptiveDpr`, `PerformanceMonitor`
- **Zustand over Context** — canvas and DOM overlay share state; Context re-renders the whole tree, which stutters inside a 60fps render loop

### Free asset sources

| Purpose | Source | License |
|---|---|---|
| Model pack | Quaternius, Kenney | CC0 |
| Individual props | Poly Pizza | CC0 / CC-BY |
| HDRI + textures | Poly Haven, ambientCG | CC0 |
| Fonts | Google Fonts, Fontshare | Open |

Prefer a **single pack** over cherry-picked models. Twenty models from twenty artists read as a junk drawer; one pack plus one good HDRI reads as deliberate. Verify license terms at download time and record them in `CREDITS.md`.

## Architecture

One `<Canvas>`, mounted once, never unmounted. Remounting re-uploads every texture and geometry to the GPU, producing a visible hitch. Navigation changes what the camera looks at, not what is mounted.

```
app/
  layout.tsx              server component — fonts, metadata
  page.tsx                server component — <Experience/> + SEO fallback markup
components/
  Experience.tsx          'use client' — dynamic(() => Scene, { ssr: false })
  scene/
    Scene.tsx             <Canvas> + <Suspense> + <Environment>
    Desk.tsx              gltfjsx output
    Hotspot.tsx           invisible click target, hover cursor, camera framing
    CameraRig.tsx         GSAP-driven camera transitions
    Effects.tsx           postprocessing, tier-gated
  ui/
    Loader.tsx            % counter, "Enter" / "Enter without music"
    Nav.tsx               About / Projects / Contact
    Panel.tsx             content panel over the canvas
    ProjectCarousel.tsx
    Fallback.tsx          HTML content layer, always server-rendered
lib/
  store.ts                zustand: { phase, activeSection, muted, tier }
  content.ts              typed content — projects, bio, links
  quality.ts              device tier detection
public/models/desk-transformed.glb
public/hdri/studio.hdr
assets/                   uncompressed source files, outside public/
```

**Next.js constraint:** `dynamic(..., { ssr: false })` is not permitted inside a Server Component in the App Router. `Experience.tsx` must itself carry `'use client'` and perform the dynamic import of `Scene`. Establishing this boundary correctly on day one keeps the framework out of the way thereafter.

**Content is a typed TS file, not a CMS.** Roughly a dozen projects changing a few times a year: `content.ts` gives type safety, no network request, no monthly cost. Future case studies upgrade naturally to MDX under `app/work/[slug]`.

## Interaction model

A four-phase state machine in Zustand drives loader, camera, and audio from a single value, preventing them from conflicting.

```
loading → gate → idle → focused
```

- **loading** — assets download. drei's `useProgress()` supplies a real 0–100% from three.js's loading manager, not a simulated timer. Canvas renders behind the loader.
- **gate** — "Enter" / "Enter without music". This exists for a technical reason: browsers block audio autoplay until a user gesture, and the gate is that gesture. It also covers `<Preload all />`, which compiles shaders before first view; without it the first camera move stutters during GPU compilation.
- **idle** — free orbit. `OrbitControls` with clamped polar angle and zoom range so the camera cannot go below the floor or fly away. Hotspots pulse to signal interactivity.
- **focused** — controls disable, GSAP flies the camera to the hotspot's stored framing, panel slides in. Escape, backdrop click, or close button returns to `idle`.

Legal transitions are exhaustive and unit-tested: `loading→gate`, `gate→idle`, `idle→focused`, `focused→idle`. Any other transition is a bug.

### Hotspots

Each interactive object carries an invisible oversized box rather than raycasting against the model's own meshes. Mesh-level raycasting is fragile — it depends on the artist's mesh naming, and small props are hard to hit.

```tsx
<Hotspot
  id="monitor"
  position={[0, 1.2, 0]}
  scale={[1.4, 1, 0.6]}
  camera={{ pos: [0, 1.4, 2.2], target: [0, 1.1, 0] }}
/>
```

Larger hit area, independent of model internals, and camera framing lives beside the target it belongs to.

**Object → section mapping:** monitor → Projects, notebook → About, phone → Contact.

Nav buttons and 3D objects dispatch the **same action**. Clicking the monitor and clicking "Projects" are one code path — this is what makes the nav feel part of the scene rather than bolted onto it, and it means keyboard users reach every target.

### Audio

A single `<audio loop>` element outside React's render tree, controlled by a `muted` flag, with a persistent corner toggle. Default is **muted unless the visitor explicitly chose music at the gate**. Unexpected autoplay is the fastest route to a closed tab.

## Asset pipeline

Run once per asset change. An unoptimized Blender export is routinely 40–80 MB; the same scene processed correctly is 2–3 MB and visually identical.

1. **Assemble in Blender.** Import the CC0 pack, delete unused objects, join props sharing a material, apply transforms, set origin at the desk's center so orbit rotates around something sensible. Export glTF 2.0 binary, "Selected Objects" only, `+Y up`.

2. **Optimize.**
   ```bash
   npx gltfjsx@latest public/models/desk.glb --types --transform
   ```
   `--transform` invokes gltf-transform: Draco geometry compression, texture resize and compression, unused-node pruning, material dedup. Emits `desk-transformed.glb` plus a typed `Desk.tsx` with every mesh addressable by name. Application code points at the transformed file; the original stays in `assets/` as source of truth.

3. **Light with an HDRI, not lights.** Download **both a 1K and a 2K** `.hdr` from Poly Haven and self-host them in `public/hdri/` as `studio-1k.hdr` and `studio-2k.hdr`; `<Environment>` selects by tier (see Performance tiers). Image-based lighting produces correct reflections on every material simultaneously, which no arrangement of point lights matches. Add exactly one directional light for shadow direction. Each additional shadow-casting light is a full extra render pass.

   Self-hosting rather than drei's CDN-backed `preset` keeps load time independent of a third party's uptime.

4. **Bake shadows and ambient occlusion into textures in Blender.** Baked lighting costs zero at runtime; real-time shadows cost every frame forever. For a static scene this is strictly better and is usually the single choice separating 60fps from 30fps on a mid-range phone.

### Budget — hard limits, not aspirations

| | Target | Ceiling |
|---|---|---|
| Total GLB | 1.5 MB | 3 MB |
| Texture resolution | 1024² | 2048² |
| HDRI | 1K | 2K |
| Draw calls | < 40 | 60 |
| Time to interactive | 2.5 s | 4 s on 4G |

When the ceiling is exceeded, the fix is almost always **fewer distinct materials**, not smaller textures.

## Performance tiers

The scene is identical on every device; only render settings vary. Tier resolves once at startup in `lib/quality.ts` from cheap signals — `navigator.hardwareConcurrency`, `matchMedia('(pointer: coarse)')`, viewport width, `devicePixelRatio`. Coarse pointer plus ≤4 cores yields `low`. `detect-gpu` is a drop-in upgrade if real devices prove misclassified; it is not added preemptively.

| | high | medium | low |
|---|---|---|---|
| DPR | up to 2 | 1.5 | 1 |
| Shadows | soft real-time | baked only | baked only |
| Post-processing | bloom + vignette | vignette | none |
| Antialiasing | MSAA | MSAA | off |
| HDRI | 2K | 1K | 1K |
| Camera | orbit + pan + zoom | orbit + zoom | orbit only, clamped |

Two runtime safety nets, because static detection is a guess and guesses are sometimes wrong:

- **`<AdaptiveDpr pixelated />`** — drops resolution while the camera moves, restores when still. Nearly invisible, and the highest-leverage single line in the application.
- **`<PerformanceMonitor>`** — measures actual framerate and demotes the tier live. Catches the cheap tablet with eight cores and a poor GPU that heuristics labeled `high`.

**Render on demand.** The desk has no self-animation, so `<Canvas frameloop="demand">` renders only on change — orbit, hover, camera transition. On a laptop this determines whether the fan spins up. Requirement: any custom animation must call `invalidate()` to request a frame.

**`prefers-reduced-motion`** is honored throughout — GSAP camera flights become instant cuts, hotspot pulses stop, the loader skips its fade. An orbiting camera causes genuine motion sickness for some visitors, and this entire site is orbiting cameras.

## Failure handling

The HTML fallback is the content layer that always exists, not a consolation prize. It is built first; 3D is layered on top.

1. **WebGL unavailable or context lost** — detect at mount and on `webglcontextlost`. Render a static poster image of the scene plus the HTML sections. A graceful degrade, not an error state.
2. **Model fails to load** — an error boundary around `<Suspense>` falls back to the same HTML view. The loader must never stall at 94% with no escape.
3. **Slow network** — past ~10s of loading, surface a "skip to text version" link rather than making the visitor wait.

## Accessibility

A canvas is opaque to screen readers, so all real content lives in DOM overlay panels: focusable, `aria-label`led, Escape-dismissible, with focus trapped while open and restored on close. Navigation is real `<button>` elements. Because nav and hotspots share one action path, the entire site is operable without touching the 3D scene. Each `<Hotspot>` has a corresponding overlay button reachable by keyboard. The canvas itself carries `aria-label="Decorative 3D workspace"`.

## SEO

Because the canvas is `ssr: false`, crawlers see only server-rendered markup. The fallback HTML — bio, project titles, descriptions, links — must therefore be present in the server-rendered output and **visually hidden behind the canvas rather than conditionally mounted**. This is where Next.js earns its inclusion over a plain Vite SPA.

## Testing

Proportionate to what can silently break.

- **Vitest** — `quality.ts` tier resolution across simulated device signals; the phase machine's legal and illegal transitions; `content.ts` schema validation. These are the failures invisible to the eye.
- **Playwright**, three smoke tests — loader reaches the gate; activating Projects opens the Projects panel; keyboard-only navigation reaches every section.

  Two constraints on these tests. First, they drive the **nav buttons and overlay hotspot buttons**, never a raycast click at canvas pixel coordinates — coordinate clicks depend on camera position and are brittle. This is sound coverage precisely because nav and hotspots share one action path, so exercising the button exercises the hotspot's logic. Second, headless Chromium needs `--use-gl=swiftshader` or WebGL is unavailable and every test lands in the fallback path instead of the scene.
- **Lighthouse CI** with the asset budget figures above as a hard gate. This is what prevents slow regression back to a 40 MB scene.
- **By eye** for visual work. No pixel-diff tests against a 3D render: they fail across GPU drivers and teach nothing.

## Out of scope

Deliberately excluded to keep this to one implementable plan:

- CMS or admin UI — `content.ts` is edited directly
- Blog or long-form case-study pages — a later MDX addition
- Contact form backend — the Contact panel links to email and LinkedIn
- Analytics, i18n, dark/light theming
- Physics simulation — nothing in the scene moves under force
- User accounts, comments, or any server-side state

## Owner-supplied inputs

These are data, not open questions. Implementation proceeds with placeholder-free structure and these values filled in by the owner as `content.ts` is populated:

- Name, role, and bio text
- Project list: title, description, tech, links, thumbnail image
- Email address and social links
- Chosen CC0 asset pack and HDRI
- Background music track, if music is enabled
