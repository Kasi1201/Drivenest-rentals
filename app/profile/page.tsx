'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Role } from '@/lib/types'

export default function ProfilePage() {
  const router = useRouter()

  const [role, setRole] = useState<Role>('customer')
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [upiId, setUpiId] = useState('')
  const [message, setMessage] = useState<{ text: string; type: 'info' | 'warn' | 'success' } | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initProfilePage()
  }, [])

  async function initProfilePage() {
    if (!supabase || !isSupabaseConfigured) {
      setMessage({ text: 'Supabase credentials missing in .env.local', type: 'warn' })
      setLoading(false)
      return
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      setId(user.id)

      const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (error) throw error

      if (data) {
        setRole(data.role)
        setName(data.full_name || '')
        setPhone(data.phone || '')
        setUpiId(data.upi_id || '')
      }
    } catch (err: any) {
      setMessage({ text: err?.message || 'Could not load profile data', type: 'warn' })
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !id) return

    setSaving(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: name.trim(),
          phone: phone.trim(),
          upi_id: role === 'owner' ? upiId.trim() || null : null,
        })
        .eq('id', id)

      if (error) throw error

      setMessage({ text: '✅ Profile updated successfully!', type: 'success' })
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to update profile', type: 'warn' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role={role} />

        <section className="section-pad" style={{ maxWidth: '720px' }}>
          <div className="card-white">
            <p className="eyebrow">USER PROFILE</p>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '4px 0 8px' }}>
              {role === 'owner' ? 'Vehicle Owner Profile' : 'Customer Profile'}
            </h1>
            <p className="text-subtle" style={{ marginBottom: '28px' }}>
              Keep your contact details up-to-date. Vehicle owners must set a valid UPI ID to receive direct payments from customers.
            </p>

            {loading ? (
              <div className="empty-state">Loading profile…</div>
            ) : (
              <form className="stack-form" onSubmit={handleSaveProfile}>
                <label>
                  Account Role
                  <input
                    value={role === 'owner' ? 'Vehicle Owner' : 'Customer'}
                    disabled
                    style={{ opacity: 0.6, cursor: 'not-allowed', background: 'var(--bg-main)' }}
                  />
                  <small>Account role is fixed upon registration.</small>
                </label>

                <label>
                  Full Name *
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </label>

                <label>
                  Phone Number *
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </label>

                {role === 'owner' && (
                  <label>
                    UPI ID (For Receiving Customer Payments) *
                    <input
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. name@upi or mobile@paytm"
                    />
                    <small>Customers will see this UPI ID when completing direct payments for your vehicles.</small>
                  </label>
                )}

                {message && <div className={`notice ${message.type}`}>{message.text}</div>}

                <button className="primary-button" disabled={saving}>
                  {saving ? 'Saving Profile…' : 'Save Profile Changes'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </PageTransition>
  )
}
