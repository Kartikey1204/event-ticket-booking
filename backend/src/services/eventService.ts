import { Event } from '../models/Event';
import { HttpError } from '../utils/HttpError';
import { isPositiveWholeNumber } from '../utils/validation';

type EventInput = {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  date?: string | Date;
  price?: number;
  seatsAvailable?: number;
};

type SearchFilters = {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
};

// stops characters like "." or "(" in a search from breaking the regex
function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function ensureCodeIsFree(eventCode: string, ignoreId?: string) {
  const existing = await Event.findOne({ eventCode: eventCode.trim().toUpperCase() });
  if (existing && existing.id !== ignoreId) {
    throw new HttpError(409, `Event code ${eventCode} is already in use`);
  }
}

export async function createEvent(data: EventInput) {
  if (data.eventCode) {
    await ensureCodeIsFree(data.eventCode);
  }
  return Event.create(data);
}

export async function getUpcomingEvents() {
  return Event.find({ date: { $gte: new Date() } }).sort({ date: 1 });
}

export async function searchEvents(filters: SearchFilters) {
  const query: Record<string, unknown> = {};

  if (filters.name) query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
  if (filters.venue) query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
  if (filters.category) query.category = filters.category.toLowerCase();

  // only upcoming events, optionally narrowed by a date range
  const date: Record<string, Date> = { $gte: new Date() };
  if (filters.from && new Date(filters.from) > date.$gte) date.$gte = new Date(filters.from);
  if (filters.to) date.$lte = new Date(filters.to);
  query.date = date;

  const price: Record<string, number> = {};
  if (filters.minPrice) price.$gte = Number(filters.minPrice);
  if (filters.maxPrice) price.$lte = Number(filters.maxPrice);
  if (Object.keys(price).length > 0) query.price = price;

  return Event.find(query).sort({ date: 1 });
}

export async function updateEvent(id: string, data: EventInput) {
  if (data.eventCode) {
    await ensureCodeIsFree(data.eventCode, id);
  }

  const event = await Event.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  return event;
}

export async function deleteEvent(id: string) {
  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
}

export async function addSeats(id: string, seats: unknown) {
  if (!isPositiveWholeNumber(seats)) {
    throw new HttpError(400, 'Seats must be a whole number of at least 1');
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after' }
  );
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  return event;
}