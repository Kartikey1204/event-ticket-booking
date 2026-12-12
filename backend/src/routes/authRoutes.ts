import { Router } from 'express';
import { registerUser } from '../services/authService';

const router = Router();

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  const result = await registerUser(name, email, password);
  res.status(201).json(result);
});

export default router;