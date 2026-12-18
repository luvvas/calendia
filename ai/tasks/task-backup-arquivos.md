# Task: Backup dos arquivos (PDFs) do bucket de documentos

Status: draft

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

## Open Questions

- Basta o espelho em outro bucket da mesma conta Cloudflare, ou vale uma segunda
  cópia fora da Cloudflare (outro provedor ou um disco local criptografado com
  `age`)? Uma conta comprometida ou encerrada leva os dois buckets juntos.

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
