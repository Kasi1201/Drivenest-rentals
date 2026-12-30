import Link from 'next/link'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { demoVehicles } from '@/lib/demoVehicles'

export default function Home() {
  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar />

        {/* HERO SECTION */}
        <section className="hero section-pad">
          <div className="hero-copy">
            <p className="eyebrow">PREMIUM AUTOMOBILE RENTAL SYSTEM</p>
            <h1>
              Your Journey.<br />
              <span>Your Vehicle. Your Choice.</span>
            </h1>
            <p>
              Discover cars, bikes and premium vehicles from trusted local owners. Enjoy flexible 6h, 12h, and 24h rates, doorstep delivery, instant verification, and direct owner communication.
            </p>
            <div className="hero-actions">
              <Link className="primary-button" href="/#vehicles">
                Explore Vehicles →
              </Link>
              <Link className="secondary-button" href="/login?role=owner">
                List Your Vehicle
              </Link>
            </div>
            <div className="trust-row">
              <span>Verified Owners</span>
              <span>Direct UPI Payments</span>
              <span>Instant Realtime Chat</span>
              <span>Zero Middleman Fees</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-shape-bg" />
            <div className="hero-image-card">
              <img
                src="/demo/innova.png"
                alt="Toyota Innova Crysta Luxury Rental"
              />
              <div className="hero-badge-float">
                <div>
                  <strong>Toyota Innova Crysta 2.4 VX</strong>
                  <small>₹2,500 / 12 Hours · Doorstep Delivery</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ELEVATED VEHICLE SEARCH BAR */}
        <div className="section-pad" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <div className="search-panel">
            <div className="search-grid">
              <div className="search-field">
                <label>Location</label>
                <input type="text" placeholder="City or area (e.g. Airport, Highway Plaza)" defaultValue="Airport Corridor" />
              </div>
              <div className="search-field">
                <label>Vehicle Type</label>
                <select defaultValue="all">
                  <option value="all">All Vehicles (Cars, Bikes, SUVs)</option>
                  <option value="bike">Bikes & Motorcycles</option>
                  <option value="car">4-Seater Hatchbacks & Sedans</option>
                  <option value="7-seater">7-Seater MPVs</option>
                  <option value="suv">SUVs & 4x4</option>
                  <option value="tempo">Tempo / Traveller</option>
                </select>
              </div>
              <div className="search-field">
                <label>Start Date</label>
                <input type="date" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="search-field">
                <label>Duration</label>
                <select defaultValue="12">
                  <option value="6">6 Hours</option>
                  <option value="12">12 Hours</option>
                  <option value="24">24 Hours (1 Day)</option>
                  <option value="48">48 Hours (2 Days)</option>
                </select>
              </div>
              <button className="primary-button" style={{ height: '50px', padding: '0 32px' }}>
                Search
              </button>
            </div>
          </div>
        </div>

        {/* VEHICLE CATEGORY CARDS */}
        <section className="section-pad">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EXPLORE FLEET</p>
              <h2 className="heading-sub">Browse by Category</h2>
            </div>
            <p className="text-subtle">Select a vehicle class to explore rates and availability.</p>
          </div>

          <div className="category-grid">
            {[
              { icon: '🏍️', name: 'Bikes', desc: 'Cruisers & Sports' },
              { icon: '🚗', name: 'Cars', desc: 'Hatchback & Sedan' },
              { icon: '🚙', name: 'SUVs', desc: 'Luxury 4x4' },
              { icon: '🚐', name: '7 Seaters', desc: 'Ertiga & Innova' },
              { icon: '🚚', name: 'Tempo', desc: 'Traveller & Cargo' },
              { icon: '✨', name: 'Others', desc: 'Specialty Transport' },
            ].map((cat) => (
              <div className="category-card" key={cat.name}>
                <div className="category-icon-box">{cat.icon}</div>
                <h3>{cat.name}</h3>
                <p>{cat.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURED FLEET */}
        <section className="soft-section" id="vehicles">
          <div>
            <div className="section-heading">
              <div>
                <p className="eyebrow">POPULAR FLEET</p>
                <h2 className="heading-sub">Featured Rental Vehicles</h2>
              </div>
              <Link className="secondary-button" href="/login?role=customer">
                View All Vehicles →
              </Link>
            </div>

            <div className="vehicle-grid">
              {demoVehicles.map((v) => (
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
                      <span className="spec-item">⚙️ {v.transmission}</span>
                      <span className="spec-item">📍 {v.location}</span>
                    </div>
                    <div className="price-slabs-strip">
                      <div className="slab">
                        <small>6 Hours</small>
                        <span>₹{v.price6}</span>
                      </div>
                      <div className="slab highlight">
                        <small>12 Hours</small>
                        <span>₹{v.price12}</span>
                      </div>
                      <div className="slab">
                        <small>24 Hours</small>
                        <span>₹{v.price24}</span>
                      </div>
                    </div>
                    <Link className="primary-button full" href="/login?role=customer">
                      Rent This Vehicle
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="section-pad" id="how-it-works">
          <div className="section-heading" style={{ textAlign: 'center', display: 'block', marginBottom: '48px' }}>
            <p className="eyebrow">SIMPLE 4-STEP RENTAL</p>
            <h2 className="heading-sub">How DriveNest Works</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
            {[
              { step: '01', title: 'Choose Vehicle', desc: 'Browse bikes, cars, 7-seaters and SUVs with transparent slab pricing.' },
              { step: '02', title: 'Upload ID Proof', desc: 'Securely attach your driving licence or identity document for owner verification.' },
              { step: '03', title: 'Direct UPI Pay', desc: 'Pay the vehicle owner directly using your favorite UPI app with instant UTR confirmation.' },
              { step: '04', title: 'Drive & Enjoy', desc: 'Meet the owner or receive doorstep delivery to start your journey.' },
            ].map((s) => (
              <div key={s.step} className="card-white" style={{ position: 'relative' }}>
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--brand-primary)', opacity: 0.25, display: 'block', marginBottom: '8px' }}>
                  {s.step}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 8px' }}>{s.title}</h3>
                <p className="text-subtle" style={{ fontSize: '0.9rem', margin: 0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer>
          <div className="brand">
            <img src="/logo.png" alt="DriveNest" className="brand-logo-img" />
            <div className="brand-text">
              <span className="brand-title">DriveNest</span>
              <span className="brand-sub">Rent Today • Drive Tomorrow</span>
            </div>
          </div>
          <p>© 2026 DriveNest Rentals. Rent Today • Drive Tomorrow. All rights reserved.</p>
        </footer>
      </main>
    </PageTransition>
  )
}
