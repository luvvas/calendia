# Task: Registro de acesso à aplicação (Marco Civil, art. 15)

Status: done — PR #74 (18/12/2026).

## Goal

A Calendia guarda, por 6 meses, o registro de acesso de cada conta (data, hora, IP e
porta de origem quando disponível) e apaga o que passar desse prazo. Isso torna verdade o
que a política de privacidade já promete: "Registros de acesso (logs) são mantidos por 6
meses, conforme art. 15 da Lei nº 12.965/2014".

## Context

Por que o que existe não basta:

- `event_store` (CQRS de paciente e agendamento) registra só **alterações**, sem IP, e não
  cobre leitura, login nem prontuário.
- A tabela `session` (better-auth) tem `ip_address`, mas a sessão é apagada no logout e na
  expiração: não há retenção de 6 meses.
- O Marco Civil pede o registro de acesso a aplicações de internet: conjunto de
  informações sobre data e hora de uso a partir de um IP, guardado em sigilo, em ambiente
  controlado e seguro, por 6 meses (art. 5º, VIII, e art. 15). A jurisprudência do STJ
  pede também a **porta lógica de origem** quando há IP compartilhado (CGNAT).

Arquivos:

- `apps/api/src/lib/auth.ts` — better-auth (versão presa em `~1.6.30`, ver
  `ai/memory/current-state.md`); hooks de login e logout.
- `apps/api/src/lib/rate-limit.ts` — já lê o IP real (`cf-connecting-ip`, depois
  `x-forwarded-for`). Reaproveitar a mesma leitura.
- `apps/api/src/trpc/` — contexto e middleware das procedures protegidas.
- `apps/api/src/services/psychologist.service.ts` — `deleteAccount`.
- `apps/web/src/pages/privacy-policy.tsx` — texto que promete os 6 meses.
- `ai/context/deployment.md` — Cloudflare Tunnel na frente da API; `scripts/backup-db.sh`
  como exemplo de rotina agendada.
- Relacionada: `task-log-de-acesso-prontuario.md` (log de **leitura de prontuário**, visível à
  psicóloga). São registros diferentes: esta é obrigação legal do provedor; aquela é
  transparência clínica para a psicóloga.

## Requirements

- Tabela `app_access_log`, só inserção: `id`, `user_id` (texto, **sem** FK com cascade),
  `event` (`login`, `logout`, `login_falhou`, `acesso`), `ip`, `porta` (nulo quando não
  houver), `user_agent`, `created_at`.
- Registrar login, login com falha (com o e-mail informado, não a senha), logout e o
  primeiro acesso de cada sessão por janela de tempo (ex.: 1 registro por sessão a cada
  30 min), sem registrar toda requisição.
- IP completo (sem truncar): o registro só serve se identificar a conexão.
- Investigar se o Cloudflare repassa a porta de origem ao Tunnel; se não repassar,
  documentar em `ai/memory/current-state.md`.
- Ao excluir a conta, os registros continuam até completar 6 meses (obrigação legal,
  LGPD art. 7º, II, e art. 16, I). A política de privacidade passa a dizer isso.
- Rotina diária que apaga registros com mais de 6 meses (mesmo agendamento do backup ou
  job na API).
- Acesso ao registro só por quem opera o servidor, fora do app; nenhuma procedure tRPC o
  expõe. Fornecimento só por ordem judicial (art. 15, §3º).
- Migration gerada (`bun run db:generate`).
- Atualizar `ai/context/domain-model.md` e `ai/context/architecture.md`.

## Constraints

- Não guardar conteúdo clínico nem dados de paciente no registro.
- Não guardar a senha nem o token de sessão.
- Uma falha ao gravar o registro não pode derrubar o login.
- Sem comentários no código. Texto em pt-BR.

## Acceptance Criteria

- Login, falha de login, logout e acesso geram registro com IP e data.
- Excluir a conta não apaga os registros; a rotina apaga só os mais antigos que 6 meses.
- Nenhuma rota do app devolve o registro.
- Política de privacidade alinhada (retenção após exclusão da conta).
- Testes de integração cobrindo os itens acima.

## Suggested Verification

```bash
bun run test:api
bun run test:integration
bun run build:web
```

## Follow-ups

- Porta de origem ainda nula: o Cloudflare não manda a porta por padrão. Criar a
  Transform Rule com `cf.edge.client_port` e preencher `ACCESS_LOG_PORT_HEADER` (passos
  em `ai/memory/current-state.md`).
- Tentativas cortadas pelo rate limit de sign-in (429) não chegam ao better-auth e não
  viram `login_falhou`.
- A política mudou: `CONSENT_VERSION` foi para `2026-12`. Avisar por e-mail as contas
  existentes se a mudança for considerada material (seção 12 da política).
