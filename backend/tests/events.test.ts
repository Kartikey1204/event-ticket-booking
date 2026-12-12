import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { loginAs, sampleEvent, saveEvent, daysFromNow } from './helpers';

describe('protecting event routes', () => {
  it('blocks requests without a token', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('blocks requests with a fake token', async () => {
    const res = await request(app).get('/api/events').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  it('does not let a normal user create an event', async () => {
    const { auth } = await loginAs('user');
    const res = await request(app).post('/api/events').set('Authorization', auth).send(sampleEvent());
    expect(res.status).toBe(403);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { auth } = await loginAs('admin');
    const res = await request(app).post('/api/events').set('Authorization', auth).send(sampleEvent());

    expect(res.status).toBe(201);
    expect(res.body._id).toBeDefined();
    expect(res.body.eventCode).toBe('CONC-001');
    expect(res.body.seatsAvailable).toBe(100);
  });

  it('rejects a duplicate event code', async () => {
    const { auth } = await loginAs('admin');
    await saveEvent({ eventCode: 'CONC-001' });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', auth)
      .send(sampleEvent({ eventCode: 'CONC-001', name: 'Another show' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already in use/);
  });

  it('rejects an event with missing fields', async () => {
    const { auth } = await loginAs('admin');
    const res = await request(app).post('/api/events').set('Authorization', auth).send({ name: 'No details' });
    expect(res.status).toBe(400);
  });

  it('rejects an unknown category', async () => {
    const { auth } = await loginAs('admin');
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', auth)
      .send(sampleEvent({ category: 'party' }));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    const { auth } = await loginAs('user');
    await saveEvent({ eventCode: 'LATER', date: daysFromNow(20) });
    await saveEvent({ eventCode: 'SOON', date: daysFromNow(2) });
    await saveEvent({ eventCode: 'OVER', date: daysFromNow(-3) });

    const res = await request(app).get('/api/events').set('Authorization', auth);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SOON', 'LATER']);
  });
});

describe('GET /api/events/search', () => {
  async function setupEvents() {
    await saveEvent({ eventCode: 'E1', name: 'Arijit Singh Live', venue: 'Delhi', category: 'concert', price: 1500, date: daysFromNow(5) });
    await saveEvent({ eventCode: 'E2', name: 'React Summit', venue: 'Bangalore', category: 'conference', price: 3000, date: daysFromNow(15) });
    await saveEvent({ eventCode: 'E3', name: 'IPL Final', venue: 'Delhi', category: 'sports', price: 800, date: daysFromNow(30) });
  }

  async function search(query: string) {
    const { auth } = await loginAs('user');
    const res = await request(app).get(`/api/events/search?${query}`).set('Authorization', auth);
    return res.body.map((e: { eventCode: string }) => e.eventCode);
  }

  it('finds events by part of the name, ignoring case', async () => {
    await setupEvents();
    expect(await search('name=arijit')).toEqual(['E1']);
  });

  it('filters by venue', async () => {
    await setupEvents();
    expect(await search('venue=delhi')).toEqual(['E1', 'E3']);
  });

  it('filters by category', async () => {
    await setupEvents();
    expect(await search('category=conference')).toEqual(['E2']);
  });

  it('filters by price range', async () => {
    await setupEvents();
    expect(await search('minPrice=1000&maxPrice=2000')).toEqual(['E1']);
  });

  it('filters by date range', async () => {
    await setupEvents();
    const from = daysFromNow(10).toISOString();
    const to = daysFromNow(20).toISOString();
    expect(await search(`from=${from}&to=${to}`)).toEqual(['E2']);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update an event', async () => {
    const { auth } = await loginAs('admin');
    const event = await saveEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', auth)
      .send({ price: 2000, venue: 'Talkatora Stadium' });

    expect(res.status).toBe(200);
    expect(res.body.price).toBe(2000);
    expect(res.body.venue).toBe('Talkatora Stadium');
  });

  it('rejects changing the code to one another event already uses', async () => {
    const { auth } = await loginAs('admin');
    await saveEvent({ eventCode: 'TAKEN' });
    const event = await saveEvent({ eventCode: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', auth)
      .send({ eventCode: 'TAKEN' });

    expect(res.status).toBe(409);
  });

  it('allows saving an event with its own unchanged code', async () => {
    const { auth } = await loginAs('admin');
    const event = await saveEvent({ eventCode: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', auth)
      .send({ eventCode: 'MINE', name: 'New name' });

    expect(res.status).toBe(200);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { auth } = await loginAs('admin');
    const res = await request(app)
      .put('/api/events/64b000000000000000000000')
      .set('Authorization', auth)
      .send({ price: 10 });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const { auth } = await loginAs('admin');
    const event = await saveEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', auth);
    expect(res.status).toBe(204);

    const list = await request(app).get('/api/events').set('Authorization', auth);
    expect(list.body).toHaveLength(0);
  });

  it('does not let a normal user delete an event', async () => {
    const { auth } = await loginAs('user');
    const event = await saveEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', auth);
    expect(res.status).toBe(403);
  });
});