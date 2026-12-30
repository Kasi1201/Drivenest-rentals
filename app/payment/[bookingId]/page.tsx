'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { supabase } from '@/lib/supabase'
import { Booking, Profile } from '@/lib/types'

export default function PaymentPage() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const router = useRouter()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [owner, setOwner] = useState<Profile | null>(null)
  const [userId, setUserId] = useState('')
  const [ref, setRef] = useState('')
  const [proof, setProof] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    init()
  }, [bookingId])

  async function init() {
    if (!supabase) return
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return router.push('/login?role=customer')
    setUserId(user.id)
    const { data: b, error } = await supabase.from('bookings').select('*, vehicle:vehicles(*)').eq('id', bookingId).single()
    if (error) return setMessage(error.message)
    setBooking(b as Booking)
    const { data: o } = await supabase.from('profiles').select('id,role,full_name,phone,upi_id').eq('id', b.owner_id).single()
    setOwner(o as Profile)
  }

  const upiLink =
    booking && owner?.upi_id
      ? `upi://pay?pa=${encodeURIComponent(owner.upi_id)}&pn=${encodeURIComponent(owner.full_name || 'DriveNest Owner')}&am=${encodeURIComponent(String(booking.total_amount))}&cu=INR&tn=${encodeURIComponent(`DriveNest rental booking ${booking.id.slice(0, 8)}`)}`
      : ''

  const qrCodeUrl = upiLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiLink)}`
    : ''

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !booking || !proof || !userId) return
    setSaving(true)
    try {
      const ext = proof.name.split('.').pop()
      const path = `${userId}/${crypto.randomUUID()}.${ext}`
      const { error: uerr } = await supabase.storage.from('payment-proofs').upload(path, proof)
      if (uerr) throw uerr
      const { error } = await supabase.rpc('submit_payment_proof', {
        p_booking_id: booking.id,
        p_reference: ref,
        p_proof_path: path,
      })
      if (error) throw error
      setMessage('✅ Payment proof submitted! The owner will verify your transaction.')
      await init()
    } catch (err: any) {
      setMessage(err?.message || 'Could not submit payment proof')
    } finally {
      setSaving(false)
    }
  }

  if (!booking) {
    return (
      <main>
        <Navbar role="customer" />
        <div className="section-pad">
          <div className="empty-state">{message || 'Loading payment information…'}</div>
        </div>
      </main>
    )
  }

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role="customer" />

        <section className="section-pad payment-layout">
          {/* UPI PAYMENT & QR CODE CARD */}
          <div className="card-white payment-card">
            <p className="eyebrow">STEP 2 OF 2 — DIRECT UPI PAYMENT</p>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '4px 0 12px' }}>Pay Vehicle Owner</h1>
            <div className="pay-amount">₹{booking.total_amount}</div>

            {/* DYNAMIC UPI QR CODE DISPLAY */}
            {owner?.upi_id ? (
              <div style={{ margin: '20px 0', textAlign: 'center' }}>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '16px',
                    background: '#FFFFFF',
                    borderRadius: 'var(--radius-md)',
                    border: '2px dashed var(--brand-primary)',
                    boxShadow: 'var(--shadow-md)',
                  }}
                >
                  <img
                    src={qrCodeUrl}
                    alt="Scan UPI QR Code to Pay"
                    style={{ width: '200px', height: '200px', margin: '0 auto', display: 'block' }}
                  />
                  <p style={{ margin: '8px 0 0', fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
                    📲 Scan with GPay / PhonePe / Paytm / BHIM
                  </p>
                </div>
              </div>
            ) : (
              <div className="notice warn" style={{ marginBottom: '20px' }}>
                ⚠️ Ask the vehicle owner to open Profile and add their UPI ID to receive payments.
              </div>
            )}

            <div className="upi-card">
              <span>Vehicle Owner</span>
              <strong>{owner?.full_name || 'Vehicle Owner'}</strong>
              <span>UPI ID</span>
              <strong>{owner?.upi_id || 'Owner has not added a UPI ID yet'}</strong>
            </div>

            {owner?.upi_id && (
              <a className="primary-button full center" href={upiLink}>
                📱 Open Installed UPI App
              </a>
            )}

            <p className="tiny muted" style={{ marginTop: '20px' }}>
              Scan the QR code above or click "Open Installed UPI App". Money is transferred directly from your bank account to the owner's UPI ID.
            </p>
          </div>

          {/* PAYMENT VERIFICATION FORM */}
          <div className="card-white">
            <p className="eyebrow">TRANSACTION PROOF</p>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '4px 0 20px' }}>Submit UTR Reference</h2>

            {booking.payment_status === 'confirmed' ? (
              <div className="notice success" style={{ padding: '24px', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Payment Confirmed ✓</h3>
                <p style={{ margin: '0 0 16px' }}>The vehicle owner has verified your payment. Use realtime chat to coordinate pickup/delivery.</p>
                <Link className="primary-button" href={`/chat/${booking.id}`}>
                  Open Owner Chat →
                </Link>
              </div>
            ) : (
              <form className="stack-form" onSubmit={submit}>
                <label>
                  UPI Transaction / UTR Reference Number *
                  <input
                    required
                    value={ref}
                    onChange={(e) => setRef(e.target.value)}
                    placeholder="e.g. 428911234567"
                  />
                </label>

                <label>
                  Upload Payment Screenshot *
                  <input required type="file" accept="image/*,.pdf" onChange={(e) => setProof(e.target.files?.[0] || null)} />
                </label>

                {message && <div className="notice info">{message}</div>}

                <button className="primary-button full" disabled={saving}>
                  {saving ? 'Submitting…' : 'Submit Payment Proof'}
                </button>

                <Link className="secondary-button full center" href={`/chat/${booking.id}`}>
                  💬 Chat with Vehicle Owner
                </Link>
              </form>
            )}
          </div>
        </section>
      </main>
    </PageTransition>
  )
}
