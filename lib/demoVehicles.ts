import { VehicleCategory } from './types'

export interface DemoVehicle {
  id: string
  category: VehicleCategory
  uiCategoryTag: 'bike' | 'car' | '7-seater' | 'suv' | 'tempo' | 'other'
  brand: string
  model: string
  seats: number
  fuel: string
  transmission: string
  price6: number
  price12: number
  price24: number
  image: string
  location: string
  description: string
}

export const demoVehicles: DemoVehicle[] = [
  {
    id: 'demo-splendor',
    category: 'bike',
    uiCategoryTag: 'bike',
    brand: 'Hero Honda',
    model: 'Splendor Plus',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 300,
    price12: 450,
    price24: 750,
    image: '/demo/splendor.png',
    location: 'Central City Hub',
    description: 'Fuel-efficient and easy to ride daily commuter bike.'
  },
  {
    id: 'demo-duke390',
    category: 'bike',
    uiCategoryTag: 'bike',
    brand: 'KTM',
    model: 'Duke 390',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 550,
    price12: 900,
    price24: 1350,
    image: '/demo/duke390.png',
    location: 'North Suburbs',
    description: 'High performance sports bike for thrill and speed enthusiasts.'
  },
  {
    id: 'demo-classic350',
    category: 'bike',
    uiCategoryTag: 'bike',
    brand: 'Royal Enfield',
    model: 'Classic 350',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 500,
    price12: 850,
    price24: 1250,
    image: '/demo/classic350.png',
    location: 'Metro Station Area',
    description: 'Iconic retro cruiser bike with comfortable seating.'
  },
  {
    id: 'demo-himalayan',
    category: 'bike',
    uiCategoryTag: 'bike',
    brand: 'Royal Enfield',
    model: 'Himalayan',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 600,
    price12: 1000,
    price24: 1500,
    image: '/demo/himalayan.png',
    location: 'Highway Plaza',
    description: 'Built for all terrains and long distance adventure trips.'
  },
  {
    id: 'demo-gt650',
    category: 'bike',
    uiCategoryTag: 'bike',
    brand: 'Royal Enfield',
    model: 'Continental GT 650',
    seats: 2,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 700,
    price12: 1200,
    price24: 1750,
    image: '/demo/gt650.png',
    location: 'Downtown Tech Park',
    description: 'Twin-cylinder cafe racer with impressive power and style.'
  },
  {
    id: 'demo-swift',
    category: 'car',
    uiCategoryTag: 'car',
    brand: 'Maruti Suzuki',
    model: 'Swift VXi',
    seats: 4,
    fuel: 'Petrol',
    transmission: 'Manual',
    price6: 600,
    price12: 1000,
    price24: 2000,
    image: '/demo/swift.png',
    location: 'Airport Corridor',
    description: 'Agile 4-seater hatchback ideal for city navigation and short trips.'
  },
  {
    id: 'demo-ertiga',
    category: 'car',
    uiCategoryTag: '7-seater',
    brand: 'Maruti Suzuki',
    model: 'Ertiga ZXi',
    seats: 7,
    fuel: 'CNG / Petrol',
    transmission: 'Manual',
    price6: 1500,
    price12: 2500,
    price24: 5000,
    image: '/demo/ertiga.png',
    location: 'Central Station',
    description: 'Spacious 7-seater MPV perfect for family travel and outstation tours.'
  },
  {
    id: 'demo-innova',
    category: 'car',
    uiCategoryTag: '7-seater',
    brand: 'Toyota',
    model: 'Innova 2.5 GX',
    seats: 7,
    fuel: 'Diesel',
    transmission: 'Manual',
    price6: 1500,
    price12: 2500,
    price24: 5000,
    image: '/demo/innova.png',
    location: 'Business District',
    description: 'Reliable 7-seater MPV known for ultimate ride comfort.'
  },
  {
    id: 'demo-crysta',
    category: 'car',
    uiCategoryTag: '7-seater',
    brand: 'Toyota',
    model: 'Innova Crysta 2.4 VX',
    seats: 7,
    fuel: 'Diesel',
    transmission: 'Automatic',
    price6: 1500,
    price12: 2500,
    price24: 5000,
    image: '/demo/innova.png',
    location: 'Luxury Hub',
    description: 'Premium 7-seater MPV with luxury interiors and automatic drive.'
  },
  {
    id: 'demo-fortuner',
    category: 'car',
    uiCategoryTag: 'suv',
    brand: 'Toyota',
    model: 'Fortuner 4x4',
    seats: 7,
    fuel: 'Diesel',
    transmission: 'Automatic',
    price6: 1800,
    price12: 3000,
    price24: 6000,
    image: '/demo/fortuner.png',
    location: 'Highway Plaza',
    description: 'Full-size SUV commanding presence with powerful 4x4 capability.'
  }
]
