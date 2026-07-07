#!/usr/bin/env node
// Servidor MCP do "Segundo Cérebro".
// Expõe as notas guardadas no Neon como ferramentas (tools) que o Claude pode usar.
// Transporte: stdio (o Claude Desktop sobe este processo e conversa por ele).
//
// IMPORTANTE: em servidores MCP por stdio, NUNCA escreva no stdout (console.log) —
// isso corromperia o protocolo. Logs de diagnóstico vão para o stderr (console.error).

import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

if (!process.env.DATABASE_URL) {
  console.error('[mcp] DATABASE_URL não definida. Copie mcp-server/.env.example para mcp-server/.env.');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

const server = new McpServer({
  name: 'segundo-cerebro',
  version: '1.0.0',
});

// --- tool: buscar_notas ------------------------------------------------------
server.tool(
  'buscar_notas',
  'Busca notas no Segundo Cérebro cujo conteúdo contenha o termo informado. Use para responder "o que eu anotei sobre X?".',
  { consulta: z.string().describe('termo ou palavra a procurar no conteúdo das notas') },
  async ({ consulta }) => {
    const rows = await sql`
      select id, conteudo, tags, created_at
      from notas
      where conteudo ilike ${'%' + consulta + '%'}
      order by created_at desc
      limit 50`;
    const texto = rows.length
      ? rows.map((n) => `#${n.id} [${new Date(n.created_at).toLocaleDateString('pt-BR')}] ${n.conteudo}${(n.tags || []).length ? '  {' + n.tags.join(', ') + '}' : ''}`).join('\n')
      : `Nenhuma nota encontrada para "${consulta}".`;
    return { content: [{ type: 'text', text: texto }] };
  }
);

// --- tool: criar_nota --------------------------------------------------------
server.tool(
  'criar_nota',
  'Guarda uma nova nota no Segundo Cérebro. Use quando o usuário quiser registrar uma ideia, fato ou lembrete.',
  {
    conteudo: z.string().describe('o texto da nota'),
    tags: z.array(z.string()).optional().describe('lista opcional de tags, sem o #'),
  },
  async ({ conteudo, tags = [] }) => {
    const limpas = [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
    const rows = await sql`
      insert into notas (conteudo, tags)
      values (${conteudo.trim()}, ${limpas})
      returning id, conteudo, tags, created_at`;
    const n = rows[0];
    return { content: [{ type: 'text', text: `Nota guardada (#${n.id}): "${n.conteudo}"${limpas.length ? '  {' + limpas.join(', ') + '}' : ''}` }] };
  }
);

// --- tool: listar_recentes ---------------------------------------------------
server.tool(
  'listar_recentes',
  'Lista as notas mais recentes (últimos N dias, padrão 7). Útil para uma revisão rápida.',
  { dias: z.number().int().positive().max(365).optional().describe('quantos dias olhar para trás (padrão 7)') },
  async ({ dias = 7 }) => {
    const rows = await sql`
      select id, conteudo, tags, created_at
      from notas
      where created_at >= now() - make_interval(days => ${dias})
      order by created_at desc`;
    const texto = rows.length
      ? `Notas dos últimos ${dias} dias (${rows.length}):\n` +
        rows.map((n) => `#${n.id} [${new Date(n.created_at).toLocaleDateString('pt-BR')}] ${n.conteudo}`).join('\n')
      : `Nenhuma nota nos últimos ${dias} dias.`;
    return { content: [{ type: 'text', text: texto }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[mcp] Segundo Cérebro conectado (stdio).');
}

main().catch((e) => {
  console.error('[mcp] erro fatal:', e);
  process.exit(1);
});
