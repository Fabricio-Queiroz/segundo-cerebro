import express from 'express';
import cors from 'cors';
import { sql } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// normaliza uma lista de tags vinda do cliente
function limparTags(tags) {
  if (!Array.isArray(tags)) return [];
  return [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
}

// health check
app.get('/', (_req, res) => {
  res.json({ ok: true, servico: 'segundo-cerebro-api', endpoints: ['/api/notas', '/api/notas/recentes'] });
});

// CRIAR nota  ->  POST /api/notas   body: { conteudo, tags? }
app.post('/api/notas', async (req, res) => {
  try {
    const { conteudo, tags } = req.body ?? {};
    if (!conteudo || !String(conteudo).trim()) {
      return res.status(400).json({ erro: 'O campo "conteudo" é obrigatório.' });
    }
    const rows = await sql`
      insert into notas (conteudo, tags)
      values (${String(conteudo).trim()}, ${limparTags(tags)})
      returning *`;
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error('POST /api/notas', e);
    res.status(500).json({ erro: 'Falha ao criar a nota.' });
  }
});

// RESUMO/RECENTES  ->  GET /api/notas/recentes?dias=7   (usado pelo n8n)
// definido ANTES de rotas mais genéricas por clareza.
app.get('/api/notas/recentes', async (req, res) => {
  try {
    const dias = Math.min(Math.max(parseInt(req.query.dias, 10) || 7, 1), 365);
    const rows = await sql`
      select id, conteudo, tags, created_at
      from notas
      where created_at >= now() - make_interval(days => ${dias})
      order by created_at desc`;
    res.json(rows);
  } catch (e) {
    console.error('GET /api/notas/recentes', e);
    res.status(500).json({ erro: 'Falha ao buscar notas recentes.' });
  }
});

// LISTAR/BUSCAR  ->  GET /api/notas?q=texto&tag=nome
app.get('/api/notas', async (req, res) => {
  try {
    const q = req.query.q ? `%${req.query.q}%` : null;
    const tag = req.query.tag ? String(req.query.tag).toLowerCase() : null;

    let rows;
    if (q && tag) {
      rows = await sql`select * from notas where conteudo ilike ${q} and ${tag} = any(tags) order by created_at desc`;
    } else if (q) {
      rows = await sql`select * from notas where conteudo ilike ${q} order by created_at desc`;
    } else if (tag) {
      rows = await sql`select * from notas where ${tag} = any(tags) order by created_at desc`;
    } else {
      rows = await sql`select * from notas order by created_at desc`;
    }
    res.json(rows);
  } catch (e) {
    console.error('GET /api/notas', e);
    res.status(500).json({ erro: 'Falha ao listar as notas.' });
  }
});

// APAGAR  ->  DELETE /api/notas/:id
app.delete('/api/notas/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ erro: 'id inválido' });
    const rows = await sql`delete from notas where id = ${id} returning id`;
    if (rows.length === 0) return res.status(404).json({ erro: 'Nota não encontrada.' });
    res.json({ ok: true, id });
  } catch (e) {
    console.error('DELETE /api/notas/:id', e);
    res.status(500).json({ erro: 'Falha ao apagar a nota.' });
  }
});

app.listen(PORT, () => {
  console.log(`🧠 API do Segundo Cérebro rodando em http://localhost:${PORT}`);
});
