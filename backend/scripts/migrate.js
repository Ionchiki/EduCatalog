import knex from 'knex';
import { knexConfig } from '../knexfile.js';

const db = knex(knexConfig);

try {
  const [batch, log] = await db.migrate.latest();
  console.log(`Migrations applied. Batch: ${batch}.`, log.length ? log : 'Nothing new.');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await db.destroy();
}