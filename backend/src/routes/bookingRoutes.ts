import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getMyBookings, cancelBooking } from '../services/bookingService';

const router = Router();

router.use(requireAuth);

router.get('/me', async (req, res) => {
  res.json(await getMyBookings(req.user!.id));
});

router.post('/:id/cancel', async (req, res) => {
  res.json(await cancelBooking(req.user!.id, req.params.id as string));
});

export default router;