# DriveNest – Vehicle Rental System

**DriveNest** is a full-stack peer-to-peer vehicle rental marketplace platform built using **Next.js**, **React**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL, Auth, Storage, Realtime)**.

It enables vehicle owners to list bikes, cars, 7-seaters, SUVs, and tempos with custom rate slabs (6h, 12h, 24h). Customers can search and filter vehicles, calculate rental prices, submit encrypted ID proof documents to a private storage bucket, pay directly to vehicle owners via UPI, and communicate via instant real-time chat.

---

## 🚀 Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Vanilla CSS design system with HSL dark mode & Glassmorphism.
- **Backend**: Supabase (PostgreSQL database, Row Level Security, Auth, Storage & Realtime).
- **Authentication**: Supabase Auth (Email + Password, Role Metadata).
- **Storage**: Supabase Storage (`vehicle-images` public bucket, `id-proofs` private bucket, `payment-proofs` private bucket).
- **Realtime**: Supabase Realtime WebSocket subscriptions on `messages` table.

---

## 📋 Features

### 👤 Role-Based Authentication & Profiles
- Customer and Vehicle Owner account creation.
- Profile storage in `profiles` PostgreSQL table with role immutability enforcement.
- Owner UPI ID configuration for direct payment reception.

### 🚗 Vehicle Fleet & CRUD (Owner)
- Category classification (Bikes, Cars, 7-Seaters, SUVs, Tempos, Others).
- Automated price slab presets (4-seater vs 7-seater pricing).
- Photo upload to public `vehicle-images` bucket.
- Availability status toggling and vehicle deletion.

### 🔍 Marketplace & Requirements Filter (Customer)
- Category filters & search by brand, model, and city location.
- Live owner listings with fallback visual demo fleet catalog.
- Price slab breakdown badges (6h / 12h / 24h).

### 💳 Trusted Pricing & Direct UPI Payment
- Duration options: 6 hours, 12 hours, 1 day, 2 days, or custom hours.
- Trusted database-side price recalculation trigger (`prepare_booking`).
- Direct UPI payment integration with `upi://pay` deep link generation.
- UTR reference number submission and payment proof screenshot upload to private `payment-proofs` bucket.

### 📄 ID Proof Verification
- Upload Driving Licence, Aadhaar, or Passport to private `id-proofs` bucket.
- Signed URL authorization for owner and customer viewing.

### 💬 Realtime Customer ↔ Owner Chat
- In-app chat powered by Supabase Realtime postgres_changes subscription.
- Auto-scroll, message bubbles, timestamps, and connection status indicator.

---

## 🛠️ Setup Instructions

### 1. Database Setup
1. Open your [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** -> **New Query**.
3. Copy and paste `sql/schema.sql` and click **Run**.
4. Copy and paste `sql/additional_fix.sql` and click **Run**.

### 2. Environment Variables
Create a file named `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLISHABLE_KEY
```

### 3. Run Development Server
```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.


## Product architecture

DriveNest is organized around two primary roles:

- Customers discover vehicles, create bookings, manage profiles, and communicate.
- Owners manage vehicles, review booking activity, and participate in marketplace operations.

Supabase provides the backend foundation for authentication, PostgreSQL data, storage, and realtime messaging. The SQL schema documents the domain rather than hiding it inside UI code.

## Recruiter review

This project demonstrates marketplace modeling, role-aware UX, booking state, realtime communication, deployment configuration, and the discipline of removing environment-specific credentials before public publishing.


## Interface direction

The UI direction combines responsive product design with glassmorphism surfaces, layered gradients, soft depth, and purposeful motion. 3D-inspired cards, hover elevation, clear visual hierarchy, and state-aware color help users understand the product without overwhelming the workflow. Any motion should remain responsive, keyboard-friendly, readable on small screens, and respectful of reduced-motion preferences.
