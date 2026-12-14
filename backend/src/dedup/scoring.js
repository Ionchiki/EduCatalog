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

function parseAuthorKey(key) {
  const [surname, ...rest] = String(key).split(' ');
  return { surname, initials: rest.join('') };
}

export function authorsSimilarity(a1, a2) {
  const empty1 = !a1 || a1.length === 0;
  const empty2 = !a2 || a2.length === 0;
  if (empty1 && empty2) return 0.5;
  if (empty1 || empty2) return 0.2;
  const m1 = new Map(a1.map((k) => { const p = parseAuthorKey(k); return [p.surname, p.initials]; }));
  const m2 = new Map(a2.map((k) => { const p = parseAuthorKey(k); return [p.surname, p.initials]; }));
  const union = new Set([...m1.keys(), ...m2.keys()]);
  let sum = 0;
  for (const surname of union) {
    const i1 = m1.get(surname);
    const i2 = m2.get(surname);
    if (i1 === undefined || i2 === undefined) continue; // автор есть только в одной записи
    if (i1 === i2) sum += 1;
    else if (i1.startsWith(i2) || i2.startsWith(i1)) sum += 0.9; // разное число инициалов
    else sum += 0.3; // одна фамилия, разные инициалы
  }
  return sum / union.size;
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