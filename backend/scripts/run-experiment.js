import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeTitle, normalizeAuthors, normalizeTags, blockingKeys
} from '../src/dedup/normalize.js';
import { computePairFeatures, titleSimilarity } from '../src/dedup/scoring.js';

const data = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'data', 'labeled.json'), 'utf-8')
);

const items = data.records.map((r) => ({
  id: r.id,
  year: r.year,
  norm: {
    title_norm: normalizeTitle(r.title),
    authors_norm: normalizeAuthors(r.authors),
    tags_norm: normalizeTags(r.tags)
  }
}));
const byId = new Map(items.map((i) => [i.id, i]));
const truth = new Set(data.duplicate_pairs.map(([a, b]) => (a < b ? `${a}~${b}` : `${b}~${a}`)));

function pairsFromCandidates(candidatePairs, decide) {
  const found = new Set();
  let examined = 0;
  for (const [a, b] of candidatePairs) {
    examined++;
    if (decide(a, b)) found.add(a.id < b.id ? `${a.id}~${b.id}` : `${b.id}~${a.id}`);
  }
  return { found, examined };
}

function allBlockingPairs() {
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
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const key = list[i].id < list[j].id ? `${list[i].id}~${list[j].id}` : `${list[j].id}~${list[i].id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        pairs.push([list[i], list[j]]);
      }
  }
  return pairs;
}

function metrics(found) {
  let tp = 0;
  for (const p of found) if (truth.has(p)) tp++;
  const precision = found.size ? tp / found.size : 0;
  const recall = truth.size ? tp / truth.size : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1, tp, fp: found.size - tp, fn: truth.size - tp };
}

const blockingPairs = allBlockingPairs();

const configs = [
  {
    name: 'A: exact match',
    run() {
      const groups = new Map();
      for (const it of items) {
        const key = `${it.norm.title_norm}|${it.norm.authors_norm.join(',')}|${it.year}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(it);
      }
      const found = new Set();
      let examined = 0;
      for (const list of groups.values()) {
        for (let i = 0; i < list.length; i++)
          for (let j = i + 1; j < list.length; j++) {
            examined++;
            found.add(list[i].id < list[j].id ? `${list[i].id}~${list[j].id}` : `${list[j].id}~${list[i].id}`);
          }
      }
      return { found, examined };
    }
  },
  {
    name: 'B: title-only >= 0.85',
    run: () => pairsFromCandidates(blockingPairs, (a, b) => titleSimilarity(a.norm.title_norm, b.norm.title_norm) >= 0.85)
  },
  {
    name: 'C: composite >= 0.80',
    run: () => pairsFromCandidates(blockingPairs, (a, b) => computePairFeatures(a.norm, b.norm, a.year, b.year).score >= 0.8)
  },
  {
    name: 'D: composite >= 0.70',
    run: () => pairsFromCandidates(blockingPairs, (a, b) => computePairFeatures(a.norm, b.norm, a.year, b.year).score >= 0.7)
  }
];

const rows = [];
for (const cfg of configs) {
  const t0 = performance.now();
  const { found, examined } = cfg.run();
  const runtime = Math.round(performance.now() - t0);
  const m = metrics(found);
  rows.push({ config: cfg.name, ...m, examined, runtime_ms: runtime });
}

console.table(rows.map((r) => ({
  config: r.config,
  precision: r.precision.toFixed(3),
  recall: r.recall.toFixed(3),
  f1: r.f1.toFixed(3),
  examined: r.examined,
  runtime_ms: r.runtime_ms
})));

const csv = ['config,precision,recall,f1,tp,fp,fn,examined,runtime_ms']
  .concat(rows.map((r) => [r.config, r.precision.toFixed(4), r.recall.toFixed(4), r.f1.toFixed(4), r.tp, r.fp, r.fn, r.examined, r.runtime_ms].join(',')))
  .join('\n');
fs.writeFileSync(path.join(process.cwd(), 'data', 'experiment_results.csv'), csv, 'utf-8');
console.log('Results saved to data/experiment_results.csv');