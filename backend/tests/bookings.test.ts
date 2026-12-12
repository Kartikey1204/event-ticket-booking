import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { Booking } from '../src/models/Booking';
import { loginAs, saveEvent, daysFromNow } from './helpers';

async function seatsLeft(eventId: string) {
  const event = await Event.findById(eventId);
  return event?.seatsAvailable;
}

function book(eventId: string, auth: string, tickets: unknown) {
  return request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send({ tickets });
}

describe('POST /api/events/:id/book', () => {
  it('books tickets and takes them off the available seats', async () => {
    const { auth, user } = await loginAs('user');
    const event = await saveEvent({ price: 1500, seatsAvailable: 100 });

    const res = await book(event.id, auth, 2);

    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(2);
    expect(res.body.totalPrice).toBe(3000);
    expect(res.body.status).toBe('confirmed');
    expect(res.body.user).toBe(user.id);
    expect(res.body.event).toBe(event.id);
    expect(res.body.bookedAt).toBeDefined();
    expect(await seatsLeft(event.id)).toBe(98);
  });

  it('can book every last seat', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 3 });

    const res = await book(event.id, auth, 3);

    expect(res.status).toBe(201);
    expect(await seatsLeft(event.id)).toBe(0);
  });

  it.each([
    ['zero', 0],
    ['a negative number', -2],
    ['a decimal', 1.5],
    ['text', 'two'],
    ['nothing', undefined],
  ])('rejects %s as the ticket count and keeps seats the same', async (_label, tickets) => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 10 });

    const res = await book(event.id, auth, tickets);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 5 });

    const res = await book(event.id, auth, 6);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/5 seats/);
    expect(await seatsLeft(event.id)).toBe(5);
  });

  it('does not allow booking an event that has already happened', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ date: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, auth, 1);

    expect(res.status).toBe(400);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { auth } = await loginAs('user');
    const res = await book('64b000000000000000000000', auth, 1);
    expect(res.status).toBe(404);
  });

  it('needs the user to be logged in', async () => {
    const event = await saveEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('never oversells when two people grab the last seat at the same time', async () => {
    const first = await loginAs('user');
    const second = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 1 });

    const results = await Promise.all([book(event.id, first.auth, 1), book(event.id, second.auth, 1)]);
    const statuses = results.map((r) => r.status).sort();

    expect(statuses).toEqual([201, 400]);
    expect(await seatsLeft(event.id)).toBe(0);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const { auth } = await loginAs('admin');
    const event = await saveEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', auth)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
  });

  it('does not let a normal user add seats', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', auth)
      .send({ seats: 50 });

    expect(res.status).toBe(403);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('rejects an invalid seat count', async () => {
    const { auth } = await loginAs('admin');
    const event = await saveEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', auth)
      .send({ seats: -5 });

    expect(res.status).toBe(400);
    expect(await seatsLeft(event.id)).toBe(10);
  });
});

describe('GET /api/bookings/me', () => {
  it('shows only my own bookings, with the event details', async () => {
    const me = await loginAs('user');
    const someoneElse = await loginAs('user');
    const event = await saveEvent();

    await book(event.id, me.auth, 2);
    await book(event.id, someoneElse.auth, 1);

    const res = await request(app).get('/api/bookings/me').set('Authorization', me.auth);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].tickets).toBe(2);
    expect(res.body[0].event.name).toBe('Arijit Singh Live');
  });

  it('keeps the price from when the booking was made', async () => {
    const me = await loginAs('user');
    const admin = await loginAs('admin');
    const event = await saveEvent({ price: 1000 });

    await book(event.id, me.auth, 2);
    await request(app).put(`/api/events/${event.id}`).set('Authorization', admin.auth).send({ price: 5000 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', me.auth);
    expect(res.body[0].totalPrice).toBe(2000);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels my booking and gives the seats back', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 10 });
    const booked = await book(event.id, auth, 4);

    const res = await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', auth);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it("does not let someone cancel another person's booking", async () => {
    const owner = await loginAs('user');
    const stranger = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 10 });
    const booked = await book(event.id, owner.auth, 4);

    const res = await request(app)
      .post(`/api/bookings/${booked.body._id}/cancel`)
      .set('Authorization', stranger.auth);

    expect(res.status).toBe(403);
    expect(await seatsLeft(event.id)).toBe(6);
  });

  it('does not allow cancelling the same booking twice', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent({ seatsAvailable: 10 });
    const booked = await book(event.id, auth, 4);

    await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', auth);
    const second = await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', auth);

    expect(second.status).toBe(400);
    // seats should only be returned once
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('does not allow cancelling once the event has started', async () => {
    const { auth, user } = await loginAs('user');
    const event = await saveEvent({ date: daysFromNow(-1), seatsAvailable: 10 });
    // made directly in the db, since the api won't book a past event
    const booking = await Booking.create({ user: user.id, event: event.id, tickets: 2, totalPrice: 3000 });

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', auth);

    expect(res.status).toBe(400);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('returns 404 for a booking that does not exist', async () => {
    const { auth } = await loginAs('user');
    const res = await request(app)
      .post('/api/bookings/64b000000000000000000000/cancel')
      .set('Authorization', auth);
    expect(res.status).toBe(404);
  });
});