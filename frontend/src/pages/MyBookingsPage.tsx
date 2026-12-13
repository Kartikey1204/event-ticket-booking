import { useEffect, useState } from 'react'
import { api } from '../api'
import Toast from '../components/Toast'
import { useToast } from '../useToast'
import type { Booking } from '../types'
import { formatDate, formatPrice, hasStarted } from '../utils'

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const { toast, showSuccess, showError, hideToast } = useToast()

  async function loadBookings() {
    try {
      setBookings(await api<Booking[]>('/bookings/me'))
    } catch (err) {
      showError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBookings()
  }, [])

  async function handleCancel(booking: Booking) {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event?.name}?`)) return
    try {
      await api(`/bookings/${booking._id}/cancel`, { method: 'POST' })
      showSuccess('Booking cancelled, seats have been released')
      loadBookings()
    } catch (err) {
      showError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900">My bookings</h1>

      {loading ? (
        <p className="mt-10 text-center text-slate-500">Loading...</p>
      ) : bookings.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          You haven't booked anything yet.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {bookings.map((booking) => {
            const event = booking.event
            const cancelled = booking.status === 'cancelled'
            const canCancel = !cancelled && event !== null && !hasStarted(event.date)

            return (
              <li
                key={booking._id}
                className={`flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between ${
                  cancelled ? 'opacity-60' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{event?.name ?? 'Event removed'}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                        cancelled ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  {event && (
                    <p className="mt-1 text-sm text-slate-500">
                      📍 {event.venue} · 🗓️ {formatDate(event.date)}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-slate-500">
                    {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} · {formatPrice(booking.totalPrice)} · booked{' '}
                    {formatDate(booking.bookedAt)}
                  </p>
                </div>

                {canCancel && (
                  <button onClick={() => handleCancel(booking)} className="btn-secondary text-red-600 hover:bg-red-50">
                    Cancel
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {toast && <Toast {...toast} onClose={hideToast} />}
    </main>
  )
}