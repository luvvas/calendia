# Task: Envio de e-mails em produção

Status: done — envio ativo em produção desde 18/12/2026 (Resend, plano gratuito, via SMTP).
Primeiro teste: SPF, DKIM e DMARC `pass` no Outlook, mas a mensagem caiu no lixo
eletrônico por o domínio ser novo; a tela de "esqueci minha senha" passou a lembrar de
olhar o spam. Lembrete de sessão testado ponta a ponta no mesmo dia (paciente com o e-mail
do mantenedor).

## Goal

A Calendia envia e-mails de verdade em produção, a partir de `noreply@calendia.app.br`,
sem cair em spam: redefinição de senha e lembrete de sessão hoje; troca de e-mail da conta,
convite de clínica e convite de secretária depois.

Motivo: em 17/12/2026 uma usuária do beta ficou sem acesso porque o link de redefinição
nunca chegou, e a senha teve de ser trocada à mão.

## Context

- `apps/api/src/services/email.service.ts`: nodemailer com `SMTP_*`. Sem `SMTP_HOST`, só
  registra `[email] SMTP não configurado` e devolve `not_configured`.
- `docker-compose.prod.yml` já repassa `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
  `SMTP_USER`, `SMTP_PASS` e `SMTP_FROM` para a API; o formato público está em
  `.env.prod.example`.
- Já dependem do envio:
  - "Esqueci minha senha" (`apps/api/src/lib/auth.ts`, `sendResetPassword`): destinatária
    é a psicóloga. Hoje ela vê a mensagem de sucesso e nenhum e-mail chega.
  - Lembrete de sessão (`apps/api/src/services/session-reminder.service.ts`):
    destinatário é o paciente. O agendador roda, mas não marca `reminderSentAt` e tenta
    de novo até a sessão começar.
- Vão depender:
  - troca de e-mail da psicóloga (o Better Auth confirma o endereço novo por e-mail);
  - convite de secretária (`task-modulo-secretaria.md`);
  - instrumentos recorrentes (`task-instrumentos-recorrentes.md`).
- DNS da zona `calendia.app.br` (Cloudflare) já tem o Email Routing, que só **recebe**:
  3 MX, SPF `v=spf1 include:_spf.mx.cloudflare.net ~all` e DKIM `cf2024-1._domainkey`.
  `contato@` e `privacidade@` encaminham; `noreply@` descarta. Passo a passo de produção
  em `ai/context/deployment.md`, seção "E-mail Sending (Resend)".
- Restrição do projeto: nenhum serviço pago novo.

## Decisão: Resend (plano gratuito)

Escolhido em 18/12/2026 pelo mantenedor, depois de conferir as páginas de preço:

- **Cloudflare Email Sending, descartado:** no plano Workers Free só envia para endereços
  verificados na conta ("Sending to any other recipient requires the Workers Paid plan").
  Os destinatários são psicólogas e pacientes, então exigiria o Workers Paid (US$ 5/mês,
  3.000 e-mails incluídos, US$ 0,35 por mil a mais). Fonte:
  https://developers.cloudflare.com/email-service/platform/pricing/
- **Resend Free:** qualquer destinatário, 3.000 e-mails/mês, 100 por dia, até 3 domínios,
  SMTP. O pago seguinte custa US$ 20/mês. Fonte: https://resend.com/pricing
- O volume do beta (um lembrete por sessão e algumas redefinições) fica bem abaixo de
  100/dia. Se passar de ~80/dia de forma constante, reavaliar: o Cloudflare pago sai mais
  barato que o Resend pago.

SMTP do Resend, sem mudar código:

| Variável | Valor |
|---|---|
| `SMTP_HOST` | `smtp.resend.com` |
| `SMTP_PORT` | `465` |
| `SMTP_SECURE` | `true` |
| `SMTP_USER` | `resend` |
| `SMTP_PASS` | API key do Resend com permissão "Sending access" restrita ao domínio |
| `SMTP_FROM` | `"Calendia <noreply@calendia.app.br>"` |

A API key entra na tabela de `task-key-rotation.md`.

## Requirements

1. Criar a conta no Resend, adicionar o domínio `calendia.app.br` (região São Paulo,
   `sa-east-1`) e gerar a API key de envio.
2. DNS na Cloudflare, todos como **DNS only** (nuvem cinza):
   - os registros que o Resend mostrar: DKIM `TXT` em `resend._domainkey`, e `MX` e SPF
     `TXT` no subdomínio `send` (o endereço de retorno). O SPF da raiz não muda, então
     continua havendo um único SPF por nome;
   - DMARC: `TXT` em `_dmarc.calendia.app.br` com `v=DMARC1; p=none;
     rua=mailto:contato@calendia.app.br`. Subir para `quarantine` depois de algumas
     semanas de relatórios limpos.
3. Antes de ligar, decidir o que fazer com os agendamentos futuros que ainda têm
   `reminderEnabled = true` da época do WhatsApp: com o envio ligado, os pacientes deles
   passam a receber e-mail (ver `ai/memory/current-state.md`).
4. Preencher os `SMTP_*` no `PROD_ENV_FILE` (o mantenedor preenche) e fazer deploy.
5. Testar ponta a ponta (Acceptance Criteria).
6. Atualizar `ai/context/deployment.md` (provedor, registros, como testar) e
   `ai/memory/current-state.md`, e marcar os itens de envio em `task-go-to-market.md` e
   `task-marca-calendia.md`.

Respostas a `noreply@` são descartadas pelo Email Routing; se algum e-mail precisar de
resposta, usar `Reply-To` com `contato@calendia.app.br`.

## Constraints

- Não ler nem expor `.env`/`.env.prod`; a API key vai só no secret `PROD_ENV_FILE`.
- Sem mudança de código, salvo se o SMTP do Resend falhar.
- Um único registro SPF por nome no DNS.
- Sem comentários no código. Texto em pt-BR.

## Acceptance Criteria

- Pedir redefinição de senha para uma conta de teste em `calendia.app.br`: o e-mail chega
  em até 1 minuto no Gmail e no Outlook, fora do spam, e o link abre `/redefinir-senha`
  e troca a senha.
- Os cabeçalhos mostram `spf=pass`, `dkim=pass` (domínio `calendia.app.br`) e
  `dmarc=pass`.
- Um lembrete de teste (paciente com o e-mail do mantenedor) chega e marca
  `reminderSentAt` uma vez só.
- Os logs da API não mostram mais `SMTP não configurado`.

## Suggested Verification

```bash
cd ~/psy-manager && docker compose --env-file .env.prod --env-file .env.images \
  -f docker-compose.prod.yml logs api --since 10m | grep -iE "smtp|email|reset|lembrete|error"
dig TXT resend._domainkey.calendia.app.br
dig TXT _dmarc.calendia.app.br
```

No Gmail, "Mostrar original" mostra SPF, DKIM e DMARC.

## Follow-ups (destravam quando o envio funcionar)

- "Esqueci minha senha" passa a funcionar sozinho; não precisa de código.
- Lembrete de sessão passa a sair sozinho; não precisa de código.
- Troca de e-mail da psicóloga: ligar `user.changeEmail` no Better Auth com confirmação
  no endereço novo. O e-mail serve de login e de busca no convite de clínica
  (`clinic.service.ts`), por isso a troca sem confirmação deixaria a conta presa a um
  endereço digitado errado.
- DMARC de `p=none` para `quarantine`.
- Remetente sem `noreply@` e respostas do lembrete indo para a psicóloga:
  `task-remetente-e-resposta-email.md`.
- Avaliar mostrar à usuária um aviso quando o envio falhar no servidor, sem revelar se o
  e-mail existe (hoje a falha só aparece no log).
