import type { Metadata } from 'next'
import { Anton, Inter } from 'next/font/google'
import { THEME_INIT_SCRIPT } from '@/lib/theme'
import { content } from '@/lib/content'
import './globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
})

const anton = Anton({
  variable: '--font-anton',
  weight: '400',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: `${content.name} — ${content.role}`,
  description: content.bio,
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // the inline script sets data-theme before hydration, hence the warning opt-out
    <html lang="en" className={`${inter.variable} ${anton.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
