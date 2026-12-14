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

// Лимиты согласованы с materialSchema из routes/materials.js
const LIMITS = {
  title: 500,
  authors: 500,
  type: 100,
  subject: 200,
  tag: 100,
  tagsCount: 50,
  source_url: 1000,
  description: 5000
};

function parseRow(r) {
  const title = String(r.title || '').trim();
  if (!title) return { error: 'Empty title' };
  if (title.length > LIMITS.title) return { error: `Title too long (>${LIMITS.title})` };

  const yearRaw = String(r.year || '').trim();
  let year = null;
  if (yearRaw) {
    const n = Number(yearRaw);
    if (!Number.isInteger(n) || n < 1000 || n > 2100) return { error: `Bad year: ${yearRaw}` };
    year = n;
  }

  const authors = String(r.authors || '').trim();
  if (authors.length > LIMITS.authors) return { error: 'Authors too long' };
  const type = String(r.type || '').trim();
  if (type.length > LIMITS.type) return { error: 'Type too long' };
  const subject = String(r.subject || '').trim();
  if (subject.length > LIMITS.subject) return { error: 'Subject too long' };
  const source_url = String(r.source_url || '').trim();
  if (source_url.length > LIMITS.source_url) return { error: 'source_url too long' };
  const description = String(r.description || '').trim();
  if (description.length > LIMITS.description) return { error: 'Description too long' };

  const tags = String(r.tags || '')
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tags.length > LIMITS.tagsCount) return { error: `Too many tags (>${LIMITS.tagsCount})` };
  if (tags.some((t) => t.length > LIMITS.tag)) return { error: 'Tag too long' };

  return {
    value: {
      title,
      authors: authors || null,
      year,
      type: type || null,
      subject: subject || null,
      tags,
      source_url: source_url || null,
      description: description || null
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
    if (rows.length && !Object.prototype.hasOwnProperty.call(rows[0], 'title')) {
      throw new HttpError(400, 'CSV must contain a "title" column');
    }

    // Весь импорт атомарен: либо все валидные строки + отчёт, либо ничего.
    const job = await db.transaction(async (trx) => {
      const errors = [];
      let inserted = 0;
      for (let i = 0; i < rows.length; i++) {
        const parsed = parseRow(rows[i]);
        if (parsed.error) {
          errors.push({ row: i + 2, error: parsed.error });
          continue;
        }
        const [m] = await trx('materials')
          .insert({ catalog_id: req.params.catalogId, ...parsed.value })
          .returning('id');
        await refreshNormalization(m.id, trx);
        inserted++;
      }
      const [jobRow] = await trx('import_jobs')
        .insert({
          catalog_id: req.params.catalogId,
          status: 'finished',
          file_name: fileName ?? null,
          total_rows: rows.length,
          inserted_rows: inserted,
          error_rows: errors.length,
          errors: JSON.stringify(errors)
        })
        .returning('*');
      return jobRow;
    });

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