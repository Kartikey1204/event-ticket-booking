import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { HttpError } from '../utils/HttpError';

function createToken(userId: string, role: string) {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET as string, { expiresIn: '1d' });
}

// what we send back to the client - never includes the password
function toPublicUser(user: { id: string; name: string; email: string; role: string }) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function registerUser(name: string, email: string, password: string) {
  if (!name || !email || !password) {
    throw new HttpError(400, 'Name, email and password are required');
  }
  if (password.length < 6) {
    throw new HttpError(400, 'Password must be at least 6 characters');
  }

  const alreadyExists = await User.findOne({ email: email.toLowerCase() });
  if (alreadyExists) {
    throw new HttpError(409, 'This email is already registered');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword });

  return { token: createToken(user.id, user.role), user: toPublicUser(user) };
}

export async function loginUser(email: string, password: string) {
  if (!email || !password) {
    throw new HttpError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  // same message for both cases so we don't reveal which emails exist
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return { token: createToken(user.id, user.role), user: toPublicUser(user) };
}