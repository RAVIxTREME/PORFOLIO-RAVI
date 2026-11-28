import type { Metadata } from 'next'
import { Anton, Inter } from 'next/font/google'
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
    <html lang="en" className={`${inter.variable} ${anton.variable}`} suppressHydrationWarning>
      <head />
      <body>{children}</body>
    </html>
  )
}