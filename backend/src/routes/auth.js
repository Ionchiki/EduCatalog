import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken, requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password } = credentialsSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();
    const exists = await db('users').where({ email: normalizedEmail }).first();
    if (exists) return res.status(409).json({ error: 'Email already registered' });
    const [user] = await db('users')
      .insert({ email: normalizedEmail, password_hash: await hashPassword(password) })
      .returning(['id', 'email']);
    res.status(201).json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
  } catch (e) {
    next(e);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = credentialsSchema.parse(req.body);
    const user = await db('users').where({ email: email.toLowerCase() }).first();
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({ token: signToken(user.id), user: { id: user.id, email: user.email } });
  } catch (e) {
    next(e);
  }
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await db('users').where({ id: req.userId }).first();
  res.json({ id: user.id, email: user.email });
});