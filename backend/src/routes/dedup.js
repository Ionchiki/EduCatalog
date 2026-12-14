import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { assertCatalogOwner } from '../utils/ownership.js';
import { executeRun } from '../dedup/runner.js';
import { DEFAULT_THRESHOLD } from '../dedup/scoring.js';

export const dedupRouter = Router();
dedupRouter.use(requireAuth);

dedupRouter.post('/catalogs/:catalogId/dedup/run', async (req, res, next) => {
  try {
    await assertCatalogOwner(req.params.catalogId, req.userId);
    const { threshold = DEFAULT_THRESHOLD } = z
      .object({ threshold: z.number().min(0).max(1).optional() })
      .parse(req.body);
    const [run] = await db('duplicate_runs')
      .insert({ catalog_id: req.params.catalogId, status: 'queued', params: { threshold } })
      .returning('*');
    setImmediate(() => executeRun(run.id));
    res.status(202).json(run);
  } catch (e) {
    next(e);
  }
});

dedupRouter.get('/dedup/runs', async (req, res, next) => {
  try {
    const { catalogId } = req.query;
    if (!catalogId) return res.status(400).json({ error: 'catalogId required' });
    await assertCatalogOwner(catalogId, req.userId);
    const rows = await db('duplicate_runs')
      .where({ catalog_id: catalogId })
      .orderBy('started_at', 'desc');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

dedupRouter.get('/dedup/runs/:id', async (req, res, next) => {
  try {
    const run = await db('duplicate_runs').where({ id: req.params.id }).first();
    if (!run) return res.status(404).json({ error: 'Run not found' });
    await assertCatalogOwner(run.catalog_id, req.userId);
    res.json(run);
  } catch (e) {
    next(e);
  }
});

dedupRouter.get('/dedup/runs/:id/pairs', async (req, res, next) => {
  try {
    const run = await db('duplicate_runs').where({ id: req.params.id }).first();
    if (!run) return res.status(404).json({ error: 'Run not found' });
    await assertCatalogOwner(run.catalog_id, req.userId);
    const { status } = req.query;
    const query = db('duplicate_pairs as p')
      .join('materials as m1', 'm1.id', 'p.material_id_1')
      .join('materials as m2', 'm2.id', 'p.material_id_2')
      .where('p.run_id', req.params.id);
    if (status) query.where('p.status', status);
    const rows = await query
      .select(
        'p.*',
        'm1.title as title_1', 'm1.authors as authors_1', 'm1.year as year_1', 'm1.tags as tags_1',
        'm2.title as title_2', 'm2.authors as authors_2', 'm2.year as year_2', 'm2.tags as tags_2'
      )
      .orderBy('p.score', 'desc');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

dedupRouter.post('/dedup/pairs/:id/merge', async (req, res, next) => {
  try {
    const { canonical = 1 } = z
      .object({ canonical: z.union([z.literal(1), z.literal(2)]) })
      .parse(req.body);
    const pair = await db('duplicate_pairs').where({ id: req.params.id }).first();
    if (!pair) return res.status(404).json({ error: 'Pair not found' });
    if (pair.status !== 'pending') return res.status(409).json({ error: 'Pair already resolved' });
    const canonicalId = canonical === 1 ? pair.material_id_1 : pair.material_id_2;
    const duplicateId = canonical === 1 ? pair.material_id_2 : pair.material_id_1;
    const material = await db('materials').where({ id: canonicalId }).first();
    await assertCatalogOwner(material.catalog_id, req.userId);
    await db.transaction(async (trx) => {
      await trx('duplicate_pairs')
        .where({ id: pair.id })
        .update({ status: 'merged', resolved_by: req.userId, resolved_at: new Date() });
      await trx('materials')
        .where({ id: duplicateId })
        .update({ status: 'duplicate', updated_at: new Date() });
      await trx('merge_events').insert({
        catalog_id: material.catalog_id,
        canonical_material_id: canonicalId,
        duplicate_material_id: duplicateId,
        user_id: req.userId
      });
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

dedupRouter.post('/dedup/pairs/:id/reject', async (req, res, next) => {
  try {
    const pair = await db('duplicate_pairs').where({ id: req.params.id }).first();
    if (!pair) return res.status(404).json({ error: 'Pair not found' });
    if (pair.status !== 'pending') return res.status(409).json({ error: 'Pair already resolved' });
    const material = await db('materials').where({ id: pair.material_id_1 }).first();
    await assertCatalogOwner(material.catalog_id, req.userId);
    await db('duplicate_pairs')
      .where({ id: pair.id })
      .update({ status: 'rejected', resolved_by: req.userId, resolved_at: new Date() });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

dedupRouter.get('/catalogs/:catalogId/merge-events', async (req, res, next) => {
  try {
    await assertCatalogOwner(req.params.catalogId, req.userId);
    const rows = await db('merge_events as e')
      .join('materials as c', 'c.id', 'e.canonical_material_id')
      .join('materials as d', 'd.id', 'e.duplicate_material_id')
      .where('e.catalog_id', req.params.catalogId)
      .select('e.*', 'c.title as canonical_title', 'd.title as duplicate_title')
      .orderBy('e.created_at', 'desc');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});