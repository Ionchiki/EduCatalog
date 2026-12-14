import 'dotenv/config';

export const knexConfig = {
  client: 'pg',
  connection: process.env.DATABASE_URL,
  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations'
  },
  pool: { min: 0, max: 10 }
};

export default knexConfig;