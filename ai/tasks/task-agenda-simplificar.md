# Task: Agenda mais simples de usar (recorrência, arrastar e menos cliques)

Status: done — PR #88 (18/12/2026); testada em produção em 25/12/2026. As ideias que ficaram de fora esperam conversa com
as psicólogas.

## Goal

Agendar, remarcar e repetir sessões com o mínimo de cliques. A fase 1 é fazer o
"Repetir semanalmente" criar as sessões de verdade (desenho decidido em
18/12/2026). A fase 2 é **arrastar o agendamento** para remarcar. O resto da task são
ideias a validar com psicólogas (`/grill-me`) antes de implementar.

Ninguém do beta usou o interruptor achando que funcionava (conferido em 18/12/2026),
então não há sessões faltando para corrigir.

## Context

Relevant files:

- `apps/web/src/features/agendamento/page.tsx`: alterna entre as visões e abre o
  formulário num `AppSheet` lateral (criar ou editar).
- `components/daily-view.tsx`, `weekly-view.tsx`, `monthly-view.tsx`: a visão
  semanal é uma coluna de cartões por dia, sem grade de horários. Clicar num espaço
  vazio do dia abre a criação com aquela data.
- `components/appointment-form.tsx`: paciente, data e horário, tipo, status,
  local e sala, "Repetir semanalmente" e notas.
- `components/free-slots-picker.tsx` e `slot-warnings.tsx`: sugerem horários livres
  e avisam conflito.
- API: `apps/api/src/routes/appointment.ts` e
  `apps/api/src/cqrs/appointment/*` (event sourcing).

Existing behavior:

- Remarcar exige abrir o formulário e trocar a data e o horário à mão.
- **"Repetir semanalmente" não repete nada.** Ele só grava `isRecurring = true`.
  Nenhuma sessão das semanas seguintes é criada, apesar do texto "Repetir
  semanalmente no mesmo horário". É o primeiro problema a resolver, porque a
  maioria dos atendimentos é semanal.
- Não há biblioteca de arrastar no projeto.

## Requirements

### Fase 1: recorrência de verdade (decidido)

- **Gerar as sessões de verdade**, uma linha de `appointment` por semana, ligadas
  por um `seriesId`. Nada de regra de repetição expandida na hora de mostrar:
  lembrete, conflito, financeiro, videochamada e Google já funcionam por sessão.
- No formulário: "Repetir toda semana" + "**até** [data]" ou "por **N** semanas"
  (padrão de 12). Quando o interruptor está desligado, nada muda.
- Antes de criar, mostrar os conflitos ("3 das 12 datas batem com outros
  horários"), com a opção de pular essas datas ou ajustar.
- Ao editar, remarcar ou cancelar uma sessão da série, perguntar: **"só esta"** ou
  **"esta e as próximas"**. Mudança de horário e alta caem em "esta e as próximas";
  férias, em "só esta".
- Perto do fim da série (2 semanas), um aviso na agenda: "a série de Fulana termina
  em 2 semanas", com **Estender**.
- Google Calendar: eventos individuais, um por sessão, sem `RRULE`.
- Eventos de domínio (event sourcing): criar a série gera os `AppointmentCreated`
  normais com `seriesId`. Avaliar se vale um evento próprio de série.
- O `isRecurring` atual vira derivado de `seriesId` (migração simples: hoje ninguém
  depende dele).

### Fase 2: arrastar para remarcar

- Visão semanal e diária: arrastar o cartão para outro dia (na semanal) ou outro
  horário (na diária, o que pede uma grade de horários; ver a ideia 1).
- Ao soltar: a mesma checagem de conflito do formulário. Se houver conflito,
  confirmar antes de gravar. Toast "Sessão movida para qui, 14:00" com **Desfazer**.
- Sessão com Google Calendar sincronizado: a remarcação vai para o Google, como já
  acontece ao editar.
- Toque no celular: segurar e arrastar, sem atrapalhar a rolagem. Se ficar ruim,
  no celular oferecer "Remarcar" no menu do cartão, com o seletor de horários livres.
- Teclado e leitor de tela: a ação "Remarcar" continua disponível sem arrastar.
- Sessão de série: a mesma pergunta da fase 1, "só esta" ou "esta e as próximas".

### Ideias para validar (não implementar antes de conversar)

1. **Grade de horários na semana** (estilo Google Agenda): clicar e arrastar num
   horário vazio cria a sessão já com início e fim, e puxar a borda do cartão muda
   a duração.
2. **Criação rápida:** um popover pequeno (paciente + horário) em vez do formulário
   inteiro, com "mais opções" para o resto. Duração e tipo padrão vêm do perfil ou
   da última sessão do paciente.
3. **Ações no próprio cartão:** marcar como realizada, falta ou cancelada, e abrir a
   videochamada, sem abrir o formulário.
4. **Repetir a última sessão do paciente** ("mesmo horário na próxima semana").
5. **Horário de atendimento configurável** para a grade mostrar só as horas úteis.

## Constraints

- Keep user-facing text in pt-BR.
- Follow existing patterns in nearby files.
- Do not touch unrelated modules.
- Do not read or expose `.env` secrets.
- Biblioteca de arrastar só se for pequena e acessível (por exemplo, `@dnd-kit`);
  justificar o peso no bundle.
- Remarcar via arrastar usa o mesmo comando da edição no backend: nada de caminho
  paralelo que pule as checagens.

## Acceptance Criteria

- Fase 1: criar uma sessão semanal por 12 semanas gera 12 sessões (as datas em
  conflito são mostradas antes), e cancelar "esta e as próximas" na 5ª deixa 4.
- Fase 2: arrastar um cartão na visão semanal remarca, com checagem de conflito e
  "Desfazer".
- Funciona com mouse, toque e teclado (ação alternativa).
- E2e cobrindo arrastar e desfazer.
- Relevant checks pass or are documented.

## Suggested Verification

```bash
bun run test:web
bun run build:web
bun run --filter @psy-manager/e2e test -- tests/agenda.spec.ts
```

## Implementação (18/12/2026)

Fases 1 e 2 entregues no branch `feat/agenda-recorrencia-e-arrastar`. Premissas que
não valiam no código e decisões tomadas:

- **Google Calendar só lê** (escopo `calendar.readonly`): nada é enviado ao Google,
  nem ao editar. Os itens "eventos individuais no Google" e "a remarcação vai para o
  Google" ficam sem efeito; as sessões importadas do Google continuam como estão.
- `isRecurring` continua na tabela: a importação do Google grava `true` quando o
  evento tem `recurringEventId`. Nas séries criadas no app ele é `true` junto com
  `seriesId`; o cliente não envia mais `isRecurring`, e a remarcação mantém o valor.
- Sem evento de domínio próprio de série (decisão do usuário): a série é uma sequência
  de `APPOINTMENT_SCHEDULED` com `seriesId`; "esta e as próximas" é um
  `APPOINTMENT_RESCHEDULED` por sessão (`applySeriesChange`) ou um
  `APPOINTMENT_CANCELLED` por sessão.
- "Esta e as próximas" ao editar: a sessão aberta recebe tudo do formulário; as
  seguintes recebem o deslocamento de dias, o horário, paciente, tipo, canal, sala,
  link e lembrete, e **mantêm status e observações** de cada uma. "As próximas" são as
  sessões da série com data igual ou posterior à desta na agenda (ordem do calendário,
  não a ordem original da série).
- Criar a série, "esta e as próximas" e excluir em lote gravam todos os eventos numa
  transação só (`cqrsEventStore.saveMany`): ou entram todas as sessões, ou nenhuma.
- Série de 1 a 52 semanas (padrão 12). Conflitos aparecem por data antes de criar
  (`appointment.checkSlots`), com "Pular essas datas" (vira `skipDates`) ou "Agendar
  mesmo assim"; sala ocupada só pode ser pulada.
- Aviso "a série de Fulana termina em…" quando a última sessão cai nos próximos 14
  dias, com **Estender** (cria mais N semanas na mesma série, status pendente ou
  confirmado, sem copiar observações) e um X que dispensa o aviso daquela série
  (`localStorage`, `agenda:series-ending-dismissed:v1`).
- Arrastar só na visão semanal, para outro dia, mantendo o horário (`@dnd-kit/core`,
  cerca de 15 kB gzip no chunk da agenda). Mouse: arrasta depois de 6 px. Toque: segurar
  300 ms. Na visão diária não há grade de horários (ideia 1, ainda a validar), então lá,
  no celular e no teclado, o caminho é o botão **Remarcar** do cartão, com data, horário
  e os horários livres.

## Follow-ups

- Transformar uma sessão avulsa já existente em série (hoje a repetição só aparece ao
  criar).
- Desfazer de "esta e as próximas" aplica o horário original da sessão arrastada a
  todas as seguintes; se alguma tinha horário próprio ("só esta"), ele se perde.
- Ideias 1 a 5 continuam a validar com psicólogas.

