const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'for', 'by', 'in', 'on', 'and', 'or', 'to', 'with', 'into',
  'в', 'по', 'для', 'и', 'на', 'с', 'к', 'у', 'о', 'об', 'из', 'от', 'за', 'над',
  'под', 'без', 'при', 'через', 'после', 'до', 'не', 'как'
]);

// Доменный словарь сокращений. Осторожно: не добавляйте сюда
// неоднозначные токены (например предлог "по"), иначе испортите нормализацию.
const ABBREVIATIONS = {
  'бд': 'базы данных',
  'субд': 'системы управления базами данных',
  'англ': 'английский'
};

export function normalizeTitle(title) {
  const cleaned = String(title || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned
    .split(' ')
    .map((w) => ABBREVIATIONS[w] || w)
    .join(' ');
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
  const words = tokens.filter((t) => t.replace(/\./g, '').length > 2);
  const surname = (words[0] || '').replace(/\./g, '');
  // Инициалы берём из ПЕРВЫХ БУКВ всех не-фамильных токенов,
  // будь то полные имена ("Иван") или уже инициалы ("И.").
  const initials = tokens
    .filter((t) => t !== words[0])
    .map((t) => t.replace(/\./g, '')[0] || '')
    .filter(Boolean)
    .sort()
    .join('');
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