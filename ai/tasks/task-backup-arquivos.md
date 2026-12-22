# Task: Backup dos arquivos (PDFs) do bucket de documentos

Status: done — em produção desde 22/12/2026 (PRs #93 e #94); validação em `ai/context/deployment.md`, "Files Backup".

## Goal

Os PDFs enviados pelas psicólogas (documentos e prontuário) passam a ter cópia
recuperável. Hoje só o banco tem backup: se um arquivo for apagado por engano, se o
bucket for apagado ou se a credencial vazar e alguém sobrescrever os arquivos, não
há como recuperá-los. O teste de restauração (`scripts/restore-test.sh`, ok em
produção em 18/12/2026) prova que o banco volta, mas não os arquivos.

## Context

Relevant files:

- `apps/api/src/services/storage.service.ts`: grava em R2 (S3-compatível) pela
  chave `documents/<psychologistId>/...`; `deleteObject` apaga de verdade.
- `scripts/backup-db.sh`: o backup do banco (cron 03:00, `rclone rcat` para o bucket
  de backups com token próprio e lifecycle de 90 dias). É o modelo a seguir.
- `scripts/restore-test.sh` e `ai/context/deployment.md` ("Backup Restore Test").

Existing behavior:

- Bucket de documentos sem versionamento e sem cópia.
- A exclusão de conta apaga os arquivos (`psychologist.service.ts`), e a política
  promete a remoção dos backups em até 90 dias. O backup dos arquivos precisa
  respeitar esse prazo.

## Requirements

- **Cópia diária** do bucket de documentos para o bucket de backups (prefixo
  `files/`), com `rclone sync --backup-dir`. Assim, um arquivo apagado ou
  sobrescrito na origem vai para `files-deleted/<data>/` em vez de sumir, e o
  lifecycle de 90 dias do bucket de backups apaga o que for antigo.
- O token do backup só lê o bucket de documentos e só escreve no de backups. Se a
  credencial da aplicação vazar, quem a tiver não consegue apagar o backup.
- O espelho `files/` não expira pelo lifecycle: só `files-deleted/` e `db-backups/`
  expiram. Conferir se as regras de lifecycle do R2 aceitam filtro por prefixo.
- O teste de restauração passa a conferir que os `storage_key` do banco restaurado
  existem no backup dos arquivos: os que faltam vêm listados, e mais de 0 é aviso.
- Registrar no `deployment.md` como restaurar um arquivo e o bucket inteiro.
- Estimar o custo: o R2 cobra o armazenamento (10 GB grátis) e as operações. Com o
  volume de hoje fica no plano grátis. Anotar o volume atual.

## Constraints

- Keep user-facing text in pt-BR.
- Follow existing patterns in nearby files (`backup-db.sh`).
- Do not touch unrelated modules.
- Do not read or expose `.env` secrets.
- Orçamento apertado: nada de serviço pago novo.

## Decisions

- 2026-12-21: basta o espelho no bucket de backups, na mesma conta Cloudflare. O
  risco de uma conta comprometida ou encerrada levar os dois buckets fica aceito e
  registrado em `ai/context/deployment.md` ("Files Backup"). Cópia fora da
  Cloudflare fica para quando o volume ou a base de usuárias justificar.
- Token de origem separado (`BACKUP_SOURCE_S3_*`, Object Read only no bucket de
  documentos): o R2 aplica uma só permissão por token, então ler os documentos e
  escrever nos backups pede dois tokens.
- `files-deleted/` expira em 85 dias (não 90): o arquivo só é movido na próxima
  execução com sucesso, o R2 pode levar ~1 dia para apagar, e a política promete a
  remoção dos backups em até 90 dias.
- Trava de exclusão em massa: o script aborta se mais de max(20, 10% do espelho)
  arquivos sumiriam de `files/` (`BACKUP_FILES_ALLOW_MASS_DELETE=1` libera).

## Post-merge (manual, na Cloudflare e na VPS)

1. Criar o token R2 "Object Read only" só no bucket de documentos e pôr
   `BACKUP_SOURCE_S3_ACCESS_KEY_ID/SECRET` no secret `PROD_ENV_FILE`.
2. Trocar a regra de lifecycle do bucket de backups: `db-backups/` 90 dias,
   `files-deleted/` 85 dias, nenhuma regra no bucket inteiro.
3. Deploy (copia o `backup-files.sh`), adicionar a linha do cron das 03:30 e rodar
   o script uma vez à mão.
4. Anotar o volume (`rclone size`) em `deployment.md`.
5. Apagar um PDF de teste pela aplicação, conferir que aparece em
   `files-deleted/` no dia seguinte e restaurá-lo pelo roteiro.
6. `bash scripts/restore-test.sh`: esperar "Arquivos no backup: N de N".

## Acceptance Criteria

- O cron diário copia os arquivos. Um arquivo apagado na origem aparece em
  `files-deleted/` no dia seguinte.
- O token do backup não consegue apagar nada no bucket de documentos.
- O `restore-test.sh` informa quantos arquivos do banco existem no backup.
- O roteiro de restauração de um arquivo foi testado uma vez.
- Relevant checks pass or are documented.

## Suggested Verification

```bash
bash scripts/restore-test.sh
```
