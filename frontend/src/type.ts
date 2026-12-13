export type Role = 'user' | 'admin'

export type User = {
  id: string
  name: string
  email: string
  role: Role
}

export type EventItem = {
  _id: string
  eventCode: string
  name: string
  venue: string
  category: 'concert' | 'conference' | 'sports' | 'theatre'
  date: string
  price: number
  seatsAvailable: number
}

export type Booking = {
  _id: string
  event: EventItem | null
  tickets: number
  totalPrice: number
  status: 'confirmed' | 'cancelled'
  bookedAt: string
}