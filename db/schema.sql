-- Segundo Cérebro — esquema do banco (Neon / PostgreSQL)
-- Rode este arquivo UMA vez contra o seu banco Neon.
--   Opção A (SQL Editor): cole e execute no painel https://console.neon.tech
--   Opção B (psql):       psql "$DATABASE_URL" -f db/schema.sql

create table if not exists notas (
  id          serial primary key,
  conteudo    text        not null,
  tags        text[]      not null default '{}',
  created_at  timestamptz not null default now()
);

-- índice para filtrar por tag (busca em array)
create index if not exists notas_tags_idx    on notas using gin (tags);

-- índice para ordenar/filtrar por data (feed e resumo semanal)
create index if not exists notas_created_idx on notas (created_at desc);
