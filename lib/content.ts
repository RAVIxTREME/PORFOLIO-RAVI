import type { FactIconName, TechIconName } from '@/components/icons'

export type Role = {
  company: string
  title: string
  location: string
  period: string
  bullets: string[]
}

export type Project = {
  slug: string
  title: string
  tagline: string
  description: string
  tech: string[]
  // glow colour on the project's poster card
  color: string
  // how it works, as pipeline stages for the case-study diagram
  flow: string[]
  url?: string
}

export const content = {
  name: 'Ravi Bhosale',
  firstName: 'Ravi',
  role: 'Aspiring AI Engineer',
  tagline: 'Building Python and AI projects, one step at a time.',
  nightLine: 'Still learning after dark.',
  nightSub: 'Building AI projects, one small step at a time.',
  bio:
    'I am an engineering student in Nashik, Maharashtra, learning Python and AI by building real projects. ' +
    'My current project is a face-detection study alert that uses a webcam to spot phone use and distraction. ' +
    'My goal is to become an AI engineer.',
  location: 'Nashik, Maharashtra, India',
  hometown: 'pune, Maharashtra',
  // TODO: replace with your real email
  email: 'your-email@example.com',
  // portrait on the ID card (falls back to a placeholder if unset). Add a photo to public/ and set e.g. '/photo.jpg'
  photo: '/photo.jpg',
  // icon names map to components/icons.tsx; color tints the badge on hover
  stack: [
    { name: 'Python', icon: 'python', color: '#3776ab' },
    { name: 'Jupyter', icon: 'jupyter', color: '#f37626' },
    { name: 'Git', icon: 'git', color: '#f05032' },
    { name: 'Linux', icon: 'linux', color: '#fcc624' },
  ] satisfies { name: string; icon: TechIconName; color: string }[],
  facts: [
    { icon: 'pin', text: 'Nashik, Maharashtra' },
    { icon: 'study', text: 'Diploma in Engineering, MSBTE' },
    { icon: 'api', text: 'Learning Python & AI' },
  ] satisfies { icon: FactIconName; text: string }[],
  education: {
    degree: 'Diploma in Engineering',
    school: 'MSBTE, Maharashtra',
    period: 'First semester (current)',
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/RAVIxTREME' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ravi-bhosale-a6291a393' },
  ],
  // add internships or jobs here as they happen
  experience: [] satisfies Role[],
  projects: [
    {
      slug: 'study-alert',
      title: 'Study Alert',
      tagline: 'Face-detection focus tracker (in progress)',
      description:
        'A Python app that uses your webcam to check whether you are studying. If it detects a phone or sees you looking away for too long, ' +
        'it sends an alert so you can get back to work.',
      tech: ['Python', 'OpenCV', 'Webcam'],
      color: '#0e9f6e',
      flow: ['Webcam frame', 'Face detection', 'Phone / look-away check', 'Alert'],
    },
  ] satisfies Project[],
}
