import { db } from '../src/db.js';
import { refreshNormalization } from '../src/services/normalization.js';

const rows = await db('materials').select('id');
for (const r of rows) await refreshNormalization(r.id);
console.log(`Renormalized ${rows.length} materials`);
await db.destroy();