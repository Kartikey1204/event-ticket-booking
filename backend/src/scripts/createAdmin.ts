// usage: npm run create-admin -- "Your Name" you@example.com yourpassword
// creates an admin user, or promotes an existing user to admin
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';

async function main() {
  const [name, email, password] = process.argv.slice(2);
  if (!name || !email || !password) {
    console.log('Usage: npm run create-admin -- "Your Name" you@example.com yourpassword');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI as string);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    existing.role = 'admin';
    await existing.save();
    console.log(`${email} is now an admin`);
  } else {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role: 'admin' });
    console.log(`Admin ${email} created`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});