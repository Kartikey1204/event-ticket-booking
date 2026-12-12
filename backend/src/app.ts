import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes';
import eventRoutes from './routes/eventRoutes';
import bookingRoutes from './routes/bookingRoutes';
import { HttpError } from './utils/HttpError';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// any error thrown in a route ends up here
// (express needs all 4 params to know this is an error handler)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  // bad or missing fields caught by the mongoose schema
  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ message: err.message });
    return;
  }
  // an id that isn't a valid mongo id, e.g. /api/events/abc
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: 'Invalid id' });
    return;
  }
  // a unique field (like eventCode) clashed at the database level
  if ((err as { code?: number }).code === 11000) {
    res.status(409).json({ message: 'That value is already in use' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

export default app;