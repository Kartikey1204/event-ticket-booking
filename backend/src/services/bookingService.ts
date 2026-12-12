import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { HttpError } from '../utils/HttpError';
import { isPositiveWholeNumber } from '../utils/validation';

export async function bookTickets(userId: string, eventId: string, tickets: unknown) {
  if (!isPositiveWholeNumber(tickets)) {
    throw new HttpError(400, 'Tickets must be a whole number of at least 1');
  }

  // check and reduce seats in one atomic step, so two people booking the
  // last seats at the same moment can't both succeed
  const event = await Event.findOneAndUpdate(
    { _id: eventId, date: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' }
  );

  if (!event) {
    // the update didn't happen - work out why so we can give a clear error
    const existing = await Event.findById(eventId);
    if (!existing) throw new HttpError(404, 'Event not found');
    if (existing.date <= new Date()) throw new HttpError(400, 'This event has already started');
    throw new HttpError(400, `Only ${existing.seatsAvailable} seats are left`);
  }

  try {
    return await Booking.create({
      user: userId,
      event: event.id,
      tickets,
      totalPrice: event.price * tickets,
    });
  } catch (err) {
    // saving the booking failed, so give the seats back
    await Event.updateOne({ _id: event.id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
}

export async function getMyBookings(userId: string) {
  return Booking.find({ user: userId }).populate('event').sort({ bookedAt: -1 });
}

export async function cancelBooking(userId: string, bookingId: string) {
  const booking = await Booking.findById(bookingId).populate<{ event: { date: Date } | null }>('event');
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.user.toString() !== userId) {
    throw new HttpError(403, 'You can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') throw new HttpError(400, 'This booking is already cancelled');
  if (!booking.event || booking.event.date <= new Date()) {
    throw new HttpError(400, 'This event has already started, so it cannot be cancelled');
  }

  // only flip it if it's still confirmed - guards against a double cancel at the same time
  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!cancelled) throw new HttpError(400, 'This booking is already cancelled');

  await Event.updateOne({ _id: cancelled.event }, { $inc: { seatsAvailable: cancelled.tickets } });
  return cancelled;
}