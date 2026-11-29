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
  tagline: 'Building with Python, exploring AI, and turning ideas into reality.',
  nightLine: 'Still learning after dark.',
  nightSub: 'Building AI projects, one small step at a time.',
  bio:
    "I'm Ravi Bhosale, an aspiring AI and software developer from Pune, Maharashtra, India. I love turning ideas into reality and exploring new technologies. My interests include Python, full-stack development, and AI." +
    "I'm currently developing Ravix, my own statically typed, interpreted programming language using Python, while pursuing a Diploma in AI & ML with the goal of becoming an AI Engineer.",
  location: 'Nashik, Maharashtra, India',
  hometown: 'pune, Maharashtra',
  
  email: 'ravixtreme.dev@proton.me',

  photo: '/photo.jpg',
  // icon names map to components/icons.tsx; color tints the badge on hover
  stack: [
    { name: 'Python', icon: 'python', color: '#3776ab' },
    { name: 'C++', icon: 'cpp', color: '#00599c' },
    { name: 'Javascript', icon: 'javascript', color: '#f7df1e' },
    { name: 'Jupyter', icon: 'jupyter', color: '#f37626' },
    { name: 'Git', icon: 'git', color: '#f05032' },
    { name: 'Linux', icon: 'linux', color: '#fcc624' },
  ] satisfies { name: string; icon: TechIconName; color: string }[],
  facts: [
    { icon: 'pin', text: 'Nashik, Maharashtra, India' },
    { icon: 'study', text: 'Diploma in Engineering, MSBTE' },
    { icon: 'api', text: 'Learning AI & ML' },
  ] satisfies { icon: FactIconName; text: string }[],
  education: [
    {
      degree: 'ITI – Computer Operator and Programming Assistant (COPA)',
      school: 'Govt . ITI, Aundh, Maharashtra',
      period: 'Completed',
      grade: 'A – 88.90%',
      status: 'Completed',
      logo: '/logos/iti.png',
    },
    {
      degree: 'Diploma in Artificial Intelligence & Machine Learning',
      school: 'Mahavir Polytechnic, Nashik. Maharashtra',
      period: '2026 – Present',
      status: 'Currently pursuing',
      logo: '/logos/diploma.png',

    },
  ],
  
  links: [
    { label: 'GitHub', href: 'https://github.com/RAVIxTREME' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ravi-bhosale-a6291a393' },
    { label: 'LeetCode', href: 'https://leetcode.com/u/YpcNNHCeup/' },
    
  ],
  // internships or jobs here as they happen
  experience: [] satisfies Role[],
  projects: [
    {
    slug: 'study-alert',
    title: 'Study Alert',
    tagline: 'AI-powered focus and distraction detection (in progress)',
    description:
      'A Python-based study assistant that uses a webcam to monitor focus and detect distractions. ' +
      'It aims to identify phone usage and prolonged look-away behavior, then send alerts to help users stay focused.',
    tech: ['Python', 'OpenCV', 'Computer Vision', 'Webcam'],
    color: '#0e9f6e',
    flow: [
      'Webcam captures frames',
      'Face detection',
      'Phone / distraction detection',
      'Focus monitoring',
      'Alert notification',
    ],
  },

  {
    slug: 'django-auth',
    title: 'Django Authentication System',
    tagline: 'Full-stack authentication and user management',
    description:
      'A full-stack authentication system built with Django and MySQL. ' +
      'It includes user registration, secure login, password hashing, session authentication, ' +
      'CSRF protection, user profiles, and login history tracking with IP address and timestamps.',
    tech: ['Python', 'Django', 'MySQL', 'HTML', 'CSS'],
    color: '#0c8ce9',
    flow: [
      'User registration',
      'Secure authentication',
      'Session management',
      'User profile',
      'Login history tracking',
    ],
  },

  {
    slug: 'ravix-language',
    title: 'Ravix Programming Language',
    tagline: 'Building my own programming language (in progress)',
    description:
      'An experimental programming language developed from scratch. ' +
      'The project explores language design, lexical analysis, parsing, and interpretation. ' +
      'It uses the custom .rx file extension, with plans for CLI support and a VS Code extension.',
    tech: ['Programming Languages', 'Lexer', 'Parser', 'Interpreter', 'AST'],
    color: '#8b5cf6',
    flow: [
      'Source code (.rx)',
      'Lexical analysis',
      'Parsing',
      'Abstract syntax tree',
      'Interpretation',
    ],
  },

  {
    slug: 'pixora',
    title: 'Pixora',
    tagline: 'Full-stack blogging platform',
    description:
      'A full-stack blogging platform built with React and Django REST Framework. ' +
      'The project combines a modern frontend with a Python backend and MySQL database.',
    tech: ['React', 'JavaScript', 'Python', 'Django REST Framework', 'MySQL'],
    color: '#ec4899',
    flow: [
      'React frontend',
      'REST API requests',
      'Django backend',
      'MySQL database',
      'Content delivery',
    ],
  },

  {
    slug: 'candy-reward',
    title: 'Candy Reward',
    tagline: 'My first web development project',
    description:
      'My first solo web development project, created during my ITI studies. ' +
      'It helped me build a foundation in HTML, CSS, webpage structure, and frontend design.',
    tech: ['HTML', 'CSS', 'Web Development'],
    color: '#f59e0b',
    flow: [
      'UI planning',
      'HTML structure',
      'CSS styling',
      'Website interface',
    ],
  },

  {
    slug: 'department-ai-ml',
    title: 'Department of AI/ML Website',
    tagline: 'College mini-project | Team leader',
    description:
      'A college mini-project website created for the AI/ML department. ' +
      'I contributed as the team leader and worked on building the website using HTML and CSS.',
    tech: ['HTML', 'CSS', 'Git', 'GitHub', 'Vercel'],
    color: '#06b6d4',
    flow: [
      'Project planning',
      'Team coordination',
      'HTML development',
      'CSS styling',
      'Vercel deployment',
    ],
  },
],
}
