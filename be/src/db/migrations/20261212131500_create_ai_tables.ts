import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS vector;');

  // Enums
  await knex.raw(`
    CREATE TYPE guide_topic AS ENUM (
      'LAYOUT_BUILDER',
      'THEME_BRANDING',
      'COMMERCE_BLOCKS',
      'PUBLISHING',
      'VENDOR_OPERATIONS'
    );
  `);

  await knex.raw(`
    CREATE TYPE message_sender AS ENUM (
      'USER',
      'ASSISTANT',
      'SYSTEM',
      'TOOL'
    );
  `);

  await knex.raw(`
    CREATE TYPE prop_type AS ENUM (
      'STRING',
      'NUMBER',
      'BOOLEAN',
      'ENUM',
      'OBJECT',
      'ARRAY',
      'JSON',
      'COLOR',
      'URL',
      'IMAGE'
    );
  `);

  await knex.raw(`
    CREATE TYPE component_category AS ENUM (
      'COMPOSITE',
      'LEAF',
      'REPEATER',
      'COMMERCE'
    );
  `);

  // AI Sessions (class-table inheritance: ai_sessions -> chat_sessions | design_sessions)
  await knex.schema.createTable('ai_sessions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('title', 255).notNullable();
    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table
      .timestamp('created_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table
      .timestamp('updated_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(['user_id'], 'idx_ai_sessions_user_id');
  });

  await knex.schema.createTable('chat_sessions', (table) => {
    table
      .uuid('id')
      .primary()
      .references('id')
      .inTable('ai_sessions')
      .onDelete('CASCADE');
    table
      .uuid('storefront_id')
      .notNullable()
      .references('id')
      .inTable('storefronts')
      .onDelete('CASCADE');
    table.index(['storefront_id'], 'idx_chat_sessions_storefront_id');
  });

  await knex.schema.createTable('design_sessions', (table) => {
    table
      .uuid('id')
      .primary()
      .references('id')
      .inTable('ai_sessions')
      .onDelete('CASCADE');
    table
      .uuid('release_id')
      .notNullable()
      .references('id')
      .inTable('storefront_releases')
      .onDelete('CASCADE');
    table.index(['release_id'], 'idx_design_sessions_release_id');
  });

  // Session Messages (class-table inheritance: session_messages -> ai_messages | user_messages)
  await knex.schema.createTable('session_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('session_id')
      .notNullable()
      .references('id')
      .inTable('ai_sessions')
      .onDelete('CASCADE');
    table.specificType('sender', 'message_sender').notNullable();
    table.text('content').notNullable();
    table
      .timestamp('created_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(
      ['session_id', 'created_at'],
      'idx_session_messages_session_created',
    );
  });

  await knex.schema.createTable('ai_messages', (table) => {
    table
      .uuid('id')
      .primary()
      .references('id')
      .inTable('session_messages')
      .onDelete('CASCADE');
    table.boolean('is_internal').notNullable().defaultTo(false);
    table.jsonb('tool_calls').nullable();
    table.string('tool_call_id', 255).nullable();
    table.string('tool_name', 255).nullable();
    table.text('tool_result_json').nullable();
    table.jsonb('proposed_patch').nullable();
    table.boolean('is_accepted').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('user_messages', (table) => {
    table
      .uuid('id')
      .primary()
      .references('id')
      .inTable('session_messages')
      .onDelete('CASCADE');
  });

  // Component Schemas & Prop Definitions
  await knex.schema.createTable('component_schemas', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .specificType('component_category', 'component_category')
      .notNullable();
    table.string('component_type', 100).notNullable().unique();
    table.string('display_name', 255).notNullable();
    table.text('description').notNullable();
    table.text('usage_guidelines').notNullable();
    table.specificType('embedding', 'vector(768)').nullable();
    table
      .specificType('allowed_children', 'text[]')
      .notNullable()
      .defaultTo(knex.raw("'{}'::text[]"));
    table.text('example_config_json').notNullable();
  });

  await knex.schema.createTable('prop_definitions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('component_schema_id')
      .notNullable()
      .references('id')
      .inTable('component_schemas')
      .onDelete('CASCADE');
    table.string('key', 255).notNullable();
    table.specificType('data_type', 'prop_type').notNullable();
    table.boolean('is_required').notNullable().defaultTo(false);
    table.text('default_value').nullable();
    table
      .specificType('enum_options', 'text[]')
      .notNullable()
      .defaultTo(knex.raw("'{}'::text[]"));
    table.text('description').notNullable();
    table.unique(['component_schema_id', 'key'], {
      indexName: 'uq_prop_definitions_schema_key',
    });
  });

  // Knowledge Articles & Chunks
  await knex.schema.createTable('knowledge_articles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('title', 255).notNullable();
    table.specificType('topic', 'guide_topic').notNullable();
    table
      .specificType('related_component_types', 'text[]')
      .notNullable()
      .defaultTo(knex.raw("'{}'::text[]"));
    table.text('content_markdown').notNullable();
    table
      .timestamp('updated_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(['topic'], 'idx_knowledge_articles_topic');
  });

  await knex.schema.createTable('knowledge_chunks', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('article_id')
      .notNullable()
      .references('id')
      .inTable('knowledge_articles')
      .onDelete('CASCADE');
    table.integer('chunk_index').notNullable();
    table.text('content').notNullable();
    table.specificType('embedding', 'vector(768)').nullable();
    table.jsonb('metadata').notNullable().defaultTo(knex.raw("'{}'::jsonb"));
    table.unique(['article_id', 'chunk_index'], {
      indexName: 'uq_knowledge_chunks_article_index',
    });
    table.check('chunk_index >= 0', [], 'knowledge_chunks_valid_index');
  });

  await knex.raw(`
		CREATE INDEX ON knowledge_chunks
		USING hnsw (embedding vector_cosine_ops)
		WITH (m = 16, ef_construction = 64);
		`);

  await knex.raw(`
		CREATE INDEX ON component_schemas
		USING hnsw (embedding vector_cosine_ops)
		WITH (m = 16, ef_construction = 64);
		`);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('knowledge_chunks');
  await knex.schema.dropTableIfExists('knowledge_articles');
  await knex.schema.dropTableIfExists('prop_definitions');
  await knex.schema.dropTableIfExists('component_schemas');
  await knex.schema.dropTableIfExists('user_messages');
  await knex.schema.dropTableIfExists('ai_messages');
  await knex.schema.dropTableIfExists('session_messages');
  await knex.schema.dropTableIfExists('design_sessions');
  await knex.schema.dropTableIfExists('chat_sessions');
  await knex.schema.dropTableIfExists('ai_sessions');

  await knex.raw('DROP TYPE IF EXISTS component_category;');
  await knex.raw('DROP TYPE IF EXISTS prop_type;');
  await knex.raw('DROP TYPE IF EXISTS message_sender;');
  await knex.raw('DROP TYPE IF EXISTS guide_topic;');

  await knex.raw('DROP INDEX IF EXISTS idx_knowledge_chunks_embedding;');
  await knex.raw('DROP INDEX IF EXISTS idx_component_schemas_embedding;');
}
