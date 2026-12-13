import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventCard from './EventCard'
import type { EventItem } from '../types'

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    _id: 'e1',
    eventCode: 'CONC-001',
    name: 'Arijit Singh Live',
    venue: 'JLN Stadium, Delhi',
    category: 'concert',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    price: 1500,
    seatsAvailable: 50,
    ...overrides,
  }
}

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />)

    expect(screen.getByText('Arijit Singh Live')).toBeInTheDocument()
    expect(screen.getByText(/JLN Stadium/)).toBeInTheDocument()
    expect(screen.getByText('50 seats left')).toBeInTheDocument()
  })

  it('books the chosen number of tickets', async () => {
    const onBook = vi.fn().mockResolvedValue(undefined)
    const event = makeEvent()
    render(<EventCard event={event} onBook={onBook} />)

    fireEvent.change(screen.getByLabelText('Number of tickets'), { target: { value: '3' } })
    await userEvent.click(screen.getByRole('button', { name: /book 3/i }))

    expect(onBook).toHaveBeenCalledWith(event, 3)
  })

  it('disables the button when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })

  it('disables the button when the event has already started', () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    render(<EventCard event={makeEvent({ date: yesterday })} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled()
  })
})