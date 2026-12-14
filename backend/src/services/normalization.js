import { db } from '../db.js';
import {
  normalizeTitle,
  normalizeAuthors,
  normalizeTags,
  blockingKey
} from '../dedup/normalize.js';

export async function refreshNormalization(materialId, trx = db) {
  const m = await trx('materials').where({ id: materialId }).first();
  if (!m) return;
  const title_norm = normalizeTitle(m.title);
  const authors_norm = normalizeAuthors(m.authors);
  const tags_norm = normalizeTags(m.tags);
  const blocking_key = blockingKey(title_norm, m.year);
  await trx('material_normalizations')
    .insert({
      material_id: materialId,
      title_norm,
      authors_norm: JSON.stringify(authors_norm),
      tags_norm: JSON.stringify(tags_norm),
      blocking_key
    })
    .onConflict('material_id')
    .merge();
}