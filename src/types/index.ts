export type Point = { lat: number; lng: number }
export interface Parking {
  id: string
  name: string
  instructions?: string
  area: string
  location: Point
  category: 'Commercial' | 'Residential' | 'Mall' | 'Metro'
  rate: number
  hours: [number, number]
  capacity: number
  occupied: number
  vehicles: string[]
  entrance: string
  restriction: string
  drive: number
  walk: number
  x: number
  y: number
}
export interface Query {
  origin?: Point & { name: string }
  target?: Point
  vehicleId?: string
  destination: string
  arrival: string
  duration: number
  vehicle: string
  budget: number
  priority: string
  minimum: number
}
