# n8n — Resumo semanal automático

Este fluxo (workflow) manda, todo domingo às 18h, um e-mail com o resumo das notas que você guardou na semana. É a peça de **automação** do projeto.

```
Todo domingo 18h  →  Buscar notas da semana  →  Montar resumo  →  Enviar e-mail
 (Schedule)           (HTTP GET /recentes)      (Code)            (SMTP)
```

## Pré-requisitos

- A **API** (`server/`) precisa estar rodando em `http://localhost:3001` na hora que o fluxo executar.
- O n8n rodando localmente. A forma mais simples (usa o Node que você já instalou):

  ```bash
  npx n8n
  ```

  Abra `http://localhost:5678`.

## Importar o fluxo

1. No n8n: menu (canto superior direito) → **Import from File**.
2. Escolha `n8n/resumo-semanal.workflow.json` (este diretório).
3. O fluxo aparece com 4 nós conectados.

## Configurar o envio

O nó **"Enviar e-mail"** precisa de uma conta SMTP (Gmail, Outlook, etc.):

1. Clique no nó → em **Credential**, crie uma credencial **SMTP** com os dados do seu provedor.
2. Ajuste **From** e **To** para o seu e-mail.

> Não quer usar e-mail? Troque esse último nó por **Telegram**, **Discord** ou **Slack** — o texto do resumo já vem pronto no campo `{{ $json.corpo }}`.

## Testar agora (sem esperar domingo)

- Com a API rodando, clique em **Execute Workflow** no n8n.
- Se aparecer "0 nota(s)", guarde algumas notas no app primeiro e rode de novo.

## Como funciona por dentro

- **Schedule Trigger** dispara no horário marcado.
- **HTTP Request** chama `GET /api/notas/recentes?dias=7` — o mesmo endpoint que a API expõe.
- **Code** transforma a lista de notas em um texto amigável (assunto + corpo).
- **Enviar e-mail** entrega o resumo.
