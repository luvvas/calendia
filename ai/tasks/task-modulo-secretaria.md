# Task: Módulo de secretária

Status: draft — sem demanda ainda (24/12/2026). Retomar quando uma psicóloga que tenha
secretária pedir: implementar direto no sistema, sem protótipo, com as recomendações abaixo
como padrão, começando só pela agenda (tasks 1 a 3 da quebra); financeiro depois.

## Goal

Uma secretária, com login próprio, gerencia agenda e financeiro de uma ou mais psicólogas
sem jamais ver prontuário, documentos clínicos ou observações.

## Context

- Hoje toda procedure é `protectedProcedure` (`apps/api/src/trpc/index.ts`) e usa
  `ctx.session.user.id` como `psychologistId` (~90 usos em `apps/api/src/routes/`). Não
  existe papel além de psicóloga. Clínicas têm membros (`psychologist_clinic`), todos
  psicólogas.
- O cadastro é fechado aos convidados do beta (`betaInviteService` em `apps/api/src/lib/auth.ts`).
- `appointment.list` devolve `notes` e já inclui agendamentos de colegas de clínica.
- Isolamento e escopo de clínica: `ai/context/domain-model.md`, `ai/context/backend-guidelines.md`.

## Decisões (recomendação entre parênteses — confirmar nas reuniões)

1. **A quem a secretária pertence?** (Recomendado: vínculo **por psicóloga**, N:N. Uma
   secretária de clínica é vinculada a cada psicóloga que a aceitar. Mantém a regra de
   posse atual e evita que entrar numa clínica dê acesso automático.)
2. **O que ela vê do paciente?** (Recomendado: nome, telefone e e-mail. `valorSessao`
   só se a psicóloga liberar o financeiro para ela. Nunca CPF, endereço, responsável
   legal, origem do contato, notas.)
3. **Cria paciente?** (Recomendado: cria um **pré-cadastro** só com nome, telefone e
   e-mail; o restante a psicóloga completa.)
4. **Financeiro:** ver e lançar, ou só ver? (Recomendado: duas permissões por vínculo,
   `agenda` e `financeiro`, escolhidas pela psicóloga no convite.)
5. **Convite e revogação:** (Recomendado: a psicóloga convida por e-mail; a secretária
   aceita; os dois lados podem encerrar; a revogação vale na próxima requisição.)
6. **Teleconsulta:** a secretária pode copiar/enviar o link da sala? (Recomendado: não
   no primeiro corte.)

## Desenho técnico

### Modelo

- `user.role`: `psychologist` (padrão) | `secretary`, declarado em
  `user.additionalFields` do Better Auth com `input: false` (o cliente não consegue
  enviar no cadastro nem alterar), definido no hook `user.create.before` a partir do
  convite. Entra na sessão do Better Auth sem consulta extra.
- Plugins do Better Auth avaliados e não usados: `admin` (o papel dele é de administração
  global e expõe endpoints como `setRole`/`listUsers`, que não queremos) e `organization`
  (convites e papéis por organização encaixariam, mas criaria um segundo conceito de
  "organização" ao lado de `clinic`; reavaliar só se as clínicas migrarem para ele).
- `secretary_link`: `id`, `psychologistId`, `secretaryUserId` (nulo até aceitar),
  `inviteEmail`, `permissions` (`agenda`, `financeiro`), `status`
  (`pending` | `active` | `revoked`), `createdAt`, `acceptedAt`, `revokedAt`. Único por
  (`psychologistId`, `inviteEmail`) ativo.
- Convite de secretária libera o cadastro mesmo fora da lista do beta (o hook de
  `auth.ts` aceita e-mail com `secretary_link` pendente e cria a conta com
  `role = secretary`).

### Autorização (padrão é negar)

- `protectedProcedure` passa a **recusar `role = secretary`**. Assim, todas as procedures
  existentes ficam fechadas para ela sem tocar em cada uma.
- Nova `staffProcedure(permission)`: aceita psicóloga (age em nome de si) ou secretária
  com `secretary_link` ativo para a psicóloga indicada em `actingFor` (header
  `x-acting-for` enviado pelo web). Coloca `ctx.psychologistId` e `ctx.actor`
  (`{ id, role }`) no contexto.
- Só procedures da lista explícita migram para `staffProcedure`, trocando
  `ctx.session.user.id` por `ctx.psychologistId`:
  - agenda: `appointment.list`, `create`, `update` (data, hora, status), `delete`,
    `checkSlot`, `freeSlots`;
  - financeiro: `financial.list`, `create`, `update`, `delete`;
  - paciente: `patient.listBasic` (**nova**, só os campos da decisão 2) e
    `patient.createBasic` (**nova**, pré-cadastro via comando CQRS).
- Para a secretária, as respostas de agenda saem **sem `notes`** e sem agendamentos de
  colegas de clínica que não a vincularam. Os DTOs reduzidos são montados no servidor,
  nunca filtrados no web.
- Ficam fechados: prontuário, documentos, teleconsulta, Google Calendar, clínica,
  `patient.list/getById/update/delete/createMany`, `psychologist.*`, `financial.createMany`.
- Comandos CQRS de agendamento e paciente registram `actorId` no evento (auditoria de
  quem marcou ou cancelou).

### Web

- Layout próprio da secretária: menu só com Agenda, Pacientes (lista reduzida) e
  Financeiro (conforme permissão), além de um seletor "Agenda de: <psicóloga>" que define
  `actingFor`.
- Rotas fora da lista redirecionam; o servidor continua sendo quem bloqueia.
- Na psicóloga: seção "Secretárias" no perfil, com convidar, permissões e encerrar.

## Quebra em tasks (depois das decisões)

1. **Base de autorização:** `user.role`, `secretary_link` com migration, `staffProcedure`,
   bloqueio em `protectedProcedure`, e um **teste que percorre todas as procedures do
   `appRouter`** e exige `FORBIDDEN` para a secretária em tudo que não está na lista
   permitida. Esse teste é a rede de segurança contra procedures novas.
2. **Convite e vínculo:** convidar, aceitar, encerrar; cadastro da secretária passando
   pelo beta; tela "Secretárias" na psicóloga; e-mail de convite (usa o SMTP da task de
   lembrete).
3. **Agenda pela secretária:** migrar as procedures de agenda, DTO sem `notes`,
   `patient.listBasic`/`createBasic`, `actorId` nos eventos, layout e seletor no web.
4. **Financeiro pela secretária:** migrar `financial.*` da lista, permissão `financeiro`.
5. **Auditoria:** `security-audit` focado em IDOR com `actingFor` e vínculo revogado.

## Riscos

- Mexe na regra central de posse. Esquecer de trocar um `session.user.id` numa
  procedure migrada faz a secretária gravar dados na conta dela mesma; isso é coberto
  pelos testes de integração de cada procedure migrada.
- `actingFor` vem do cliente: o vínculo ativo é checado em toda requisição, sem cache.
- Agendamentos de clínica compartilhada: a secretária de uma psicóloga não pode ver as
  colegas dela.

## Acceptance Criteria

- Secretária recebe `FORBIDDEN` em toda procedure fora da lista (teste automático).
- Secretária com vínculo revogado perde acesso na requisição seguinte.
- Nenhuma resposta servida à secretária contém `notes`, CPF ou dado de prontuário.
- Psicóloga continua funcionando exatamente igual (suítes atuais verdes).
