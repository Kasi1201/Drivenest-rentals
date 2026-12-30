'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Booking, Vehicle } from '@/lib/types'

export default function OwnerDashboard() {
  const router = useRouter()
  const [userId, setUserId] = useState('')
  const [name, setName] = useState('Owner')
  const [upiId, setUpiId] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [message, setMessage] = useState<{ text: string; type: 'info' | 'warn' | 'success' } | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  // Add vehicle form state
  const [form, setForm] = useState({
    category: 'car',
    brand: '',
    model: '',
    seats: '4',
    fuel: 'Petrol',
    transmission: 'Manual',
    registration_no: '',
    location: '',
    price_6h: '600',
    price_12h: '1000',
    price_24h: '2000',
    delivery_available: true,
  })
  const [image, setImage] = useState<File | null>(null)

  useEffect(() => {
    initOwnerDashboard()
  }, [])

  async function initOwnerDashboard() {
    if (!supabase || !isSupabaseConfigured) {
      setMessage({
        text: 'Supabase is not configured yet. Add your .env.local credentials to connect to the backend.',
        type: 'warn',
      })
      setLoading(false)
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login?role=owner')
        return
      }

      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!profile || profile.role !== 'owner') {
        router.push('/login?role=owner')
        return
      }

      setUserId(user.id)
      setName(profile.full_name || 'Owner')
      setUpiId(profile.upi_id || '')
      await loadFleetAndBookings(user.id)
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to initialize owner dashboard', type: 'warn' })
    } finally {
      setLoading(false)
    }
  }

  async function loadFleetAndBookings(uid = userId) {
    if (!supabase || !uid) return
    const [{ data: vData }, { data: bData }] = await Promise.all([
      supabase.from('vehicles').select('*').eq('owner_id', uid).order('created_at', { ascending: false }),
      supabase.from('bookings').select('*, vehicle:vehicles(*), customer:profiles!bookings_customer_id_fkey(*)').eq('owner_id', uid).order('created_at', { ascending: false }),
    ])
    setVehicles((vData || []) as Vehicle[])
    setBookings((bData || []) as Booking[])
  }

  function patchForm(key: string, value: any) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function applyDefaultPrices(category: string, seats: number) {
    if (category === 'bike') {
      setForm((f) => ({ ...f, category: 'bike', seats: '2', price_6h: '500', price_12h: '850', price_24h: '1250' }))
    } else if (category === 'tempo') {
      setForm((f) => ({ ...f, category: 'tempo', seats: String(seats || 12), price_6h: '2500', price_12h: '4000', price_24h: '8000' }))
    } else if (seats >= 7) {
      setForm((f) => ({ ...f, seats: String(seats), price_6h: '1500', price_12h: '2500', price_24h: '5000' }))
    } else {
      setForm((f) => ({ ...f, seats: String(seats), price_6h: '600', price_12h: '1000', price_24h: '2000' }))
    }
  }

  async function handleAddVehicle(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !userId) return
    setSaving(true)
    setMessage(null)

    try {
      let image_url: string | null = null

      if (image) {
        const ext = image.name.split('.').pop()
        const path = `${userId}/${crypto.randomUUID()}.${ext}`
        const { error: uploadError } = await supabase.storage.from('vehicle-images').upload(path, image, { upsert: false })
        if (uploadError) throw uploadError

        image_url = supabase.storage.from('vehicle-images').getPublicUrl(path).data.publicUrl
      }

      const { error: insertError } = await supabase.from('vehicles').insert({
        owner_id: userId,
        category: form.category,
        brand: form.brand.trim(),
        model: form.model.trim(),
        seats: Number(form.seats) || null,
        fuel: form.fuel,
        transmission: form.transmission,
        registration_no: form.registration_no.trim().toUpperCase(),
        location: form.location.trim(),
        price_6h: Number(form.price_6h),
        price_12h: Number(form.price_12h),
        price_24h: Number(form.price_24h),
        delivery_available: form.delivery_available,
        image_url,
        status: 'available',
      })

      if (insertError) throw insertError

      setMessage({ text: '✅ Vehicle listed successfully! It is now visible in the marketplace.', type: 'success' })
      setForm((f) => ({ ...f, brand: '', model: '', registration_no: '', location: '' }))
      setImage(null)
      await loadFleetAndBookings(userId)
    } catch (err: any) {
      setMessage({ text: err?.message || 'Could not add vehicle listing', type: 'warn' })
    } finally {
      setSaving(false)
    }
  }

  async function toggleVehicleStatus(vehicleId: string, currentStatus: string) {
    if (!supabase) return
    const newStatus = currentStatus === 'available' ? 'unavailable' : 'available'
    const { error } = await supabase.from('vehicles').update({ status: newStatus }).eq('id', vehicleId)
    if (error) alert(error.message)
    else await loadFleetAndBookings(userId)
  }

  async function deleteVehicle(vehicleId: string) {
    if (!supabase) return
    if (!confirm('Are you sure you want to delete this vehicle listing?')) return
    const { error } = await supabase.from('vehicles').delete().eq('id', vehicleId)
    if (error) alert(error.message)
    else await loadFleetAndBookings(userId)
  }

  async function handleOwnerAction(id: string, action: 'confirm_payment' | 'mark_delivered' | 'complete') {
    if (!supabase) return
    const { error } = await supabase.rpc('owner_booking_action', { p_booking_id: id, p_action: action })
    if (error) alert(error.message)
    else await loadFleetAndBookings(userId)
  }

  async function openPrivateDocument(bucket: string, path: string | null) {
    if (!supabase || !path) return alert('No file attached for this record.')
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 120)
    if (error) return alert(`Access error: ${error.message}`)
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role="owner" />

        {/* DASHBOARD HEADER */}
        <section className="dashboard-head section-pad">
          <div>
            <p className="eyebrow">OWNER PORTAL</p>
            <h1>Welcome back, {name}</h1>
            <p className="text-subtle">
              List your vehicles, configure rental pricing, review customer ID proofs, verify direct UPI payments, coordinate delivery and manage complete rental lifecycles.
            </p>
            {!upiId && (
              <div className="notice warn" style={{ marginTop: '14px' }}>
                💡 <strong>UPI ID Missing:</strong> Add your UPI ID in your Profile so customers can pay you directly for bookings.
              </div>
            )}
          </div>
          <Link className="secondary-button" href="/profile">
            ⚙️ Manage Profile & UPI
          </Link>
        </section>

        {/* OWNER METRICS BAR */}
        <section className="section-pad" style={{ paddingTop: 0, paddingBottom: '32px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
            <div className="card-white" style={{ padding: '24px', textAlign: 'center' }}>
              <p className="eyebrow">TOTAL FLEET</p>
              <h2 style={{ fontSize: '2.5rem', margin: '6px 0 0', color: 'var(--brand-primary)', fontWeight: 800 }}>{vehicles.length}</h2>
              <small className="muted">Listed Vehicles</small>
            </div>
            <div className="card-white" style={{ padding: '24px', textAlign: 'center' }}>
              <p className="eyebrow">ACTIVE FLEET</p>
              <h2 style={{ fontSize: '2.5rem', margin: '6px 0 0', color: 'var(--brand-secondary)', fontWeight: 800 }}>
                {vehicles.filter((v) => v.status === 'available').length}
              </h2>
              <small className="muted">Available for Rent</small>
            </div>
            <div className="card-white" style={{ padding: '24px', textAlign: 'center' }}>
              <p className="eyebrow">PENDING PAYMENTS</p>
              <h2 style={{ fontSize: '2.5rem', margin: '6px 0 0', color: 'var(--accent-gold)', fontWeight: 800 }}>
                {bookings.filter((b) => b.payment_status === 'submitted').length}
              </h2>
              <small className="muted">Awaiting Verification</small>
            </div>
            <div className="card-white" style={{ padding: '24px', textAlign: 'center' }}>
              <p className="eyebrow">TOTAL BOOKINGS</p>
              <h2 style={{ fontSize: '2.5rem', margin: '6px 0 0', color: 'var(--text-primary)', fontWeight: 800 }}>{bookings.length}</h2>
              <small className="muted">All-Time Rentals</small>
            </div>
          </div>
        </section>

        {/* LIST VEHICLE & MY FLEET GRID */}
        <section className="section-pad owner-grid">
          {/* LIST VEHICLE FORM */}
          <div className="card-white">
            <div className="panel-title">
              <div>
                <p className="eyebrow">ADD VEHICLE</p>
                <h2>List a Vehicle for Rent</h2>
              </div>
            </div>

            <form className="form-grid" onSubmit={handleAddVehicle}>
              <label>
                Vehicle Category *
                <select
                  value={form.category}
                  onChange={(e) => {
                    patchForm('category', e.target.value)
                    applyDefaultPrices(e.target.value, Number(form.seats))
                  }}
                >
                  <option value="car">Car / MPV / SUV</option>
                  <option value="bike">Bike / Motorcycle</option>
                  <option value="tempo">Tempo / Traveller</option>
                  <option value="other">Other Vehicle</option>
                </select>
              </label>

              <label>
                Vehicle Brand *
                <input
                  required
                  value={form.brand}
                  onChange={(e) => patchForm('brand', e.target.value)}
                  placeholder="e.g. Maruti Suzuki / Toyota / Royal Enfield"
                />
              </label>

              <label>
                Vehicle Model *
                <input
                  required
                  value={form.model}
                  onChange={(e) => patchForm('model', e.target.value)}
                  placeholder="e.g. Swift / Innova Crysta / Himalayan"
                />
              </label>

              <label>
                Seating Capacity *
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={form.seats}
                  onChange={(e) => {
                    patchForm('seats', e.target.value)
                    applyDefaultPrices(form.category, Number(e.target.value))
                  }}
                />
              </label>

              <label>
                Registration Number *
                <input
                  required
                  value={form.registration_no}
                  onChange={(e) => patchForm('registration_no', e.target.value)}
                  placeholder="e.g. KA01AB1234"
                />
              </label>

              <label>
                Vehicle Location *
                <input
                  required
                  value={form.location}
                  onChange={(e) => patchForm('location', e.target.value)}
                  placeholder="Area / Landmark / City"
                />
              </label>

              <label>
                Fuel Type
                <select value={form.fuel} onChange={(e) => patchForm('fuel', e.target.value)}>
                  <option>Petrol</option>
                  <option>Diesel</option>
                  <option>CNG</option>
                  <option>Electric</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Transmission
                <select value={form.transmission} onChange={(e) => patchForm('transmission', e.target.value)}>
                  <option>Manual</option>
                  <option>Automatic</option>
                  <option>NA</option>
                </select>
              </label>

              <label>
                6-Hour Price (₹) *
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price_6h}
                  onChange={(e) => patchForm('price_6h', e.target.value)}
                />
              </label>

              <label>
                12-Hour Price (₹) *
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price_12h}
                  onChange={(e) => patchForm('price_12h', e.target.value)}
                />
              </label>

              <label>
                24-Hour Price (₹) *
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price_24h}
                  onChange={(e) => patchForm('price_24h', e.target.value)}
                />
              </label>

              <label>
                Vehicle Photo
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} />
              </label>

              <label className="check-row" style={{ gridColumn: 'span 2' }}>
                <input
                  type="checkbox"
                  checked={form.delivery_available}
                  onChange={(e) => patchForm('delivery_available', e.target.checked)}
                />
                Doorstep vehicle delivery available
              </label>

              <button className="primary-button" style={{ gridColumn: 'span 2' }} disabled={saving}>
                {saving ? 'Listing Vehicle…' : 'List Vehicle for Rent'}
              </button>
            </form>

            {message && <div className={`notice ${message.type}`}>{message.text}</div>}
          </div>

          {/* MY FLEET PANEL */}
          <div className="card-white">
            <div className="panel-title">
              <div>
                <p className="eyebrow">MY FLEET</p>
                <h2>{vehicles.length} Listed Vehicle(s)</h2>
              </div>
            </div>

            {vehicles.length === 0 ? (
              <div className="empty-state">
                <h3>No Vehicles Listed Yet</h3>
                <p>Fill out the form on the left to add your first vehicle to DriveNest.</p>
              </div>
            ) : (
              <div className="mini-fleet">
                {vehicles.map((v) => (
                  <div key={v.id} className="fleet-card">
                    <img src={v.image_url || '/demo/car-default.svg'} alt={v.model} />
                    <div>
                      <h3>
                        {v.brand} {v.model}
                      </h3>
                      <p>
                        {v.registration_no} · {v.seats || '-'} Seats · {v.category}
                      </p>
                      <strong>
                        ₹{v.price_12h} / 12h | ₹{v.price_24h} / 24h
                      </strong>
                    </div>

                    <div className="fleet-actions">
                      <button
                        className={`small-button ${v.status === 'available' ? 'good' : ''}`}
                        onClick={() => toggleVehicleStatus(v.id, v.status)}
                      >
                        {v.status === 'available' ? 'Active' : 'Hidden'}
                      </button>
                      <button className="small-button danger" onClick={() => deleteVehicle(v.id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RENTAL REQUESTS & PAYMENT VERIFICATION */}
        <section className="soft-section">
          <div>
            <div className="section-heading">
              <div>
                <p className="eyebrow">RENTAL REQUESTS</p>
                <h2 className="heading-sub">Incoming Customer Bookings & Verification</h2>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="empty-state">
                <h3>No Customer Bookings Yet</h3>
                <p>When a customer books one of your listed vehicles, their booking and payment proof will appear here.</p>
              </div>
            ) : (
              <div className="owner-bookings">
                {bookings.map((b) => (
                  <article className="owner-booking" key={b.id}>
                    <div>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <span className="role-badge customer">
                          Status: {b.booking_status.replace('_', ' ')}
                        </span>
                        <span className="role-badge owner">
                          Payment: {b.payment_status}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 4px' }}>
                        {b.vehicle?.brand} {b.vehicle?.model} ({b.duration_hours} hrs)
                      </h3>
                      <p className="text-subtle" style={{ fontSize: '0.9rem', margin: '0 0 2px' }}>
                        <strong>Customer:</strong> {b.customer?.full_name || 'Renter'} ({b.customer?.phone || 'No phone'})
                      </p>
                      <p className="text-subtle" style={{ fontSize: '0.9rem', margin: '0 0 2px' }}>
                        <strong>Rental Schedule:</strong> {new Date(b.start_at).toLocaleString()} → {new Date(b.end_at).toLocaleString()}
                      </p>
                      <p className="text-subtle" style={{ fontSize: '0.9rem', margin: '0 0 2px' }}>
                        <strong>Delivery Location:</strong> {b.pickup_address}
                      </p>
                      <p className="text-subtle" style={{ fontSize: '0.9rem', margin: 0 }}>
                        <strong>Total Amount:</strong> ₹{b.total_amount}
                        {b.payment_reference ? ` | UTR Ref: ${b.payment_reference}` : ''}
                      </p>
                    </div>

                    <div className="row-actions wrap">
                      <button className="small-button" onClick={() => openPrivateDocument('id-proofs', b.id_proof_path)}>
                        📄 View ID Proof
                      </button>

                      {b.payment_proof_path && (
                        <button
                          className="small-button"
                          onClick={() => openPrivateDocument('payment-proofs', b.payment_proof_path)}
                        >
                          💳 View Payment Screenshot
                        </button>
                      )}

                      <Link className="small-button" href={`/chat/${b.id}`}>
                        💬 Chat Customer
                      </Link>

                      {b.payment_status === 'submitted' && (
                        <button className="small-button good" onClick={() => handleOwnerAction(b.id, 'confirm_payment')}>
                          ✅ Confirm Payment
                        </button>
                      )}

                      {b.booking_status === 'confirmed' && (
                        <button className="small-button" onClick={() => handleOwnerAction(b.id, 'mark_delivered')}>
                          🚚 Mark Delivered
                        </button>
                      )}

                      {b.booking_status === 'delivered' && (
                        <button className="small-button good" onClick={() => handleOwnerAction(b.id, 'complete')}>
                          🎉 Complete Rental
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </PageTransition>
  )
}
