import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const catalogsRouter = Router();
catalogsRouter.use(requireAuth);

const catalogSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional()
});

catalogsRouter.get('/', async (req, res, next) => {
  try {
    const rows = await db('catalogs as c')
      .leftJoin('materials as m', (b) =>
        b.on('m.catalog_id', 'c.id').andOnVal('m.status', 'active')
      )
      .where('c.user_id', req.userId)
      .groupBy('c.id')
      .select('c.*', db.raw('count(m.id)::int as materials_count'))
      .orderBy('c.created_at', 'desc');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

catalogsRouter.post('/', async (req, res, next) => {
  try {
    const { name, description } = catalogSchema.parse(req.body);
    const [catalog] = await db('catalogs')
      .insert({ user_id: req.userId, name, description: description ?? null })
      .returning('*');
    res.status(201).json(catalog);
  } catch (e) {
    next(e);
  }
});

catalogsRouter.get('/:id', async (req, res, next) => {
  try {
    const catalog = await db('catalogs').where({ id: req.params.id }).first();
    if (!catalog || catalog.user_id !== req.userId) {
      return res.status(404).json({ error: 'Catalog not found' });
    }
    res.json(catalog);
  } catch (e) {
    next(e);
  }
});

catalogsRouter.patch('/:id', async (req, res, next) => {
  try {
    const catalog = await db('catalogs').where({ id: req.params.id }).first();
    if (!catalog || catalog.user_id !== req.userId) {
      return res.status(404).json({ error: 'Catalog not found' });
    }
    const { name, description } = catalogSchema.partial().parse(req.body);
    const [updated] = await db('catalogs')
      .where({ id: req.params.id })
      .update({ name: name ?? catalog.name, description: description ?? catalog.description })
      .returning('*');
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

catalogsRouter.delete('/:id', async (req, res, next) => {
  try {
    const catalog = await db('catalogs').where({ id: req.params.id }).first();
    if (!catalog || catalog.user_id !== req.userId) {
      return res.status(404).json({ error: 'Catalog not found' });
    }
    await db('catalogs').where({ id: req.params.id }).delete();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});