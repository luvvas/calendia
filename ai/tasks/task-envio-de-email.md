# Task: Envio de e-mails em produção

Status: ready — provedor escolhido: Cloudflare Email Sending.

## Goal

A Calendia envia e-mails de verdade em produção, a partir de `noreply@calendia.app.br`,
sem cair em spam: redefinição de senha e lembrete de sessão hoje; troca de e-mail da conta,
convite de clínica e convite de secretária depois.

## Context

- `apps/api/src/services/email.service.ts`: nodemailer com `SMTP_*`. Sem `SMTP_HOST`, só
  registra `[email] SMTP não configurado` e devolve `not_configured`.
- Já dependem do envio:
  - "Esqueci minha senha" (`apps/api/src/lib/auth.ts`, `sendResetPassword`). Hoje a
    psicóloga vê a mensagem de sucesso e nenhum e-mail chega.
  - Lembrete de sessão (`apps/api/src/services/session-reminder.service.ts`). O
    agendador roda, mas não marca `reminderSentAt` e tenta de novo até a sessão começar.
- Vão depender:
  - troca de e-mail da psicóloga (o Better Auth confirma o endereço novo por e-mail);
  - convite de secretária (`task-modulo-secretaria.md`);
  - instrumentos recorrentes (`task-instrumentos-recorrentes.md`).
- DNS da zona `calendia.app.br` (Cloudflare) já tem o Email Routing, que só **recebe**:
  3 MX, SPF `v=spf1 include:_spf.mx.cloudflare.net ~all` e DKIM `cf2024-1._domainkey`.
  Passo a passo de produção em `ai/context/deployment.md`, seção "Activating E-mail In
  Production".
- Restrição do projeto: nenhum serviço pago novo.

## Decisão: Cloudflare Email Sending

Escolhido em 17/12/2026 pelo mantenedor: fica no mesmo painel da zona `calendia.app.br`
e do Email Routing, sem conta nova.

- Aceita **SMTP autenticado**, então não muda código: `smtp.mx.cloudflare.net`, porta
  `465`, `SMTP_SECURE=true`, usuário `api_token` e senha = um API token da Cloudflare só
  com a permissão "Email Sending: Edit" (o token vai no `PROD_ENV_FILE` como `SMTP_PASS`
  e entra na tabela de `task-key-rotation.md`).
- Também existe REST API (`/accounts/{account_id}/email-service/send`) e binding de
  Worker; só considerar se o SMTP der problema.
- **Confirmar antes de configurar:** a documentação de 2026 dizia que, no plano Workers
  Free, o envio só ia para endereços verificados na conta (o que não serve para
  pacientes), e o changelog do painel anunciou em 24/11/2026 o envio no plano gratuito.
  Ver na página de preços atual se o Free envia para qualquer destinatário e qual o
  limite diário. Se não enviar, a alternativa gratuita é um SMTP como Brevo ou Resend,
  sem mudar código.
- Fontes: https://developers.cloudflare.com/email-service/ e
  https://developers.cloudflare.com/email-service/platform/pricing/

## Requirements

- Onboarding do domínio no Email Sending (painel: Email Service → Email Sending) e o
  API token de envio.
- `SMTP_*` no `PROD_ENV_FILE` (o mantenedor preenche) e deploy.
- DNS:
  - SPF e DKIM: os registros que o onboarding do Email Sending pedir. Se ele propuser um
    SPF novo, juntar ao que já existe; não pode haver dois registros SPF no mesmo nome.
  - DMARC: `_dmarc.calendia.app.br` começando em `p=none` com `rua=` para um endereço
    que receba os relatórios; subir para `quarantine` depois de duas semanas sem falha.
  - Todos como DNS only (nuvem cinza).
- `SMTP_FROM="Calendia <noreply@calendia.app.br>"`. Respostas a `noreply@` são
  descartadas pelo Email Routing; se algum e-mail precisar de resposta, usar `Reply-To`
  com `contato@calendia.app.br`.
- Atualizar `ai/context/deployment.md` (provedor, registros, como testar) e os itens de
  SMTP em `task-go-to-market.md` e `task-marca-calendia.md`.

## Constraints

- Não ler nem expor `.env`/`.env.prod`; o usuário preenche os segredos no `PROD_ENV_FILE`.
- Sem comentários no código. Texto em pt-BR.

## Acceptance Criteria

- Redefinição de senha chega na caixa de entrada do Gmail e do Outlook, com SPF, DKIM e
  DMARC `pass` nos cabeçalhos.
- Um lembrete de teste (paciente com o e-mail do mantenedor) chega e marca
  `reminderSentAt` uma vez só.
- Os logs da API não mostram mais `SMTP não configurado`.

## Suggested Verification

```bash
bun run test:api
docker compose -f docker-compose.prod.yml logs api | grep -i email
```

## Follow-ups (destravam quando o envio funcionar)

- "Esqueci minha senha" passa a funcionar sozinho; não precisa de código.
- Lembrete de sessão passa a sair sozinho; não precisa de código.
- Troca de e-mail da psicóloga: ligar `user.changeEmail` no Better Auth com confirmação
  no endereço novo. O e-mail serve de login e de busca no convite de clínica
  (`clinic.service.ts`), por isso a troca sem confirmação deixaria a conta presa a um
  endereço digitado errado.
