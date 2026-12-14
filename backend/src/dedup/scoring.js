import { jaroWinkler, levSimilarity, jaccard, tokenSet } from './similarity.js';

export const DEFAULT_WEIGHTS = { title: 0.55, authors: 0.2, year: 0.15, tags: 0.1 };
export const DEFAULT_THRESHOLD = 0.8;

export function yearScore(y1, y2) {
  if (y1 == null && y2 == null) return 0.5;
  if (y1 == null || y2 == null) return 0.3;
  const diff = Math.abs(y1 - y2);
  if (diff === 0) return 1;
  if (diff === 1) return 0.5;
  return 0;
}

export function titleSimilarity(t1, t2) {
  const jw = jaroWinkler(t1, t2);
  const lev = levSimilarity(t1, t2);
  const tok = jaccard(tokenSet(t1), tokenSet(t2)) ?? 0;
  return 0.45 * jw + 0.35 * lev + 0.2 * tok;
}

export function authorsSimilarity(a1, a2) {
  const j = jaccard(a1, a2);
  if (j === null) return 0.5;
  const s1 = a1.map((k) => k.split(' ')[0]);
  const s2 = a2.map((k) => k.split(' ')[0]);
  const sj = jaccard(s1, s2) ?? 0;
  return 0.6 * j + 0.4 * sj;
}

export function tagsSimilarity(t1, t2) {
  const j = jaccard(t1, t2);
  return j === null ? 0.5 : j;
}

export function computePairFeatures(norm1, norm2, year1, year2) {
  const title_similarity = titleSimilarity(norm1.title_norm, norm2.title_norm);
  const authors_similarity = authorsSimilarity(norm1.authors_norm, norm2.authors_norm);
  const year_score = yearScore(year1, year2);
  const tags_similarity = tagsSimilarity(norm1.tags_norm, norm2.tags_norm);
  const w = DEFAULT_WEIGHTS;
  const score =
    w.title * title_similarity +
    w.authors * authors_similarity +
    w.year * year_score +
    w.tags * tags_similarity;
  return { title_similarity, authors_similarity, year_score, tags_similarity, score };
}