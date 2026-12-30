import type { Metadata } from 'next'
import './globals.css'
import SplashGate from '@/components/SplashGate'

export const metadata: Metadata = {
  title: 'DriveNest Rentals',
  description: 'Peer-to-peer vehicle rental system for customers and vehicle owners',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><SplashGate>{children}</SplashGate></body>
    </html>
  )
}
