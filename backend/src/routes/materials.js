import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { assertCatalogOwner } from '../utils/ownership.js';
import { refreshNormalization } from '../services/normalization.js';

export const materialsRouter = Router();
materialsRouter.use(requireAuth);

const materialSchema = z.object({
  title: z.string().min(1).max(500),
  authors: z.string().max(500).nullable().optional(),
  year: z.number().int().min(1000).max(2100).nullable().optional(),
  type: z.string().max(100).nullable().optional(),
  subject: z.string().max(200).nullable().optional(),
  tags: z.array(z.string().max(100)).max(50).default([]),
  source_url: z.string().max(1000).nullable().optional(),
  description: z.string().max(5000).nullable().optional()
});

materialsRouter.get('/catalogs/:catalogId/materials', async (req, res, next) => {
  try {
    await assertCatalogOwner(req.params.catalogId, req.userId);
    const { q, type, year, tag, status = 'active', page = 1, limit = 25 } = req.query;
    const query = db('materials').where({ catalog_id: req.params.catalogId, status });
    if (q) query.where((b) => b.whereILike('title', `%${q}%`).orWhereILike('authors', `%${q}%`));
    if (type) query.where({ type });
    if (year) query.where({ year: Number(year) });
    if (tag) query.whereRaw('? = ANY(tags)', [tag]);
    const counter = await query.clone().count('* as count').first();
    const items = await query
      .orderBy('created_at', 'desc')
      .limit(Math.min(Number(limit), 100))
      .offset((Number(page) - 1) * Number(limit));
    res.json({ total: Number(counter.count), page: Number(page), items });
  } catch (e) {
    next(e);
  }
});

materialsRouter.post('/catalogs/:catalogId/materials', async (req, res, next) => {
  try {
    await assertCatalogOwner(req.params.catalogId, req.userId);
    const v = materialSchema.parse(req.body);
    const created = await db.transaction(async (trx) => {
      const [row] = await trx('materials')
        .insert({ catalog_id: req.params.catalogId, ...v })
        .returning('*');
      await refreshNormalization(row.id, trx);
      return row;
    });
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

materialsRouter.get('/materials/:id', async (req, res, next) => {
  try {
    const m = await db('materials').where({ id: req.params.id }).first();
    if (!m) return res.status(404).json({ error: 'Material not found' });
    await assertCatalogOwner(m.catalog_id, req.userId);
    res.json(m);
  } catch (e) {
    next(e);
  }
});

materialsRouter.patch('/materials/:id', async (req, res, next) => {
  try {
    const m = await db('materials').where({ id: req.params.id }).first();
    if (!m) return res.status(404).json({ error: 'Material not found' });
    await assertCatalogOwner(m.catalog_id, req.userId);
    const v = materialSchema.partial().parse(req.body);
    const updated = await db.transaction(async (trx) => {
      const [row] = await trx('materials')
        .where({ id: m.id })
        .update({ ...v, updated_at: new Date() })
        .returning('*');
      await refreshNormalization(row.id, trx);
      return row;
    });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

materialsRouter.delete('/materials/:id', async (req, res, next) => {
  try {
    const m = await db('materials').where({ id: req.params.id }).first();
    if (!m) return res.status(404).json({ error: 'Material not found' });
    await assertCatalogOwner(m.catalog_id, req.userId);
    await db('materials').where({ id: m.id }).delete();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});