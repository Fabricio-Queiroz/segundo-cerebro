# 🧠 Segundo Cérebro

Um app full-stack para guardar ideias, fatos e lembretes soltos — e depois **buscá-los**. O diferencial: o **Claude** vira a busca do seu conhecimento (via **MCP**) e o **n8n** te manda um resumo semanal automático.

Projeto de estudo/portfólio que exercita uma stack real e integrada: **Node · React · Neon (Postgres) · MCP · n8n**.

---

## Arquitetura

Três "portas de entrada" (você pela web, o Claude via MCP, o tempo via n8n) — todas terminam no **mesmo banco Neon**.

```
                          ┌─────────────────────────────┐
        VOCÊ ──────────▶  │  React (web)  :5173          │
     (navegador)          │  caixa de nota + busca       │
                          └──────────────┬──────────────┘
                                         │  /api  (proxy)
                                         ▼
                          ┌─────────────────────────────┐
                          │  Node + Express (API) :3001  │
                          │  POST/GET/DELETE /api/notas  │
                          └──────────────┬──────────────┘
                                         │
   ┌─────────────────────┐              │              ┌─────────────────────┐
   │  Claude Desktop      │             │              │  n8n (agendado)      │
   │  "busca meu cérebro" │             │              │  domingo 18h         │
   └──────────┬───────────┘             │              └──────────┬──────────┘
              │ MCP (stdio)             │            HTTP GET     │
              ▼                         │       /api/notas/recentes
   ┌─────────────────────┐             │              (7 dias)   │
   │  Servidor MCP (Node) │             │                         │
   │  buscar_notas        │             │                         ▼
   │  criar_nota          │             │              ┌─────────────────────┐
   │  listar_recentes     │             │              │  monta resumo →      │
   └──────────┬───────────┘             │              │  envia (e-mail)      │
              │                         │              └─────────────────────┘
              │                         │
              ▼                         ▼
          ┌───────────────────────────────────────┐
          │        Neon · PostgreSQL              │
          │        tabela  notas                  │
          └───────────────────────────────────────┘
```

| Peça | Papel |
|------|-------|
| **React (Vite)** | Interface: caixa rápida de nota + busca + lista com tags. |
| **Node (Express)** | API REST `/api/notas`. |
| **Neon (Postgres)** | Guarda as notas. |
| **Servidor MCP (Node)** | Expõe as notas como *tools* → o Claude busca/cria notas por conversa. |
| **n8n** | Fluxo agendado que envia um resumo semanal. |

---

## Estrutura

```
segundo-cerebro/
├── db/schema.sql          # tabela "notas"
├── server/                # API REST (Node + Express + Neon)
├── web/                   # interface (React + Vite)
├── mcp-server/            # servidor MCP (Node)
└── n8n/                   # workflow do resumo semanal
```

---

## Como rodar (passo a passo)

> Feito para ser **clonado e rodado** na sua máquina. Precisa de **Node.js 18+** e uma conta gratuita na **[Neon](https://neon.tech)**.

### 0. Instalar Node (se ainda não tiver)

```bash
# via nvm (recomendado, sem sudo)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# reabra o terminal, então:
nvm install --lts
node -v   # deve mostrar v20+ (ou v18+)
```

### 1. Banco de dados (Neon)

1. Crie um projeto em <https://console.neon.tech> e copie a **Connection string** (`postgresql://...`).
2. Rode o esquema — no **SQL Editor** do painel Neon (cole o conteúdo de `db/schema.sql`) **ou** por terminal:
   ```bash
   psql "SUA_CONNECTION_STRING" -f db/schema.sql
   ```

### 2. Configurar as variáveis de ambiente

```bash
cp server/.env.example      server/.env
cp mcp-server/.env.example  mcp-server/.env
```
Abra os dois `.env` e cole sua `DATABASE_URL` do Neon.

### 3. Subir a API

```bash
cd server
npm install
npm start          # http://localhost:3001
```

### 4. Subir a interface (em outro terminal)

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

Abra <http://localhost:5173>, guarde uma nota (use `#tags`) e busque. 🎉

### 5. Conectar o Claude (MCP)

```bash
cd mcp-server
npm install
```

No **Claude Desktop**, edite o arquivo de config (`claude_desktop_config.json`) e adicione:

```json
{
  "mcpServers": {
    "segundo-cerebro": {
      "command": "node",
      "args": ["/CAMINHO/ABSOLUTO/ATE/segundo-cerebro/mcp-server/index.js"],
      "env": {
        "DATABASE_URL": "postgresql://...sua string do Neon..."
      }
    }
  }
}
```

Reinicie o Claude Desktop e peça algo como *"o que eu anotei sobre X?"* — ele usará a tool `buscar_notas`.

Para testar o servidor MCP isoladamente:
```bash
npx @modelcontextprotocol/inspector node mcp-server/index.js
```

### 6. Automação semanal (n8n)

Veja **[`n8n/README.md`](n8n/README.md)** — importe o workflow, configure o envio e teste com "Execute Workflow".

---

## Segurança

- Os arquivos `.env` (com a `DATABASE_URL`) **não vão para o git** (`.gitignore`). Só os `.env.example` são versionados.
- Nunca cole segredos direto no código ou em prints.
- Dê à sua chave do banco o mínimo de permissão necessário.

---

## Endpoints da API

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/notas` | Cria uma nota — body `{ conteudo, tags? }` |
| `GET`  | `/api/notas?q=&tag=` | Lista/busca notas |
| `GET`  | `/api/notas/recentes?dias=7` | Notas dos últimos N dias (usado pelo n8n) |
| `DELETE` | `/api/notas/:id` | Apaga uma nota |

---

Feito com [Claude Code](https://claude.com/claude-code) · complementa o [curso de API, MCP e n8n](../curso-mcp/).
