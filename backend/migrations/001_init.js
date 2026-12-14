export async function up(knex) {
  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.text('email').notNullable().unique();
    t.text('password_hash').notNullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('catalogs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.text('name').notNullable();
    t.text('description');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('materials', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('catalog_id').notNullable().references('id').inTable('catalogs').onDelete('CASCADE');
    t.text('title').notNullable();
    t.text('authors');
    t.integer('year');
    t.text('type');
    t.text('subject');
    t.specificType('tags', 'text[]').notNullable().defaultTo(knex.raw("'{}'"));
    t.text('source_url');
    t.text('description');
    t.text('status').notNullable().defaultTo('active');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.index(['catalog_id', 'status']);
  });

  await knex.schema.createTable('material_normalizations', (t) => {
    t.uuid('material_id').primary().references('id').inTable('materials').onDelete('CASCADE');
    t.text('title_norm').notNullable().defaultTo('');
    t.jsonb('authors_norm').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    t.jsonb('tags_norm').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    t.text('blocking_key').notNullable().defaultTo('');
    t.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('duplicate_runs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('catalog_id').notNullable().references('id').inTable('catalogs').onDelete('CASCADE');
    t.text('status').notNullable().defaultTo('queued');
    t.jsonb('params').notNullable().defaultTo(knex.raw("'{}'::jsonb"));
    t.timestamp('started_at', { useTz: true });
    t.timestamp('finished_at', { useTz: true });
    t.integer('total_materials');
    t.integer('candidate_pairs');
    t.integer('found_pairs');
    t.text('error_message');
  });

  await knex.schema.createTable('duplicate_pairs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('run_id').notNullable().references('id').inTable('duplicate_runs').onDelete('CASCADE');
    t.uuid('material_id_1').notNullable().references('id').inTable('materials').onDelete('CASCADE');
    t.uuid('material_id_2').notNullable().references('id').inTable('materials').onDelete('CASCADE');
    t.float('score').notNullable();
    t.float('title_similarity');
    t.float('authors_similarity');
    t.float('year_score');
    t.float('tags_similarity');
    t.text('status').notNullable().defaultTo('pending');
    t.uuid('resolved_by').references('id').inTable('users');
    t.timestamp('resolved_at', { useTz: true });
  });

  await knex.schema.createTable('merge_events', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('catalog_id').notNullable().references('id').inTable('catalogs').onDelete('CASCADE');
    t.uuid('canonical_material_id').notNullable().references('id').inTable('materials');
    t.uuid('duplicate_material_id').notNullable().references('id').inTable('materials');
    t.uuid('user_id').notNullable().references('id').inTable('users');
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('import_jobs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('catalog_id').notNullable().references('id').inTable('catalogs').onDelete('CASCADE');
    t.text('status').notNullable();
    t.text('file_name');
    t.integer('total_rows');
    t.integer('inserted_rows');
    t.integer('error_rows');
    t.jsonb('errors').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('import_jobs');
  await knex.schema.dropTableIfExists('merge_events');
  await knex.schema.dropTableIfExists('duplicate_pairs');
  await knex.schema.dropTableIfExists('duplicate_runs');
  await knex.schema.dropTableIfExists('material_normalizations');
  await knex.schema.dropTableIfExists('materials');
  await knex.schema.dropTableIfExists('catalogs');
  await knex.schema.dropTableIfExists('users');
}