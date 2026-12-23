# Task: Go-to-Market — Checklist pra Onboarding de Psicólogos (Beta)

Status: in progress — nome (Calendia) e domínio (`calendia.app.br`) resolvidos em dez/2026;
envio de e-mail ativo desde 18/12/2026; promessas sobre dados cumpridas (exportação com
PDFs, aviso de 90 dias, backup); formulário testado em 22/12/2026, falta divulgar.

> Atualizada em 2026-11-03 para o setup VPS + Cloudflare. Route 53/ACM, SES e o
> lembrete por WhatsApp via Lambda saíram junto com a AWS.

## Goal

Destravar o que falta pra trazer mais psicólogos pro beta. O sistema **já está em
produção**; isto é go-to-market, não feature. A decisão que travava tudo, **o nome do
app**, foi tomada em dez/2026 (Calendia). O diagrama abaixo fica como registro da ordem.

```
NOME DO APP  (decisão de produto)
│
├─► Domínio definitivo (Cloudflare) ──┬─► E-mail de suporte (@dominio)
│                                     ├─► SMTP from-address + SPF/DKIM/DMARC
│                                     └─► URL do formulário de beta
│
└─► Formulário de beta  ──► precisa de nome + URL + e-mail de suporte
```

## Checklist (em ordem de dependência)

### 0. Decidir o nome do app 🔑
- [x] Nome definitivo: **Calendia**, escolhido pelo mantenedor (dez/2026), sem votação no
      grupo do beta.
- [x] Domínio e INPI verificados antes de fechar (ver `task-marca-calendia.md`).

### 1. Domínio
- [x] `calendia.app.br` registrado no registro.br (vence em 16/12/2027), zona na
      Cloudflare, rotas no Tunnel (`calendia.app.br`, `www`, `ssh`), `PROD_ENV_FILE`,
      CORS do R2 e OAuth do Google trocados (17/12/2026). Detalhes em
      `ai/context/deployment.md`.
- [x] Domínio antigo: ninguém usava, então foi desligado em vez de redirecionado. O
      `lucasmachado.cloud` não aponta mais para a VPS.
- [ ] `usecalendia.com.br` para divulgação (opcional).
- TLS é automático na Cloudflare; não há certificado para emitir.

### 2. E-mail de suporte
- [x] E-mail de suporte: `contato@calendia.app.br` cumpre esse papel (Email Routing, grátis)
- [x] `privacidade@calendia.app.br` e `contato@calendia.app.br` encaminham para o
      mantenedor (Email Routing); `noreply@` descarta. São os endereços citados na
      política de privacidade e nos termos de uso.
- Responder "como" o domínio exige um provedor de envio (passo 3).

### 3. Envio de e-mail
- [x] Resend via SMTP, SPF/DKIM/DMARC `pass` no Outlook (18/12/2026,
      `task-envio-de-email.md`).

### 4. Formulário de beta
- [x] Criar o form com nome, URL e e-mail de suporte (rascunho em
      `~/Documents/calendia-promo/formulario/beta-form.md`, fora do repo; textos com
      Calendia, `calendia.app.br` e `privacidade@` aplicados em 18/12/2026)
- [x] Perguntas de triagem (CRP, tempo de atuação, modalidade, abordagem, volume de
      pacientes, sozinho ou em clínica)

- [x] Página inicial aponta para o formulário ("Quero participar do beta") e separa quem
      já tem convite ("Tenho convite"); a tela de cadastro também tem o link. O endereço
      fica em `apps/web/src/lib/beta.ts`. Ao abrir o cadastro (Fase 2), desfazer.

### 4a. Liberação do beta por convite
- [x] Cadastro só para e-mails na tabela `beta_invite` (`BETA_INVITE_ONLY`, ligado por
      padrão em produção). Convidar: `bun src/db/beta-invite.ts add <email>` no
      container da API.
- [x] Envio de e-mail em produção (o "esqueci minha senha" depende dele):
      `task-envio-de-email.md`

### 4b. Promessas do formulário sobre dados
- [x] "Exportar meus dados" inclui os arquivos: `.zip` com `dados.json`, `LEIA-ME.txt`
      e os PDFs de documentos e prontuário por paciente (dez/2026)
- [x] Aviso de 90 dias antes de encerrar o projeto: Política de Privacidade (seção 9,
      "Se a Calendia for encerrada") e Termos de Uso (seção 7), dez/2026
- [x] Testar a restauração de um backup do banco: `scripts/restore-test.sh`, ok em
      produção em 18/12/2026 (22 tabelas, migração igual, chave atual decripta tudo).
      Os PDFs têm cópia diária desde 22/12/2026 (`scripts/backup-files.sh`,
      `ai/context/deployment.md`, "Files Backup")
- [ ] Gravações para o YouTube usam só dados do seed

### 5. Renomear `psy-manager` no que é user-facing
- [x] Títulos de página, `index.html`, e-mails, landing, termos e política de privacidade
      (`task-marca-calendia.md`)
- [ ] **Manter** nomes internos (pacotes do workspace, imagens no GHCR, buckets) —
      renomear não é user-facing e gera churn de infra

### Fora do escopo (decidir à parte)
- **Lembrete por WhatsApp:** o código (Lambda + EventBridge) foi removido na saída da
  AWS; as colunas `appointment.reminder*` continuam no banco. Voltar exige desenho
  novo (agendador dentro da API) + conta Meta Business verificada + número dedicado +
  template aprovado. Se for prioridade do beta, abrir uma task própria.

## Constraints

- Texto user-facing em pt-BR.
- Preferir opções grátis/baratas.
- Não expor segredos; valores só no `PROD_ENV_FILE`.

## Definition of Done

- [x] App acessível pelo domínio definitivo com HTTPS.
- [ ] E-mails saem de endereço profissional e não caem em spam.
- [ ] Formulário de beta compartilhável.
- [x] `psy-manager` não aparece em nada user-facing.

## Relacionado

- `docs/go-to-market/` — plano de release e rascunho do formulário
- `ai/context/deployment.md` — setup atual de domínio/Tunnel
