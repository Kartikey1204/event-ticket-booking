import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

function createToken(userId: string, role: string) {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET as string, { expiresIn: '1d' });
}

export async function registerUser(name: string, email: string, password: string) {
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword });

  return {
    token: createToken(user.id, user.role),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}