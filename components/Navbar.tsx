'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Navbar({ role }: { role?: 'customer' | 'owner' }) {
  const router = useRouter()

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/')
    router.refresh()
  }

  return (
    <header className="nav-shell">
      <div className="nav-inner">
        <Link href="/" className="brand">
          <img src="/logo.png" alt="DriveNest" className="brand-logo-img" />
          <div className="brand-text">
            <span className="brand-title">DriveNest</span>
            <span className="brand-sub">Rent Today • Drive Tomorrow</span>
          </div>
        </Link>

        <nav className="nav-links">
          <Link href="/" className="nav-link">
            Home
          </Link>
          <Link href="/#vehicles" className="nav-link">
            Vehicles
          </Link>
          <Link href="/#how-it-works" className="nav-link">
            How It Works
          </Link>

          {role === 'customer' && (
            <Link href="/customer" className="nav-link">
              Customer Dashboard
            </Link>
          )}

          {role === 'owner' && (
            <Link href="/owner" className="nav-link">
              Owner Portal
            </Link>
          )}

          {role && (
            <Link href="/profile" className="nav-link">
              My Profile
            </Link>
          )}

          {role ? (
            <div className="user-action-group">
              <span className={`role-badge ${role}`}>{role === 'owner' ? 'Vehicle Owner' : 'Customer'}</span>
              <button className="nav-button outline" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-button-group">
              <Link className="nav-button outline" href="/login?role=customer">
                Login
              </Link>
              <Link className="nav-button primary" href="/login?role=owner">
                Get Started
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
