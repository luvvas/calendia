# Task: Autenticação em dois fatores

Status: draft — sem demanda ainda (decisão do mantenedor em 24/12/2026: manter o sistema
simples). Retomar quando uma psicóloga pedir. Separada de
`task-log-de-acesso-prontuario.md`.

## Goal

A psicóloga pode ligar 2FA (app autenticador) na conta. Opcional, desligado por padrão.

## Context

- `apps/api/src/lib/auth.ts` — better-auth sem plugins de 2FA. Versão presa em `~1.6.30`
  (`ai/memory/current-state.md`): usar o plugin `twoFactor` dessa linha, sem subir para 1.7.

## Requirements

- TOTP com códigos de recuperação; ligar e desligar no Perfil, pedindo a senha.
- Migration gerada (`bun run db:generate`).

## Constraints

- Sem comentários no código. Textos nos catálogos em `pt-BR`, `en` e `es`.

## Acceptance Criteria

- Com 2FA ligado, o login exige o código; o código de recuperação funciona uma única vez.
- Conta sem 2FA entra como hoje.

## Suggested Verification

```bash
bun run test:integration
bun run test:e2e
```
