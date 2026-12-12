import jwt from 'jsonwebtoken';
import { User } from '../src/models/User';
import { Event } from '../src/models/Event';

let counter = 0;

// creates a user straight in the database and returns a valid token for them
export async function loginAs(role: 'user' | 'admin' = 'user') {
  counter++;
  const user = await User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@test.com`,
    password: 'not-used-in-these-tests',
    role,
  });
  const token = jwt.sign({ id: user.id, role }, process.env.JWT_SECRET as string);
  return { user, token, auth: `Bearer ${token}` };
}

export function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export function sampleEvent(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: 'CONC-001',
    name: 'Arijit Singh Live',
    venue: 'JLN Stadium, Delhi',
    category: 'concert',
    date: daysFromNow(10).toISOString(),
    price: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

// saves an event directly, skipping the API - handy for setting up tests
export function saveEvent(overrides: Record<string, unknown> = {}) {
  return Event.create(sampleEvent(overrides));
}