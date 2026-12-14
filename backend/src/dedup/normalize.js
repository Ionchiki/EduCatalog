const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'for', 'by', 'in', 'on', 'and', 'or', 'to', 'with', 'into',
  'в', 'по', 'для', 'и', 'на', 'с', 'к', 'у', 'о', 'об', 'из', 'от', 'за', 'над',
  'под', 'без', 'при', 'через', 'после', 'до', 'не', 'как'
]);

export function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function titleTokens(titleNorm) {
  return titleNorm.split(' ').filter((w) => w && !STOP_WORDS.has(w));
}

export function parseAuthor(raw) {
  const tokens = String(raw || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я.\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const letters = tokens
    .filter((t) => t.length <= 2 && /^[a-zа-я]\.?$/.test(t))
    .map((t) => t.replace('.', ''));
  const words = tokens.filter((t) => t.length > 2);
  const surname = words[0] || '';
  const initials = letters.slice(0, 2).sort().join('');
  return { surname, key: surname ? `${surname} ${initials}`.trim() : '' };
}

export function normalizeAuthors(authorsStr) {
  return String(authorsStr || '')
    .split(/[,;]/)
    .map((s) => parseAuthor(s).key)
    .filter(Boolean)
    .sort();
}

export function normalizeTags(tags) {
  const arr = Array.isArray(tags) ? tags : String(tags || '').split(/[,;]/);
  return [...new Set(arr.map((t) => normalizeTitle(t)).filter(Boolean))].sort();
}

export function blockingKey(titleNorm, year) {
  const tokens = titleTokens(titleNorm).slice(0, 2);
  return `${tokens.join('_')}|${year ?? ''}`;
}

export function blockingKeys(titleNorm, year) {
  const tokens = titleTokens(titleNorm);
  const y = year ?? '';
  const keys = [];
  if (tokens[0]) keys.push(`${tokens[0]}|${y}`);
  if (tokens[0] && tokens[1]) keys.push(`${tokens[0]}_${tokens[1]}|${y}`);
  return keys.length ? keys : [`__none__|${y}`];
}