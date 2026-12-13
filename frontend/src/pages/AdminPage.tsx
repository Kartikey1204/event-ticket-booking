import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../api'
import Toast from '../components/Toast'
import { useToast } from '../useToast'
import type { EventItem } from '../types'
import { formatDate, formatPrice } from '../utils'

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  date: '',
  price: '',
  seatsAvailable: '',
}

// the datetime-local input wants "2026-12-20T19:30" in local time
function toInputDate(iso: string) {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [seatsToAdd, setSeatsToAdd] = useState<Record<string, string>>({})
  const { toast, showSuccess, showError, hideToast } = useToast()

  async function loadEvents() {
    try {
      setEvents(await api<EventItem[]>('/events'))
    } catch (err) {
      showError((err as Error).message)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [])

  function updateField(key: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function startEditing(event: EventItem) {
    setEditingId(event._id)
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: toInputDate(event.date),
      price: String(event.price),
      seatsAvailable: String(event.seatsAvailable),
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const body = {
      ...form,
      date: new Date(form.date).toISOString(),
      price: Number(form.price),
      seatsAvailable: Number(form.seatsAvailable),
    }
    try {
      if (editingId) {
        await api(`/events/${editingId}`, { method: 'PUT', body })
        showSuccess('Event updated')
      } else {
        await api('/events', { method: 'POST', body })
        showSuccess('Event created')
      }
      resetForm()
      loadEvents()
    } catch (err) {
      showError((err as Error).message)
    }
  }

  async function handleDelete(event: EventItem) {
    if (!window.confirm(`Delete "${event.name}"? This can't be undone.`)) return
    try {
      await api(`/events/${event._id}`, { method: 'DELETE' })
      showSuccess('Event deleted')
      if (editingId === event._id) resetForm()
      loadEvents()
    } catch (err) {
      showError((err as Error).message)
    }
  }

  async function handleAddSeats(event: EventItem) {
    const seats = Number(seatsToAdd[event._id])
    try {
      await api(`/events/${event._id}/add-seats`, { method: 'POST', body: { seats } })
      showSuccess(`Added ${seats} seats to ${event.name}`)
      setSeatsToAdd((prev) => ({ ...prev, [event._id]: '' }))
      loadEvents()
    } catch (err) {
      showError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900">Admin dashboard</h1>

      <form onSubmit={handleSubmit} className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Edit event' : 'Add a new event'}</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            Event code
            <input className="input" value={form.eventCode} onChange={(e) => updateField('eventCode', e.target.value)} placeholder="CONC-001" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Name
            <input className="input" value={form.name} onChange={(e) => updateField('name', e.target.value)} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Venue
            <input className="input" value={form.venue} onChange={(e) => updateField('venue', e.target.value)} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Category
            <select className="input" value={form.category} onChange={(e) => updateField('category', e.target.value)}>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Date &amp; time
            <input className="input" type="datetime-local" value={form.date} onChange={(e) => updateField('date', e.target.value)} required />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-slate-700">
              Price (₹)
              <input className="input" type="number" min={0} value={form.price} onChange={(e) => updateField('price', e.target.value)} required />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Seats
              <input className="input" type="number" min={0} step={1} value={form.seatsAvailable} onChange={(e) => updateField('seatsAvailable', e.target.value)} required />
            </label>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button type="submit" className="btn-primary">{editingId ? 'Save changes' : 'Add event'}</button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-secondary">Cancel edit</button>
          )}
        </div>
      </form>

      <h2 className="mt-10 text-lg font-semibold text-slate-900">Upcoming events ({events.length})</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3">Add seats</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event._id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{event.name}</p>
                  <p className="font-mono text-xs text-slate-400">{event.eventCode} · {event.venue}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatDate(event.date)}</td>
                <td className="px-4 py-3 text-slate-600">{formatPrice(event.price)}</td>
                <td className="px-4 py-3 text-slate-600">{event.seatsAvailable}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={1}
                      aria-label={`Seats to add to ${event.name}`}
                      value={seatsToAdd[event._id] ?? ''}
                      onChange={(e) => setSeatsToAdd((prev) => ({ ...prev, [event._id]: e.target.value }))}
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1"
                    />
                    <button
                      onClick={() => handleAddSeats(event)}
                      disabled={!seatsToAdd[event._id]}
                      className="btn-secondary px-3 py-1"
                    >
                      Add
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => startEditing(event)} className="font-medium text-indigo-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(event)} className="ml-3 font-medium text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && <Toast {...toast} onClose={hideToast} />}
    </main>
  )
}