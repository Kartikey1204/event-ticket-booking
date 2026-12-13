import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../api'
import EventCard from '../components/EventCard'
import Toast from '../components/Toast'
import { useToast } from '../useToast'
import type { EventItem } from '../types'

const emptyFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' }

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [filters, setFilters] = useState(emptyFilters)
  const [loading, setLoading] = useState(true)
  const { toast, showSuccess, showError, hideToast } = useToast()

  const loadEvents = useCallback(async (activeFilters = emptyFilters) => {
    setLoading(true)
    try {
      // only send filters that were actually filled in
      const params = new URLSearchParams()
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (!value) return
        // date inputs give "2026-12-20", turn them into full start/end of day
        if (key === 'from') params.set(key, new Date(`${value}T00:00:00`).toISOString())
        else if (key === 'to') params.set(key, new Date(`${value}T23:59:59`).toISOString())
        else params.set(key, value)
      })
      const query = params.toString()
      setEvents(await api<EventItem[]>(query ? `/events/search?${query}` : '/events'))
    } catch (err) {
      showError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  function updateFilter(key: keyof typeof emptyFilters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    loadEvents(filters)
  }

  function clearFilters() {
    setFilters(emptyFilters)
    loadEvents()
  }

  async function handleBook(event: EventItem, tickets: number) {
    try {
      await api(`/events/${event._id}/book`, { method: 'POST', body: { tickets } })
      showSuccess(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name} 🎉`)
      loadEvents(filters)
    } catch (err) {
      showError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900">Upcoming events</h1>
      <p className="mt-1 text-slate-500">Concerts, conferences, sports and theatre - grab your seats before they're gone.</p>

      <form onSubmit={handleSearch} className="mt-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input mt-0" placeholder="Search by name" value={filters.name} onChange={(e) => updateFilter('name', e.target.value)} />
        <input className="input mt-0" placeholder="Venue" value={filters.venue} onChange={(e) => updateFilter('venue', e.target.value)} />
        <select className="input mt-0" value={filters.category} onChange={(e) => updateFilter('category', e.target.value)}>
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="flex gap-2">
          <input className="input mt-0" type="number" min={0} placeholder="Min ₹" value={filters.minPrice} onChange={(e) => updateFilter('minPrice', e.target.value)} />
          <input className="input mt-0" type="number" min={0} placeholder="Max ₹" value={filters.maxPrice} onChange={(e) => updateFilter('maxPrice', e.target.value)} />
        </div>
        <label className="text-xs text-slate-500">
          From
          <input className="input" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} />
        </label>
        <label className="text-xs text-slate-500">
          To
          <input className="input" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} />
        </label>
        <div className="flex items-end gap-2 lg:col-span-2">
          <button type="submit" className="btn-primary flex-1">Search</button>
          <button type="button" onClick={clearFilters} className="btn-secondary">Clear</button>
        </div>
      </form>

      {loading ? (
        <p className="mt-10 text-center text-slate-500">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No events found. Try different filters.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event._id} event={event} onBook={handleBook} />
          ))}
        </div>
      )}

      {toast && <Toast {...toast} onClose={hideToast} />}
    </main>
  )
}