'use client'

import { Vehicle } from '@/lib/types'
import Link from 'next/link'
import { useRef } from 'react'

export default function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const cardRef = useRef<HTMLElement>(null)
  const fallbackImage = vehicle.category === 'bike' ? '/demo/classic350.svg' : '/demo/car-default.svg'

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!cardRef.current) return
    const card = cardRef.current
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = -((y - centerY) / centerY) * 3 // max ±3deg
    const rotateY = ((x - centerX) / centerX) * 4  // max ±4deg
    card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`
  }

  const handleMouseLeave = () => {
    if (!cardRef.current) return
    cardRef.current.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)`
  }

  return (
    <article
      ref={cardRef}
      className="vehicle-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="vehicle-image-wrap">
        <img
          src={vehicle.image_url || fallbackImage}
          alt={`${vehicle.brand} ${vehicle.model}`}
          onError={(e) => {
            ;(e.target as HTMLImageElement).src = fallbackImage
          }}
        />
        <div className="card-top-badges">
          <span className="category-pill">{vehicle.category.toUpperCase()}</span>
          {vehicle.delivery_available && <span className="delivery-pill"> Doorstep Delivery</span>}
        </div>
      </div>

      <div className="vehicle-card-body">
        <div className="vehicle-title-row">
          <div>
            <p className="vehicle-brand">{vehicle.brand}</p>
            <h3 className="vehicle-model">{vehicle.model}</h3>
          </div>
          <div className="primary-price-box">
            <span className="price-num">₹{vehicle.price_12h}</span>
            <span className="price-period">/ 12 hrs</span>
          </div>
        </div>

        <div className="specs-row">
          {vehicle.seats && <span className="spec-item">👥 {vehicle.seats} Seats</span>}
          {vehicle.fuel && <span className="spec-item">⛽ {vehicle.fuel}</span>}
          {vehicle.transmission && <span className="spec-item">⚙️ {vehicle.transmission}</span>}
          {vehicle.location && <span className="spec-item">📍 {vehicle.location}</span>}
        </div>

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

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '10px' }}>
          <Link className="primary-button full" href={`/book/${vehicle.id}`}>
            Book Now
          </Link>
          <Link className="secondary-button full center" href={`/book/${vehicle.id}`}>
            Details
          </Link>
        </div>
      </div>
    </article>
  )
}
