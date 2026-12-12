import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} from '../services/eventService';

const router = Router();

// every event route needs a logged-in user
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json(await getUpcomingEvents());
});

router.get('/search', async (req, res) => {
  res.json(await searchEvents(req.query as Record<string, string>));
});

router.post('/', requireAdmin, async (req, res) => {
  const event = await createEvent(req.body);
  res.status(201).json(event);
});

router.put('/:id', requireAdmin, async (req, res) => {
  res.json(await updateEvent(req.params.id as string, req.body));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await deleteEvent(req.params.id as string);
  res.status(204).send();
});

export default router;