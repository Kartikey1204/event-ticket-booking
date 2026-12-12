import { Router } from 'express';
import { registerUser, loginUser } from '../services/authService';

const router = Router();

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  const result = await registerUser(name, email, password);
  res.status(201).json(result);
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const result = await loginUser(email, password);
  res.json(result);
});

export default router;