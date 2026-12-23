# Task: <Name>

Status: draft

## Goal

Describe the user-visible or developer-visible outcome.

## Context

Relevant files:

- `apps/...`
- `apps/...`

Existing behavior:

- ...

## Requirements

- ...
- ...
- ...

## Constraints

- User-facing text comes from the catalogs in pt-BR, en and es; patient-facing text
  stays pt-BR (`ai/context/i18n.md`).
- Follow existing patterns in nearby files.
- Do not touch unrelated modules.
- Do not read or expose `.env` secrets.

## Acceptance Criteria

- ...
- ...
- Relevant checks pass or are documented.

## Suggested Verification

```bash
bun run build
```

