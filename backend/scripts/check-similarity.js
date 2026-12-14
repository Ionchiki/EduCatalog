import { normalizeTitle, normalizeAuthors, normalizeTags } from '../src/dedup/normalize.js';
import { computePairFeatures } from '../src/dedup/scoring.js';

const a = {
  title: 'Основы баз данных',
  authors: 'Иванов Иван Иванович, Петров П.',
  year: 2021,
  tags: ['базы данных', 'SQL']
};
const b = {
  title: 'Основы  БД',
  authors: 'И. Иванов, Петров Пётр',
  year: 2021,
  tags: ['sql', 'бд']
};
const c = {
  title: 'Распределённые базы данных',
  authors: 'Иванов Иван Иванович',
  year: 2022,
  tags: ['базы данных', 'распределённые системы']
};

function norm(m) {
  return {
    title_norm: normalizeTitle(m.title),
    authors_norm: normalizeAuthors(m.authors),
    tags_norm: normalizeTags(m.tags)
  };
}

console.log('A vs B (duplicate expected):', computePairFeatures(norm(a), norm(b), a.year, b.year));
console.log('A vs C (different material):', computePairFeatures(norm(a), norm(c), a.year, c.year));