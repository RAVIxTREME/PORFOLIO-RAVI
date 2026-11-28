import {
  siDart,
  siDocker,
  siFirebase,
  siFlask,
  siFlutter,
  siGit,
  siJupyter,
  siLinux,
  siMongodb,
  siNodedotjs,
  siPostgresql,
  siPython,
  siReact,
  siRedis,
  siSupabase,
  siTypescript,
  siJavascript,
  siCplusplus,
  siHtml5,
  siCss,
  siBootstrap,
  siDjango,
  siMysql,
  siGithub,
  siC,
  siFastapi,
  siExpress,
  // siVisualstudiocode,
  siPostman,
  siNumpy,
  siPandas,
  siOpencv,
  siScikitlearn,
  
} from 'simple-icons'

// line icons for the about-section facts (24px grid, drawn with currentColor)
const FACT_PATHS = {
  pin: (
    <>
      <path d="M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21Z" />
      <circle cx="12" cy="9.6" r="2.6" />
    </>
  ),
  home: (
    <>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9v11.5h13V9" />
      <path d="M10 20.5v-5.5h4v5.5" />
    </>
  ),
  work: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3 12.5h18" />
    </>
  ),
  study: (
    <>
      <path d="m2.5 9 9.5-4.5L21.5 9 12 13.5Z" />
      <path d="M6.5 11v4.6c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9V11" />
      <path d="M21.5 9v5.5" />
    </>
  ),
  award: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
      <path d="M8 6H5.2a3 3 0 0 0 3.1 4" />
      <path d="M16 6h2.8a3 3 0 0 1-3.1 4" />
      <path d="M12 13v3.5" />
      <path d="M8.5 20.5h7l-.9-4h-5.2Z" />
    </>
  ),
  api: (
    <>
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
      <path d="m13.5 4-3 16" />
    </>
  ),
  play: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m10 9 5 3-5 3Z" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 18a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5-1.4A4.6 4.6 0 0 1 17.5 18Z" />
      <path d="m10 13 2-2 2 2" />
      <path d="M12 11v5" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
} as const

export type FactIconName = keyof typeof FACT_PATHS

export function FactIcon({ name }: { name: FactIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {FACT_PATHS[name]}
    </svg>
  )
}

// brand marks for the stack badges, from simple-icons (CC0). Amazon doesn't
// allow its logo there, so AWS gets a plain cloud in AWS orange instead.
const BRANDS = {
  node: siNodedotjs,
  typescript: siTypescript,
  postgres: siPostgresql,
  redis: siRedis,
  docker: siDocker,
  flutter: siFlutter,
  python: siPython,
  mongodb: siMongodb,
  firebase: siFirebase,
  dart: siDart,
  supabase: siSupabase,
  react: siReact,
  git: siGit,
  linux: siLinux,
  flask: siFlask,
  jupyter: siJupyter,
  javascript: siJavascript,
  cpp: siCplusplus,
  html5: siHtml5,
  css3: siCss,
  bootstrap: siBootstrap,
  django: siDjango,
  mysql: siMysql,
  github: siGithub,
  c:siC,
  fastapi: siFastapi,
  express: siExpress,
  // vscode: siVisualstudiocode,
  postman: siPostman,
  numpy: siNumpy,
  pandas: siPandas,
  opencv: siOpencv,
  scikitlearn: siScikitlearn,
} as const

export type TechIconName = keyof typeof BRANDS | 'aws'

export function TechIcon({ name }: { name: TechIconName }) {
  if (name === 'aws') {
    return (
      <svg viewBox="0 0 24 24" fill="#ff9900" aria-hidden>
        <path d="M6.5 19a4.5 4.5 0 0 1-.6-8.96 6.5 6.5 0 0 1 12.36-1.6A5.25 5.25 0 0 1 17.75 19Z" />
      </svg>
    )
  }
  const icon = BRANDS[name]
  return (
    <svg viewBox="0 0 24 24" fill={`#${icon.hex}`} aria-hidden>
      <path d={icon.path} />
    </svg>
  )
}
