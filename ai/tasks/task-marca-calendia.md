# Task: Marca Calendia

Status: review — ícones, prévia de link e telas no PR #97 (22/12/2026), prévia conferida no
WhatsApp em 25/12/2026; restam as decisões da seção 4 e o
que é fora do código (seção 6).

## Goal

O produto passa a se chamar **Calendia**, com a logo da calêndula de perfil (B1) e um
design system próprio sobre o shadcn/ui: cores e fontes derivadas da logo. Este
arquivo é o levantamento de todos os lugares onde a marca aparece, o que já foi feito
e o que falta.

## Context

- Logo: `apps/web/src/components/brand/calendia-mark.tsx` (`CalendiaMark`,
  `CalendiaWordmark`) e `apps/web/public/favicon.svg`.
- Tokens: `apps/web/src/index.css`. Regras em `ai/context/frontend-guidelines.md`,
  seção "Design System (Calendia)".
- Quadro com as propostas de logo (só referência, fora do repo): artifact
  "Calendia — propostas de logo".

## Feito (branch `feat/marca-calendia`)

- [x] Favicon, título da aba, `meta description` e `theme-color` (`apps/web/index.html`).
- [x] Tela de login/cadastro/recuperação (`auth-shell.tsx`) refeita em tela dividida:
      painel verde com a marca e formulário em branco.
- [x] Landing: topo verde com carrossel automático das funcionalidades no lugar da ilustração, ícones nas
      cores da logo e chamada final em verde.
- [x] Menu lateral: só logo e "Calendia", sem subtítulo (`app-sidebar.tsx`).
- [x] Landing: cabeçalho, rodapé, aba "Sobre a Calendia", FAQ e funcionalidades.
- [x] Termos de Uso e Política de Privacidade: cabeçalho e texto ("a Calendia"),
      e-mails `contato@`/`privacidade@calendia.app.br`.
- [x] Toast de boas-vindas do cadastro, tela de retorno do Google, nome do arquivo
      de exportação de dados (`calendia-export-AAAA-MM-DD.json`).
- [x] E-mail de redefinição de senha: remetente, assunto, texto e cores.
- [x] `SMTP_FROM` em `.env.example` e `.env.prod.example`; log de inicialização da API.
- [x] Design system "areia rosada e sálvia": base nude rosada, sálvia nos acentos e
      item ativo, coral só nos botões; telas públicas em nude liso com marca d'água da
      flor. Antes foram descartados: verde-escuro, terracota/creme (cara de Claude) e
      paletas com degradê/pastel (infantis).
- [x] Registrar `calendia.app.br` no registro.br (17/12/2026). `usecalendia.com.br`
      ficou para depois.
- [x] Cloudflare: zona, rotas do Tunnel (`calendia.app.br`, `www`, `ssh`), Access do
      SSH no novo hostname, SSL/HSTS/WAF/rate limit como na zona antiga. O app ficou
      no domínio raiz, sem `app.`.
- [x] `PROD_ENV_FILE`: URLs públicas (auth, web, CORS, Google). `SMTP_FROM` com
      `noreply@calendia.app.br` desde 18/12/2026.
- [x] Google OAuth: origem e redirect novos; tela de consentimento com nome
      "Calendia" e logo.
- [x] CORS do bucket de documentos no R2 para a nova origem.
- [x] `app.lucasmachado.cloud` desligado (sem usuários, não precisou de redirect).
- [x] E-mail: `contato@` e `privacidade@` encaminham pelo Cloudflare Email Routing,
      `noreply@` descarta.
- [x] Envio: Resend via SMTP, com DKIM, SPF e DMARC (`task-envio-de-email.md`).

### 2. Ícones e compartilhamento (feito em 22/12/2026)

- [x] `favicon.svg` só com a cabeça da flor, para 16–32 px.
- [x] `favicon.ico` (16/32/48) e `apple-touch-icon.png` (180 px).
- [x] Manifesto PWA descartado (decisão do mantenedor em 22/12/2026): o app não precisa
      ser instalável no celular. A resposta da landing cita só a instalação pelo menu do
      navegador no computador, que não depende de manifesto.
- [x] Open Graph no `index.html` com `og-image.png` (1200×630). O app é uma SPA: o link
      da consulta enviado ao paciente mostra a mesma prévia.

### 3. Telas que ainda não mostravam a marca (feito em 22/12/2026)

- [x] Entrada da videochamada do paciente e link inválido (`features/consulta/join-page.tsx`).
- [x] Página de erro (`components/route-error.tsx`) e carregamento
      (`components/page-loader.tsx`). A 404 interna já mostra a logo no menu lateral.
- [x] E-mail de lembrete de sessão já usa o cabeçalho da marca. Convites de clínica e do
      beta ainda não existem; quando existirem, reaproveitar esse cabeçalho.

### 4. Decisões de design ainda abertas

- [x] Logo trocada para a V5 "pétalas largas" (sete pétalas largas em vez de onze
      finas), porque a B1 lembrava a logo do Claude. Marca d'água e favicon acompanham.
- [x] Fonte do nome "Calendia": Quicksand semibold (`--font-brand`), escolhida na prancha
      "Fontes finas e arredondadas". O texto da interface segue em Plus Jakarta Sans.
- [ ] Cores de status (esmeralda, rosa, céu, âmbar, violeta) e os ícones coloridos do
      painel inicial: manter semânticas, mas revisar a harmonia com a paleta quente.
      O âmbar de "pendente" fica próximo do laranja da marca.
- [ ] Valores sugeridos no formulário de tema personalizado do perfil.

### 5. Fica como está (por decisão)

- Recibos e documentos gerados são da psicóloga: sem marca Calendia.
- Identificadores internos, que a usuária não vê: pacotes `@psy-manager/*`,
  repositório `luvvas/psy-manager`, pasta `~/psy-manager` na VPS, containers
  `psy-manager-*`, banco `psy_manager`, buckets `psy-manager-*` no R2, chaves
  `psy:*` do localStorage e os e-mails do seed. Renomear exige migrar dados e
  infraestrutura; se for feito, junto com a troca de domínio.

### 6. Fora do código

- [ ] Registro da marca no INPI (classes 42 e 44).
- [ ] Materiais de divulgação (`~/Documents/calendia-promo`, fora do repo), redes sociais e descrição do repositório.

## Constraints

- Texto visível em pt-BR; a marca é feminina ("a Calendia").
- Fontes só hospedadas no app (CSP `font-src 'self'`).
- Não renomear infraestrutura de produção sem plano de migração.

## Acceptance Criteria

- Nenhum texto visível cita "psy-manager".
- Contraste AA nos pares de cor do tema (claro e escuro).
- Lint, build e testes do web e da API passam.

## Suggested Verification

```bash
git grep -n -i "psy-manager" -- apps/web/src apps/web/index.html apps/api/src/services
bun run --filter @psy-manager/web lint && bun run build:web && bun run test:web && bun run test:api
```
