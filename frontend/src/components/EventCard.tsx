import { useState } from 'react'
import type { EventItem } from '../types'
import { CATEGORY_STYLES, formatDate, formatPrice, hasStarted } from '../utils'

type Props = {
  event: EventItem
  onBook: (event: EventItem, tickets: number) => Promise<void>
}

export default function EventCard({ event, onBook }: Props) {
  const [tickets, setTickets] = useState(1)
  const [booking, setBooking] = useState(false)

  const soldOut = event.seatsAvailable === 0
  const started = hasStarted(event.date)
  const canBook = !soldOut && !started

  async function handleBook() {
    setBooking(true)
    try {
      await onBook(event, tickets)
      setTickets(1)
    } finally {
      setBooking(false)
    }
  }

  let buttonLabel = `Book ${tickets} · ${formatPrice(event.price * tickets)}`
  if (soldOut) buttonLabel = 'Sold out'
  if (started) buttonLabel = 'Already started'
  if (booking) buttonLabel = 'Booking...'

  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${CATEGORY_STYLES[event.category]}`}>
          {event.category}
        </span>
        <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
      </div>

      <h3 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">📍 {event.venue}</p>
      <p className="text-sm text-slate-500">🗓️ {formatDate(event.date)}</p>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-xl font-bold text-slate-900">
          {formatPrice(event.price)}
          <span className="text-sm font-normal text-slate-400"> / ticket</span>
        </p>
        <p className={`text-sm font-medium ${event.seatsAvailable < 10 ? 'text-red-600' : 'text-slate-500'}`}>
          {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
        </p>
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="number"
          aria-label="Number of tickets"
          min={1}
          max={Math.max(event.seatsAvailable, 1)}
          value={tickets}
          disabled={!canBook}
          onChange={(e) => setTickets(Math.max(1, Math.min(Number(e.target.value) || 1, event.seatsAvailable)))}
          className="w-20 rounded-lg border border-slate-300 px-2 py-2 text-center text-sm disabled:bg-slate-100"
        />
        <button onClick={handleBook} disabled={!canBook || booking} className="btn-primary flex-1">
          {buttonLabel}
        </button>
      </div>
    </article>
  )
}