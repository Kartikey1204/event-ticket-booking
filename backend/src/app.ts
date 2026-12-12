import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import { HttpError } from './utils/HttpError';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);

// any error thrown in a route ends up here
// (express needs all 4 params to know this is an error handler)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

export default app;