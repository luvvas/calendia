# Task: Registro de acesso ao prontuário

Status: ready — tabela própria confirmada pelo mantenedor em 24/12/2026.

## Goal

Cada abertura de prontuário e documento de paciente fica registrada (quem, quando, qual
paciente, qual item), visível para a psicóloga na página do paciente.

## Context

- Leituras: `getById` e `getDownloadUrl` em `apps/api/src/routes/clinical-record.ts` e
  `apps/api/src/routes/document.ts`. As telas chamam as duas ao abrir um item.
- Modelo a copiar: `app_access_log` e `apps/api/src/services/access-log.service.ts`. Aquele
  é o registro legal do Marco Civil (login, IP, 6 meses) e a psicóloga não o vê; este é
  clínico e é dela. Não misturar os dois.
- `task-emitir-prontuario.md` grava a emissão neste mesmo registro.

## Decisão de desenho

Tabela só de inserção, `clinical_access_log`, e não eventos no `event_store`:

- O `event_store` guarda mudanças de estado de um agregado; leitura não muda estado.
- `cqrsEventStore` exige a próxima versão do agregado a cada evento: leituras simultâneas,
  ou leitura durante edição, disputariam a versão. E cada leitura entraria no replay.
- Prontuário e documento não são agregados hoje (`clinicalRecordService` grava direto).

Transformar o prontuário em agregado, para guardar o histórico de **edições**, é outra
decisão, independente desta. O log de leitura continuaria nesta tabela.

## Requirements

- Tabela: `id`, `psychologistId`, `patientId`, `resourceType` (`prontuario` | `documento`),
  `resourceId`, `action` (`abriu`; a emissão acrescenta `emitiu`), `createdAt`. Índice por
  (`psychologistId`, `patientId`, `createdAt`). Migration gerada (`bun run db:generate`).
- Abrir um item gera uma linha só, mesmo com as duas chamadas da tela.
- Ver e baixar contam como a mesma ação: o arquivo chega ao navegador nos dois casos, e o
  servidor não tem como diferenciar.
- Documento sem paciente (modelos, biblioteca) não entra. Listagens não entram.
- Procedure de leitura paginada, filtrada pelo `psychologistId` da sessão.
- "Registro de acessos" na página do paciente.

## Constraints

- O log não guarda título nem conteúdo clínico, só ids e o fato do acesso.
- Falha ao gravar não impede a leitura; o erro vai para o log do servidor.
- Nenhuma procedure altera ou apaga linhas. Apagar o paciente ou a conta apaga o log junto.
- Sem comentários no código. Textos nos catálogos em `pt-BR`, `en` e `es`.

## Acceptance Criteria

- Teste de integração: abrir gera um registro só; item de outra psicóloga não
  gera registro; uma psicóloga não lê o log de outra.

## Suggested Verification

```bash
bun run test:api
bun run test:integration
bun run test:e2e
```
