import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

const kartikey = { name: 'Kartikey', email: 'kartikey@test.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('creates a user and sends back a token', async () => {
    const res = await request(app).post('/api/auth/register').send(kartikey);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('kartikey@test.com');
    // the password should never be sent back
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects a request with missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@test.com' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });

  it('rejects a password shorter than 6 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...kartikey, password: '123' });

    expect(res.status).toBe(400);
  });

  it('does not allow the same email twice', async () => {
    await request(app).post('/api/auth/register').send(kartikey);
    const res = await request(app).post('/api/auth/register').send(kartikey);

    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right email and password', async () => {
    await request(app).post('/api/auth/register').send(kartikey);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: kartikey.email, password: kartikey.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password', async () => {
    await request(app).post('/api/auth/register').send(kartikey);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: kartikey.email, password: 'wrongpass' });

    expect(res.status).toBe(401);
  });

  it('rejects an email that was never registered', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'secret123' });

    expect(res.status).toBe(401);
  });
});