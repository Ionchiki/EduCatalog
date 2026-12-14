import { Router } from 'express';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { assertCatalogOwner, HttpError } from '../utils/ownership.js';
import { refreshNormalization } from '../services/normalization.js';

export const importRouter = Router();
importRouter.use(requireAuth);

const importBodySchema = z.object({
  fileName: z.string().max(300).optional(),
  csvText: z.string().min(1).max(6_000_000)
});

function parseRow(r) {
  const title = String(r.title || '').trim();
  if (!title) return { error: 'Empty title' };
  if (title.length > 500) return { error: 'Title too long' };
  const yearRaw = String(r.year || '').trim();
  let year = null;
  if (yearRaw) {
    const n = Number(yearRaw);
    if (!Number.isInteger(n) || n < 1000 || n > 2100) return { error: `Bad year: ${yearRaw}` };
    year = n;
  }
  const tags = String(r.tags || '')
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 50);
  return {
    value: {
      title,
      authors: String(r.authors || '').trim() || null,
      year,
      type: String(r.type || '').trim() || null,
      subject: String(r.subject || '').trim() || null,
      tags,
      source_url: String(r.source_url || '').trim() || null,
      description: String(r.description || '').trim() || null
    }
  };
}

importRouter.post('/catalogs/:catalogId/import', async (req, res, next) => {
  try {
    await assertCatalogOwner(req.params.catalogId, req.userId);
    const { fileName, csvText } = importBodySchema.parse(req.body);
    let rows;
    try {
      rows = parse(csvText, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    } catch (e) {
      throw new HttpError(400, `CSV parse error: ${e.message}`);
    }
    const errors = [];
    let inserted = 0;
    for (let i = 0; i < rows.length; i++) {
      const parsed = parseRow(rows[i]);
      if (parsed.error) {
        errors.push({ row: i + 2, error: parsed.error });
        continue;
      }
      const [m] = await db('materials')
        .insert({ catalog_id: req.params.catalogId, ...parsed.value })
        .returning('id');
      await refreshNormalization(m.id);
      inserted++;
    }
    const [job] = await db('import_jobs')
      .insert({
        catalog_id: req.params.catalogId,
        status: 'finished',
        file_name: fileName ?? null,
        total_rows: rows.length,
        inserted_rows: inserted,
        error_rows: errors.length,
        errors
      })
      .returning('*');
    res.status(201).json(job);
  } catch (e) {
    next(e);
  }
});

importRouter.get('/import-jobs/:id', async (req, res, next) => {
  try {
    const job = await db('import_jobs').where({ id: req.params.id }).first();
    if (!job) return res.status(404).json({ error: 'Import job not found' });
    await assertCatalogOwner(job.catalog_id, req.userId);
    res.json(job);
  } catch (e) {
    next(e);
  }
});