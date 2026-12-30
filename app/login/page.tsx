'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import PageTransition from '@/components/PageTransition'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Role } from '@/lib/types'

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<Role>('customer')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [upiId, setUpiId] = useState('')
  const [message, setMessage] = useState<{ text: string; type: 'info' | 'warn' | 'success' } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlRole = new URLSearchParams(window.location.search).get('role')
      if (urlRole === 'owner') setRole('owner')
      else if (urlRole === 'customer') setRole('customer')
    }
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setMessage(null)

    if (!supabase || !isSupabaseConfigured) {
      setMessage({
        text: 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local first.',
        type: 'warn',
      })
      return
    }

    setLoading(true)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role,
              full_name: name,
              phone,
              upi_id: role === 'owner' ? upiId : null,
            },
          },
        })

        if (error) throw error

        if (data.session) {
          router.push(role === 'owner' ? '/owner' : '/customer')
          router.refresh()
        } else {
          setMessage({
            text: 'Account created successfully! If email confirmation is enabled in your Supabase project, check your email inbox to verify, then sign in below.',
            type: 'success',
          })
          setMode('login')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error

        const { data: profile, error: pError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()

        if (pError) throw pError

        if (profile.role !== role) {
          await supabase.auth.signOut()
          throw new Error(`This account is registered as a ${profile.role.toUpperCase()}. Please select the ${profile.role.toUpperCase()} tab to log in.`)
        }

        router.push(role === 'owner' ? '/owner' : '/customer')
        router.refresh()
      }
    } catch (err: any) {
      setMessage({
        text: err?.message || 'Authentication failed. Please check your credentials.',
        type: 'warn',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <main className="auth-page">
        <Link className="brand auth-brand" href="/">
          <img src="/logo.png" alt="DriveNest" className="brand-logo-img" />
          <div className="brand-text">
            <span className="brand-title">DriveNest</span>
            <span className="brand-sub">Luxury Vehicle Rental</span>
          </div>
        </Link>

        <section className="auth-card">
          <div className="role-tabs">
            <button
              type="button"
              className={role === 'customer' ? 'active' : ''}
              onClick={() => {
                setRole('customer')
                setMessage(null)
              }}
            >
              👤 Rent a Vehicle
            </button>
            <button
              type="button"
              className={role === 'owner' ? 'active' : ''}
              onClick={() => {
                setRole('owner')
                setMessage(null)
              }}
            >
              🔑 List My Vehicle
            </button>
          </div>

          <p className="eyebrow">{mode === 'login' ? 'SIGN IN' : 'NEW REGISTRATION'}</p>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '4px 0 8px' }}>
            {role === 'owner' ? 'Vehicle Owner Portal' : 'Customer Portal'}
          </h1>
          <p className="muted" style={{ fontSize: '0.9rem', marginBottom: '20px' }}>
            {role === 'owner'
              ? 'List vehicles, set custom slab rates, review customer ID proof, verify UPI payments and chat in real time.'
              : 'Browse available vehicles, select rental duration, upload secure ID proof, pay via UPI and track bookings.'}
          </p>

          {!isSupabaseConfigured && (
            <div className="notice warn">
              ⚠️ <strong>Supabase Not Connected:</strong> Add your credentials to <code>.env.local</code>.
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-form">
            {mode === 'signup' && (
              <>
                <label>
                  Full Name *
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                  />
                </label>
                <label>
                  Phone Number *
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                  />
                </label>
                {role === 'owner' && (
                  <label>
                    UPI ID (For Receiving Customer Payments)
                    <input
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. name@upi or phone@paytm"
                    />
                    <small>Customers will use this UPI ID to pay you directly for rentals.</small>
                  </label>
                )}
              </>
            )}

            <label>
              Email Address *
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </label>

            <label>
              Password *
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </label>

            {message && <div className={`notice ${message.type}`}>{message.text}</div>}

            <button className="primary-button full" disabled={loading}>
              {loading
                ? 'Processing…'
                : mode === 'login'
                ? `Login as ${role === 'owner' ? 'Vehicle Owner' : 'Customer'}`
                : `Register as ${role === 'owner' ? 'Vehicle Owner' : 'Customer'}`}
            </button>
          </form>

          <button
            type="button"
            className="text-button"
            style={{ width: '100%', textAlign: 'center' }}
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setMessage(null)
            }}
          >
            {mode === 'login' ? 'New user? Create a free account' : 'Already have an account? Sign in'}
          </button>
        </section>
      </main>
    </PageTransition>
  )
}
