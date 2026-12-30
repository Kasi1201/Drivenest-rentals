export type Role = 'customer' | 'owner'
export type VehicleCategory = 'bike' | 'car' | 'tempo' | 'other'
export type VehicleStatus = 'available' | 'unavailable' | 'maintenance'

export interface Profile {
  id: string
  role: Role
  full_name: string
  phone: string | null
  upi_id: string | null
  created_at?: string
  updated_at?: string
}

export interface Vehicle {
  id: string
  owner_id: string
  category: VehicleCategory
  brand: string
  model: string
  seats: number | null
  fuel: string | null
  transmission: string | null
  registration_no: string
  location: string | null
  image_url: string | null
  price_6h: number
  price_12h: number
  price_24h: number
  delivery_available: boolean
  status: VehicleStatus
  created_at?: string
  updated_at?: string
  owner?: Profile
  description?: string
}

export interface Booking {
  id: string
  customer_id: string
  owner_id: string
  vehicle_id: string
  start_at: string
  end_at: string
  duration_hours: number
  pickup_address: string
  total_amount: number
  id_proof_type: string
  id_proof_path: string
  booking_status: 'awaiting_payment' | 'payment_pending' | 'confirmed' | 'delivered' | 'completed' | 'cancelled'
  payment_status: 'not_paid' | 'submitted' | 'confirmed' | 'rejected'
  payment_reference: string | null
  payment_proof_path: string | null
  notes: string | null
  created_at: string
  updated_at?: string
  vehicle?: Vehicle
  customer?: Profile
  owner?: Profile
}

export interface Conversation {
  id: string
  booking_id: string
  created_at: string
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  created_at: string
  sender?: Profile
}
