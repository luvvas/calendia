# Task: Remetente dos e-mails e para onde vão as respostas

Status: draft — sem demanda ainda (decisão do mantenedor em 18/12/2026). Retomar quando
uma psicóloga ou paciente reclamar de resposta perdida, ou se a entrega piorar.

## Goal

Quando um paciente responde ao lembrete de sessão ("não vou conseguir ir"), a resposta
chega à psicóloga. Os e-mails da Calendia deixam de sair de `noreply@`, sem misturar com
o endereço de suporte.

## Context

- `apps/api/src/services/email.service.ts`: `DEFAULT_FROM` é
  `"Calendia" <noreply@calendia.app.br>`, e o valor real vem de `SMTP_FROM` no
  `PROD_ENV_FILE`. Nenhum envio define `replyTo`.
- `apps/api/src/services/session-reminder.service.ts`: monta o lembrete com
  `psychologistName: user.name`; o e-mail da psicóloga não chega a
  `SessionReminderEmail`.
- Email Routing (Cloudflare) descarta `noreply@`; `contato@` e `privacidade@`
  encaminham para o mantenedor.
- O envio sai pelo Resend (`task-envio-de-email.md`). No primeiro envio, o Insights do
  Resend apontou "Don't use no-reply": esse tipo de remetente transmite comunicação de
  mão única e tira um pouco da confiança dos provedores.

Existing behavior:

- O paciente que responde ao lembrete perde a mensagem (é descartada), e a psicóloga
  nunca fica sabendo.
- Trocar o remetente por `contato@` sem mais nada faria as respostas caírem na caixa do
  mantenedor, não na da psicóloga.

## Requirements

1. Lembrete de sessão com `Reply-To` = e-mail da psicóloga dona do agendamento:
   acrescentar o campo a `SessionReminderEmail`, buscar `user.email` na consulta do
   agendador e passar `replyTo` no `sendMail`. O remetente continua sendo a Calendia
   (o domínio que passa em SPF/DKIM/DMARC); nunca usar o e-mail da psicóloga como `From`.
2. Remetente: trocar `noreply@` por um endereço que receba, por exemplo
   `avisos@calendia.app.br`:
   - regra nova no Email Routing encaminhando `avisos@` para o mantenedor;
   - `SMTP_FROM="Calendia <avisos@calendia.app.br>"` no `PROD_ENV_FILE` e deploy;
   - atualizar `DEFAULT_FROM`, `.env.example` e `.env.prod.example`.
3. E-mail de redefinição de senha: sem `Reply-To`.
4. Atualizar `ai/context/deployment.md` ("E-mail Sending (Resend)") e
   `task-marca-calendia.md`, que citam `noreply@`.

## Constraints

- Texto que a usuária vê em pt-BR. Sem comentários no código.
- O e-mail da psicóloga só vai no cabeçalho `Reply-To`; nada de dado clínico no lembrete.
- Não ler nem expor `.env`/`.env.prod`; o mantenedor troca o `SMTP_FROM`.

## Acceptance Criteria

- Responder a um lembrete de teste abre a resposta para o e-mail da psicóloga.
- Os cabeçalhos continuam com `spf=pass`, `dkim=pass` e `dmarc=pass`.
- O Insights do Resend não mostra mais o aviso de "no-reply".
- Teste de integração do lembrete confere o `replyTo`.

## Suggested Verification

```bash
bun run test:api
bun run test:integration
```
