# psy-manager

**Calendia** (nome do produto; o repositório e os pacotes seguem `psy-manager`):
SaaS de gestão para psicólogas: agenda, pacientes, prontuário, documentos, financeiro,
clínicas e teleconsulta. Monorepo Bun com `apps/api` (Hono + tRPC + Drizzle/Postgres,
CQRS em paciente e agendamento) e `apps/web` (React 19 + Vite SPA + React Router +
TanStack Query via tRPC + Tailwind/shadcn). Produção: uma VPS (Hostinger) com Docker
Compose atrás de Cloudflare Tunnel; documentos e backups no R2.

## Contexto sob demanda (`ai/`)

Leia só o que a tarefa pede:

| Precisa de… | Leia |
|---|---|
| Visão do produto e dos módulos | `ai/context/project-brief.md` |
| Comandos, env vars, estrutura de testes | `ai/context/stack-and-scripts.md` |
| Camadas, fluxo de dados, storage | `ai/context/architecture.md` |
| Procedures tRPC e rotas do web | o próprio código: `apps/api/src/routes/`, `apps/web/src/app.tsx` e `route-modules.ts` |
| Entidades, regras de posse e de negócio | `ai/context/domain-model.md` |
| Padrões de UI, dados e formulários no web; design system (cores, fontes, logo) | `ai/context/frontend-guidelines.md` |
| Idiomas: catálogos, `t()`, datas, o que fica só em português | `ai/context/i18n.md` |
| Padrões de routers, services e CQRS | `ai/context/backend-guidelines.md` |
| Deploy, Docker, CI, Cloudflare | `ai/context/deployment.md` |
| Estado atual, riscos conhecidos, o que **não** "consertar" | `ai/memory/current-state.md` |
| Trabalho planejado | `ai/tasks/` (use a skill `executar-task`) |

Skills do projeto em `.claude/skills/`: `nova-tela`, `react-best-practices`,
`executar-task`, `entregar-task`, `abrir-pr`, `atualizar-branch`, `security-audit`,
`cloudflare-security-audit`, `recriar-ambiente`, `grill-me` (só quando o usuário
pedir: entrevista em rodadas para afiar um plano; delega para `grilling`, que vem do
repositório de skills do Matt Pocock, licença MIT).

## Regras

- Todo texto que a usuária vê vem do catálogo (`src/i18n/locales` do web e da API), em `pt-BR`,
  `en` e `es`; o português é a referência. O que o **paciente** vê é só em português do
  Brasil. Telas ainda não convertidas seguem em português no código
  (`ai/tasks/task-internacionalizacao.md`).
- Commits seguem `CONTRIBUTING.md` (Conventional Commits; o hook `.githooks/commit-msg`
  rejeita o resto). O histórico de commits é a fonte das release notes.
- Não leia nem cole segredos de `.env`/`.env.prod`; o formato público está em
  `.env.example` e `.env.prod.example`. O repositório é **público**.
- Rode `git status --short` antes de editar e não sobrescreva mudanças alheias.
- **Sem comentários no código** (`//`, `/* */`, JSDoc, `{/* */}` no JSX). O porquê de uma
  decisão vai na mensagem do commit, no PR ou em `ai/`. Exceções: diretivas funcionais
  (`/// <reference>`, `@ts-expect-error`, `eslint-disable`).
- Copie o padrão vizinho (`apps/api/src/routes`, `apps/api/src/services`,
  `apps/web/src/features`) antes de criar abstração nova.
- Toda procedure protegida filtra pelo `psychologistId` da sessão, exceto onde a regra
  de clínica compartilhada diz outra coisa. IDs vindos do cliente (paciente,
  agendamento, `storageKey`…) têm a posse checada no servidor.
- Escrita de paciente e agendamento passa pelos comandos CQRS, nunca direto no banco.
- Mudou o schema → gere a migration (`bun run db:generate`).
- Depois de mutation no web, invalide/refetch as queries afetadas.
- Rode as verificações relevantes (`bun run test:api`, `bun run test:integration`, `bun run test:e2e`, `bun run test:web`,
  `bun run --filter @psy-manager/web lint`, `bun run build:web`) e diga o que rodou.
- Se a arquitetura, o deploy ou uma premissa mudar, atualize o arquivo de `ai/`
  correspondente no mesmo trabalho.

## Fluxo de entrega

Um assunto por branch, a partir do `origin/master`, com um commit. Antes do PR: teste
unitário da lógica nova, teste manual no navegador quando a mudança é visível, e
`/code-review` com os achados corrigidos ou justificados no PR. O merge é sempre
feito por uma pessoa. Skills: `entregar-task` (ponta a ponta), `abrir-pr`, `atualizar-branch`.

## Ao investigar um bug

Reproduza primeiro, siga o fluxo (componente → hook tRPC → router → service → banco),
olhe `git log`/`git diff` recentes e corrija a menor causa provável. Relate causa raiz,
arquivos alterados, verificação feita e risco restante.

## Ao revisar código

Achados primeiro, por severidade, com `arquivo:linha`. Neste projeto, olhe em especial:

- isolamento de dados entre psicólogas e escopo de clínica;
- privacidade de prontuário e documentos (URLs de leitura, PII decriptada);
- contrato tRPC quebrado entre api e web;
- schema alterado sem migration;
- invalidação de React Query faltando depois de mutation;
- regressão em fluxo operacional (agenda, cadastro de paciente);
- build, lint ou tipos quebrados; teste ou verificação manual faltando.

Sem achados, diga isso e liste os riscos residuais.
