// src/app/layout.tsx
import type { Metadata } from 'next'
import { Syne, Inter } from 'next/font/google'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-syne',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'CrewUp — Production Talent Platform',
  description:
    'Find and book experienced production crew across TV, film, radio, podcast, advertising and post-production.',
  openGraph: {
    title: 'CrewUp',
    description: 'Production talent, ready to roll.',
    siteName: 'CrewUp',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${inter.variable}`}>
      <body className="bg-ink text-text-base font-inter antialiased min-h-screen">
        {children}
      </body>
    </html>
  )
}
