'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import VehicleCard from '@/components/VehicleCard'
import PageTransition from '@/components/PageTransition'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Booking, Vehicle } from '@/lib/types'
import { demoVehicles } from '@/lib/demoVehicles'

export default function CustomerDashboard() {
  const router = useRouter()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [userName, setUserName] = useState('Customer')
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    initCustomerDashboard()
  }, [])

  async function initCustomerDashboard() {
    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add your .env.local credentials to connect to the backend.')
      setLoading(false)
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login?role=customer')
        return
      }

      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!profile || profile.role !== 'customer') {
        router.push('/login?role=customer')
        return
      }

      setUserName(profile.full_name || 'Customer')

      const [{ data: vData }, { data: bData }] = await Promise.all([
        supabase.from('vehicles').select('*').eq('status', 'available').order('created_at', { ascending: false }),
        supabase.from('bookings').select('*, vehicle:vehicles(*)').eq('customer_id', user.id).order('created_at', { ascending: false }),
      ])

      setVehicles((vData || []) as Vehicle[])
      setBookings((bData || []) as Booking[])
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      let matchesCategory = true
      if (activeCategoryFilter === 'bike') matchesCategory = v.category === 'bike'
      else if (activeCategoryFilter === 'car') matchesCategory = v.category === 'car' && (!v.seats || v.seats < 7)
      else if (activeCategoryFilter === '7-seater') matchesCategory = v.category === 'car' && (v.seats ? v.seats >= 7 : false)
      else if (activeCategoryFilter === 'suv') matchesCategory = (v.category === 'car' || v.category === 'other') && (v.model.toLowerCase().includes('fortuner') || v.model.toLowerCase().includes('suv') || (v.seats ? v.seats >= 7 : false))
      else if (activeCategoryFilter === 'tempo') matchesCategory = v.category === 'tempo'
      else if (activeCategoryFilter === 'other') matchesCategory = v.category === 'other'

      let matchesSearch = true
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        matchesSearch =
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          (v.location ? v.location.toLowerCase().includes(q) : false)
      }

      return matchesCategory && matchesSearch
    })
  }, [vehicles, activeCategoryFilter, searchQuery])

  const filteredDemoVehicles = useMemo(() => {
    return demoVehicles.filter((v) => {
      let matchesCategory = true
      if (activeCategoryFilter === 'bike') matchesCategory = v.uiCategoryTag === 'bike'
      else if (activeCategoryFilter === 'car') matchesCategory = v.uiCategoryTag === 'car'
      else if (activeCategoryFilter === '7-seater') matchesCategory = v.uiCategoryTag === '7-seater'
      else if (activeCategoryFilter === 'suv') matchesCategory = v.uiCategoryTag === 'suv'
      else if (activeCategoryFilter === 'tempo') matchesCategory = v.uiCategoryTag === 'tempo'
      else if (activeCategoryFilter === 'other') matchesCategory = v.uiCategoryTag === 'other'

      let matchesSearch = true
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        matchesSearch =
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          v.location.toLowerCase().includes(q)
      }

      return matchesCategory && matchesSearch
    })
  }, [activeCategoryFilter, searchQuery])

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role="customer" />

        {/* DASHBOARD HEADER */}
        <section className="dashboard-head section-pad">
          <div>
            <p className="eyebrow">CUSTOMER DASHBOARD</p>
            <h1>Welcome back, {userName}</h1>
            <p className="text-subtle">
              Browse available vehicles, select rental duration (6h, 12h, 24h), upload ID proof and make direct UPI payments to vehicle owners.
            </p>
          </div>
          <Link className="secondary-button" href="/profile">
            Edit Profile
          </Link>
        </section>

        {/* AVAILABLE VEHICLES SECTION */}
        <section className="section-pad">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LIVE MARKETPLACE</p>
              <h2 className="heading-sub">Available Vehicles for Rent</h2>
            </div>
            <div className="filter-tabs">
              {[
                { id: 'all', label: 'All Vehicles' },
                { id: 'bike', label: '🏍️ Bikes' },
                { id: 'car', label: '🚗 Cars' },
                { id: '7-seater', label: '🚐 7-Seaters' },
                { id: 'suv', label: '🚙 SUVs' },
                { id: 'tempo', label: '🚚 Tempo' },
                { id: 'other', label: 'Other' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={activeCategoryFilter === tab.id ? 'active' : ''}
                  onClick={() => setActiveCategoryFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH FILTER BAR */}
          <div style={{ marginBottom: '32px' }}>
            <input
              type="text"
              placeholder="🔍 Search by brand, model (e.g. Swift, Innova, Duke, Himalayan) or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '16px 20px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-warm)',
                background: 'var(--surface-white)',
                color: 'var(--text-primary)',
                fontSize: '0.98rem',
                boxShadow: 'var(--shadow-sm)',
              }}
            />
          </div>

          {error && <div className="notice warn">{error}</div>}

          {loading ? (
            <div className="empty-state">
              <h3>Loading available fleet…</h3>
              <p>Fetching vehicles from Supabase database.</p>
            </div>
          ) : filteredVehicles.length > 0 ? (
            <div className="vehicle-grid">
              {filteredVehicles.map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          ) : (
            <div>
              <div className="empty-state">
                <h3>No Live Owner Vehicles Matching Filter</h3>
                <p>
                  {vehicles.length === 0
                    ? 'No owner vehicles have been added to the database yet. Log in as a Vehicle Owner to list a vehicle! In the meantime, browse our demo vehicle catalog below.'
                    : 'Try changing your search filter or category selection.'}
                </p>
              </div>

              <div style={{ marginTop: '40px' }}>
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">DEMO CATALOGUE</p>
                    <h3 className="heading-sub" style={{ fontSize: '1.6rem' }}>Standard Demo Vehicles</h3>
                  </div>
                </div>
                <div className="vehicle-grid">
                  {filteredDemoVehicles.map((v) => (
                    <article className="vehicle-card" key={v.id}>
                      <div className="vehicle-image-wrap">
                        <img src={v.image} alt={v.model} />
                        <div className="card-top-badges">
                          <span className="category-pill">{v.uiCategoryTag.toUpperCase()}</span>
                          <span className="delivery-pill">Doorstep Delivery</span>
                        </div>
                      </div>
                      <div className="vehicle-card-body">
                        <div className="vehicle-title-row">
                          <div>
                            <p className="vehicle-brand">{v.brand}</p>
                            <h3 className="vehicle-model">{v.model}</h3>
                          </div>
                          <div className="primary-price-box">
                            <span className="price-num">₹{v.price12}</span>
                            <span className="price-period">/ 12 hrs</span>
                          </div>
                        </div>
                        <div className="specs-row">
                          <span className="spec-item">👥 {v.seats} Seats</span>
                          <span className="spec-item">⛽ {v.fuel}</span>
                          <span className="spec-item">📍 {v.location}</span>
                        </div>
                        <div className="price-slabs-strip">
                          <div className="slab"><small>6h</small><span>₹{v.price6}</span></div>
                          <div className="slab highlight"><small>12h</small><span>₹{v.price12}</span></div>
                          <div className="slab"><small>24h</small><span>₹{v.price24}</span></div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* MY BOOKINGS SECTION */}
        <section className="soft-section">
          <div>
            <div className="section-heading">
              <div>
                <p className="eyebrow">MY BOOKINGS</p>
                <h2 className="heading-sub">Rental History & Status</h2>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="empty-state">
                <h3>No Bookings Yet</h3>
                <p>Select any available vehicle above to start your first rental booking.</p>
              </div>
            ) : (
              <div className="owner-bookings">
                {bookings.map((b) => (
                  <article className="owner-booking" key={b.id}>
                    <div>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <span className="role-badge customer">
                          Booking: {b.booking_status.replace('_', ' ')}
                        </span>
                        <span className="role-badge owner">
                          Payment: {b.payment_status}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '0 0 6px' }}>
                        {b.vehicle?.brand} {b.vehicle?.model}
                      </h3>
                      <p className="text-subtle" style={{ fontSize: '0.9rem', margin: '0 0 4px' }}>
                        <strong>Start:</strong> {new Date(b.start_at).toLocaleString()} | <strong>Duration:</strong> {b.duration_hours} hrs | <strong>Total:</strong> ₹{b.total_amount}
                      </p>
                      <p className="tiny muted">📍 Pickup Address: {b.pickup_address}</p>
                    </div>

                    <div className="row-actions">
                      <Link className="small-button" href={`/chat/${b.id}`}>
                        💬 Owner Chat
                      </Link>
                      {b.payment_status !== 'confirmed' && (
                        <Link className="small-button good" href={`/payment/${b.id}`}>
                          💳 Submit Payment
                        </Link>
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
