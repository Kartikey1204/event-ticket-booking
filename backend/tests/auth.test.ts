import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('POST /api/auth/register', () => {
  it('creates a user and sends back a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Kartikey', email: 'kartikey@test.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('kartikey@test.com');
    // the password should never be sent back
    expect(res.body.user.password).toBeUndefined();
  });
});
