# WhatsApp → Teams Booking Bot (Railway-ready)

Repositório com exemplo de bot para agendamento de visitas via WhatsApp,
integrando com Microsoft Teams Calendar (Microsoft Graph). Projetado para
rodar com custo-benefício usando Railway (backend + Postgres).

## Estrutura
- `src/index.js` - servidor e webhook
- `src/whatsapp.js` - função para enviar mensagens via WhatsApp Cloud API
- `src/graph.js` - funções para consultar disponibilidade e criar eventos no Teams
- `src/db.js` - conexão com Postgres
- `src/flow.js` - lógica de conversação e máquina de estados (simples)
- `src/scheduler.js` - cron para lembretes (24h e 2h)

## Como usar
1. Copie `.env.example` para `.env` e preencha as variáveis.
2. Crie o banco Postgres (Railway) e rode:
   ```sql
   CREATE TABLE agendamentos (
     id SERIAL PRIMARY KEY,
     telefone VARCHAR(20),
     nome VARCHAR(200),
     visitantes INTEGER,
     calcados JSONB,
     data DATE,
     hora TIME,
     id_evento_teams VARCHAR(200),
     status VARCHAR(20),
     criado_em TIMESTAMP DEFAULT NOW()
   );
   ```
3. Deploy no Railway/GitHub e configure `DATABASE_URL` no Railway.
4. Configure webhook no Meta Developers apontando para `/webhook`.
5. Teste enviando mensagens ao número do WhatsApp Business.

## Observações
- Esta é uma implementação de referência e exemplo mínimo funcional.
- Para produção, persista estados no banco, implemente locking para evitar double-booking, e use Azure Key Vault / Secrets para segredos.
- Ajuste permissões e consentimento no Azure AD (Application permissions: Calendars.ReadWrite).
