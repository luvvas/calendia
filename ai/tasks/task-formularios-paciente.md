# Task: Formulários enviados ao paciente

Status: done — fase 1 nos PRs #119 (backend), #120 (telas) e #122 (exemplos), 24/12/2026. A flag
`formularios` nasce desligada e espera a demonstração às psicólogas. A fase 2 só entra com demanda. Substitui `task-instrumentos-recorrentes.md`.

## Goal

A psicóloga cria um formulário, gera um link para um paciente, o paciente responde sem
conta, e ela lê a resposta na página dele.

## Context

- Link público por token já existe na teleconsulta: `video-session.service.ts` gera o token
  e guarda só o hash; `validateToken` é a única procedure pública. Copiar o padrão.
- Flags por conta: `feature_flag` e `feature_flag_override` (`ai/memory/current-state.md`).
- Criptografia de campos: `apps/api/src/lib/encryption.ts`; rotação em `lib/reencrypt.ts`.
- Resposta de formulário é dado de saúde.

## Fase 1: o mínimo para mostrar às psicólogas

### Modelo

- `form`: `id`, `psychologistId`, `title`, `questions` (jsonb), `archivedAt`, datas.
- `form_request` (um envio): `id`, `psychologistId`, `patientId`, `formId`, `snapshot`
  (título e perguntas no momento do envio), `tokenHash`, `expiresAt`, `answers`
  (cifrado, nulo até responder), `answeredAt`, `createdAt`.

O `snapshot` dispensa versionamento: editar o formulário não muda envios já feitos.

### Requirements

- Quatro tipos de pergunta: texto, escala 0–10, sim/não e escolha única. Cada uma pode ser
  obrigatória.
- Tela "Formulários": criar, editar, duplicar e arquivar.
- Na página do paciente: escolher um formulário, gerar o link e copiar. A psicóloga envia
  pelo canal que já usa. O sistema não manda nada sozinho.
- Página pública do paciente, pensada para o celular: responde uma vez e vê a confirmação.
- Lista de envios do paciente (aguardando, respondido, expirado) e leitura da resposta.
- Link vale 7 dias. Perdeu o link: gera outro, e o anterior deixa de valer.
- Tudo atrás da flag `formularios`, desligada por padrão.

### Constraints

- URL e página pública não mostram o nome do paciente. A página mostra o da psicóloga.
- Token inválido, expirado e já respondido não devolvem perguntas nem respostas.
- As procedures públicas têm limite de requisições e de tamanho da resposta.
- `answers` entra no `db:reencrypt`, em "Exportar meus dados" e na exclusão da conta.
- Demonstrações só com pacientes fictícios.
- Página do paciente só em pt-BR; telas da psicóloga nos três idiomas.
- Sem IA. Sem comentários no código.

### Acceptance Criteria

- Teste de integração: responder duas vezes é recusado; token expirado é recusado; uma
  psicóloga não lê nem envia formulário de outra, nem envia para paciente alheio.
- Editar um formulário não altera uma resposta antiga.
- E2E: criar, gerar o link, responder sem login e ler a resposta.

### Entrega

1. Backend: tabelas, migration, procedures e testes.
2. Web: tela "Formulários" (skill `nova-tela`), página pública e aba no paciente.

## Fase 2: só com demanda

- Envio por e-mail e recorrência (agendador de `session-reminder.service.ts`).
- Gráfico da evolução das respostas numéricas.
- Escalas prontas (PHQ-9, GAD-7), depois de conferir a licença de cada uma.
- Cartão diário da DBT.

## Perguntas para as psicólogas, com a fase 1 na mão

- Falta algum tipo de pergunta?
- Qual formulário você usaria primeiro, e com que frequência?
- A resposta deve entrar no prontuário ou ficar separada?

## Suggested Verification

```bash
bun run test:api
bun run test:integration
bun run test:e2e
bun run test:web
bun run build:web
```
