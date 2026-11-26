import data from './resume.generated.json'

// The résumé, generated from the PDF in public/ by scripts/parse-resume.mjs
// (runs before dev/build, or `npm run resume`). Don't edit the JSON by hand —
// replace the PDF instead.

export type ResumeRow = { label: string; value: string }
export type ResumeEntry = {
  title: string
  subtitle: string
  meta: string
  bullets: string[]
  rows: ResumeRow[]
  notes: string[]
}
export type ResumeSection = {
  title: string
  entries: ResumeEntry[]
  bullets: string[]
  rows: ResumeRow[]
  notes: string[]
}
export type Resume = {
  pdf: string
  name: string
  email: string | null
  location: string | null
  links: { href: string; label: string }[]
  sections: ResumeSection[]
}

export const resume: Resume = { ...data, pdf: '/Ravi_Bhosale_Resume.pdf' }
