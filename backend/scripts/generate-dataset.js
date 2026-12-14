import fs from 'node:fs';
import path from 'node:path';

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261214);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));

const TOPICS = {
  'программирование': ['Алгоритмы и структуры данных', 'Основы программирования на Python', 'Объектно-ориентированный анализ', 'Введение в функциональное программирование'],
  'базы данных': ['Основы баз данных', 'Проектирование реляционных схем', 'SQL на практике', 'Распределённые базы данных'],
  'английский язык': ['Английский для программистов', 'Академическое письмо на английском', 'Технический английский', 'Английская грамматика в упражнениях'],
  'математика': ['Математический анализ в примерах', 'Линейная алгебра и геометрия', 'Теория вероятностей для прикладных задач', 'Дискретная математика'],
  'веб-разработка': ['Основы веб-разработки', 'Frontend на Vue.js', 'Backend на Node.js', 'HTTP и REST API'],
  'сети': ['Компьютерные сети с нуля', 'Основы сетевой безопасности', 'TCP/IP на практике', 'Введение в маршрутизацию']
};
const TYPES = ['книга', 'курс', 'статья', 'методичка', 'лекции', 'видеокурс'];
const SURNAMES = ['Иванов', 'Петров', 'Смирнова', 'Кузнецов', 'Волкова', 'Соколов', 'Морозов', 'Лебедева'];
const NAMES = ['Иван', 'Пётр', 'Анна', 'Сергей', 'Мария', 'Алексей'];

function makeAuthor() {
  return `${pick(SURNAMES)} ${pick(NAMES)}`;
}
function authorVariants(full) {
  const [surname, name] = full.split(' ');
  const variants = [full, `${surname} ${name[0]}.`, `${name[0]}. ${surname}`, `${surname} ${name[0]}.${name[0]}.`];
  return pick(variants);
}
function typo(s) {
  if (s.length < 4) return s;
  const i = 1 + Math.floor(rnd() * (s.length - 2));
  return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
}
function dupTitle(t) {
  const v = [
    t.replace(/\s+/g, '  '),
    typo(t),
    t.replace('Основы', 'Основы').replace('баз данных', 'БД'),
    `${t}: конспект лекций`.replace(': конспект лекций', rnd() > 0.5 ? ' (конспект)' : ''),
    t.toUpperCase()
  ];
  return pick(v);
}

const records = [];
const dupPairs = [];
let counter = 0;

function addRecord(r) {
  counter++;
  const id = `m${counter}`;
  records.push({ id, ...r });
  return id;
}

for (const [subject, topics] of Object.entries(TOPICS)) {
  for (const topic of topics) {
    for (let k = 0; k < 6; k++) {
      const type = pick(TYPES);
      const year = int(2015, 2024);
      const author = makeAuthor();
      const tags = [subject, type, pick(['базовый', 'продвинутый', 'практика'])];
      const base = {
        title: `${topic}. ${type}`,
        authors: author,
        year,
        type,
        subject,
        tags,
        source_url: `https://example.org/${counter}`,
        description: `Материал по теме ${topic}`
      };
      const baseId = addRecord(base);

      if (rnd() < 0.35) {
        const dupCount = 1 + (rnd() < 0.4 ? 1 : 0);
        const dupIds = [];
        for (let d = 0; d < dupCount; d++) {
          const dup = {
            ...base,
            title: dupTitle(base.title),
            authors: authorVariants(author),
            tags: [...tags].sort(() => rnd() - 0.5).slice(rnd() < 0.3 ? 1 : 0)
          };
          dupIds.push(addRecord(dup));
        }
        const cluster = [baseId, ...dupIds];
        for (let i = 0; i < cluster.length; i++)
          for (let j = i + 1; j < cluster.length; j++) dupPairs.push([cluster[i], cluster[j]]);
      }

      if (rnd() < 0.3) {
        addRecord({
          ...base,
          title: `${topic}. ${type} (практикум)`,
          year: year + 1,
          type: 'методичка',
          tags: [subject, 'практикум']
        });
      }
    }
  }
}

for (let i = records.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [records[i], records[j]] = [records[j], records[i]];
}

const outDir = path.join(process.cwd(), 'data');
fs.mkdirSync(outDir, { recursive: true });

const header = 'title,authors,year,type,subject,tags,source_url,description';
const csvLines = records.map((r) =>
  [r.title, r.authors, r.year, r.type, r.subject, r.tags.join('; '), r.source_url, r.description]
    .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
    .join(',')
);
fs.writeFileSync(path.join(outDir, 'dataset.csv'), [header, ...csvLines].join('\n'), 'utf-8');
fs.writeFileSync(
  path.join(outDir, 'labeled.json'),
  JSON.stringify({ records, duplicate_pairs: dupPairs }, null, 2),
  'utf-8'
);

console.log(`Records: ${records.length}, duplicate pairs: ${dupPairs.length}`);
console.log('Written: data/dataset.csv, data/labeled.json');