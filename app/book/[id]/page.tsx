'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { supabase } from '@/lib/supabase'
import { Vehicle } from '@/lib/types'
import { calculateRentalPrice } from '@/lib/pricing'

export default function BookingPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [userId, setUserId] = useState('')
  const [start, setStart] = useState('')
  const [preset, setPreset] = useState('12')
  const [custom, setCustom] = useState('30')
  const [address, setAddress] = useState('')
  const [proofType, setProofType] = useState('Driving Licence')
  const [proof, setProof] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const hours = preset === 'custom' ? Math.max(1, Number(custom) || 1) : Number(preset)
  const total = useMemo(
    () => (vehicle ? calculateRentalPrice(vehicle.price_6h, vehicle.price_12h, vehicle.price_24h, hours) : 0),
    [vehicle, hours]
  )

  useEffect(() => {
    init()
  }, [id])

  async function init() {
    if (!supabase) return setMessage('Configure Supabase first.')
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return router.push('/login?role=customer')
    const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!p || p.role !== 'customer') return router.push('/login?role=customer')
    setUserId(user.id)
    const { data, error } = await supabase.from('vehicles').select('*').eq('id', id).single()
    if (error) return setMessage(error.message)
    setVehicle(data as Vehicle)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !vehicle || !userId || !proof)
      return setMessage('Please complete all required fields and upload ID proof.')
    setSaving(true)
    setMessage('')
    try {
      const ext = proof.name.split('.').pop()
      const proofPath = `${userId}/${crypto.randomUUID()}.${ext}`
      const { error: uerr } = await supabase.storage.from('id-proofs').upload(proofPath, proof)
      if (uerr) throw uerr
      const startDate = new Date(start)
      if (Number.isNaN(startDate.getTime())) throw new Error('Choose a valid start date and time.')
      const endDate = new Date(startDate.getTime() + hours * 60 * 60 * 1000)
      const { data: b, error } = await supabase
        .from('bookings')
        .insert({
          customer_id: userId,
          owner_id: vehicle.owner_id,
          vehicle_id: vehicle.id,
          start_at: startDate.toISOString(),
          end_at: endDate.toISOString(),
          duration_hours: hours,
          pickup_address: address,
          total_amount: total,
          id_proof_type: proofType,
          id_proof_path: proofPath,
          booking_status: 'awaiting_payment',
          payment_status: 'not_paid',
          notes,
        })
        .select()
        .single()
      if (error) throw error
      await supabase.from('conversations').insert({ booking_id: b.id })
      router.push(`/payment/${b.id}`)
    } catch (err: any) {
      setMessage(err?.message || 'Booking failed')
    } finally {
      setSaving(false)
    }
  }

  if (!vehicle) {
    return (
      <main>
        <Navbar role="customer" />
        <div className="section-pad">
          <div className="empty-state">{message || 'Loading vehicle details…'}</div>
        </div>
      </main>
    )
  }

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role="customer" />

        <section className="section-pad booking-layout">
          {/* VEHICLE SUMMARY CARD */}
          <div className="card-white booking-vehicle">
            <img src={vehicle.image_url || '/demo/car-default.svg'} alt={vehicle.model} />
            <p className="eyebrow">{vehicle.category.toUpperCase()}</p>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '4px 0 10px' }}>
              {vehicle.brand} {vehicle.model}
            </h1>
            <p className="text-subtle" style={{ margin: '0 0 16px' }}>
              {vehicle.seats} seats · {vehicle.fuel} · {vehicle.transmission} · 📍 {vehicle.location}
            </p>

            <div className="price-slabs-strip">
              <div className="slab">
                <small>6 Hours</small>
                <span>₹{vehicle.price_6h}</span>
              </div>
              <div className="slab highlight">
                <small>12 Hours</small>
                <span>₹{vehicle.price_12h}</span>
              </div>
              <div className="slab">
                <small>24 Hours</small>
                <span>₹{vehicle.price_24h}</span>
              </div>
            </div>

            <div className="notice info" style={{ marginTop: '20px' }}>
              🔒 <strong>Secure Verification:</strong> Your ID proof is stored in a private bucket accessible only by you and the vehicle owner via temporary signed URLs.
            </div>
          </div>

          {/* BOOKING FORM PANEL */}
          <div className="card-white">
            <p className="eyebrow">STEP 1 OF 2 — BOOKING DETAILS</p>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '4px 0 20px' }}>Schedule & Verification</h2>

            <form className="stack-form" onSubmit={submit}>
              <label>
                Start Date & Time *
                <input required type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
              </label>

              <label>
                Rental Duration *
                <select value={preset} onChange={(e) => setPreset(e.target.value)}>
                  <option value="6">6 Hours</option>
                  <option value="12">12 Hours</option>
                  <option value="24">24 Hours (1 Day)</option>
                  <option value="48">48 Hours (2 Days)</option>
                  <option value="custom">Custom Hours</option>
                </select>
              </label>

              {preset === 'custom' && (
                <label>
                  Custom Duration (Hours) *
                  <input required type="number" min="1" value={custom} onChange={(e) => setCustom(e.target.value)} />
                </label>
              )}

              <label>
                Vehicle Delivery / Pickup Address *
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Apartment no., landmark, city address"
                />
              </label>

              <label>
                Identity Proof Type *
                <select value={proofType} onChange={(e) => setProofType(e.target.value)}>
                  <option>Driving Licence</option>
                  <option>Aadhaar</option>
                  <option>Passport</option>
                  <option>Voter ID</option>
                  <option>Other Government ID</option>
                </select>
              </label>

              <label>
                Upload ID Proof Document *
                <input required type="file" accept="image/*,.pdf" onChange={(e) => setProof(e.target.files?.[0] || null)} />
              </label>

              <label>
                Additional Notes (Optional)
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special requests or delivery timing notes"
                />
              </label>

              <div className="total-box">
                <span>Total Calculated Amount</span>
                <strong>₹{total}</strong>
                <small>Calculated from owner's rate slabs ({hours} hours duration)</small>
              </div>

              {message && <div className="notice warn">{message}</div>}

              <button className="primary-button full" disabled={saving}>
                {saving ? 'Creating Booking…' : 'Continue to UPI Payment →'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </PageTransition>
  )
}
