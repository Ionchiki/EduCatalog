import { db } from '../db.js';
import { computePairFeatures, DEFAULT_THRESHOLD } from './scoring.js';
import { blockingKeys } from './normalize.js';

export async function executeRun(runId) {
  const run = await db('duplicate_runs').where({ id: runId }).first();
  if (!run) return;
  await db('duplicate_runs')
    .where({ id: runId })
    .update({ status: 'running', started_at: new Date() });
  try {
    const threshold = run.params?.threshold ?? DEFAULT_THRESHOLD;
    const rows = await db('materials as m')
      .join('material_normalizations as n', 'n.material_id', 'm.id')
      .where({ 'm.catalog_id': run.catalog_id, 'm.status': 'active' })
      .select('m.id', 'm.year', 'n.title_norm', 'n.authors_norm', 'n.tags_norm');

    const items = rows.map((r) => ({
      id: r.id,
      year: r.year,
      norm: { title_norm: r.title_norm, authors_norm: r.authors_norm, tags_norm: r.tags_norm }
    }));

    const blocks = new Map();
    for (const it of items) {
      for (const key of blockingKeys(it.norm.title_norm, it.year)) {
        if (!blocks.has(key)) blocks.set(key, []);
        blocks.get(key).push(it);
      }
    }

    const seen = new Set();
    const pairs = [];
    for (const list of blocks.values()) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const [a, b] = list[i].id < list[j].id ? [list[i], list[j]] : [list[j], list[i]];
          const pk = `${a.id}~${b.id}`;
          if (seen.has(pk)) continue;
          seen.add(pk);
          const f = computePairFeatures(a.norm, b.norm, a.year, b.year);
          if (f.score >= threshold) pairs.push({ a: a.id, b: b.id, ...f });
        }
      }
    }

    pairs.sort((x, y) => y.score - x.score);
    const top = pairs.slice(0, 1000);
    if (top.length) {
      await db('duplicate_pairs').insert(
        top.map((p) => ({
          run_id: runId,
          material_id_1: p.a,
          material_id_2: p.b,
          score: p.score,
          title_similarity: p.title_similarity,
          authors_similarity: p.authors_similarity,
          year_score: p.year_score,
          tags_similarity: p.tags_similarity
        }))
      );
    }

    await db('duplicate_runs').where({ id: runId }).update({
      status: 'finished',
      finished_at: new Date(),
      total_materials: items.length,
      candidate_pairs: seen.size,
      found_pairs: top.length
    });
  } catch (err) {
    await db('duplicate_runs').where({ id: runId }).update({
      status: 'failed',
      error_message: String(err.message),
      finished_at: new Date()
    });
  }
}