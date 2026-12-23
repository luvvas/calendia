# Task: Internacionalização (pt-BR, inglês, espanhol)

Status: in progress

## Andamento

- [x] PR 1: base web
- [ ] PR 2: base API
- [ ] PR 3: login e perfil
- [ ] PR 4: agenda e início
- [ ] PR 5: pacientes e documentos
- [ ] PR 6: financeiro e clínicas
- [ ] PR 7: teleconsulta
- [ ] PR 8: landing e textos legais
- [ ] PR 9: ativação

## Contexto

Todo o texto da Calendia está escrito direto no código, em português: cerca de 860 linhas
com acento em `apps/web/src` e 180 em `apps/api/src` (o total real é maior), sem nenhuma
estrutura de i18n. O objetivo é oferecer a interface em inglês e espanhol **para uso no
Brasil**. É troca de idioma, não de país.

**Decidido com o mantenedor**
- Idiomas: `pt-BR` (padrão), `en`, `es`.
- Traduz: sistema logado, landing, login/cadastro, e-mails de conta, termos e privacidade.
- **Tudo o que o paciente vê continua em pt-BR.**
- Idioma salvo no Perfil; antes do login, vale o do navegador, com seletor visível.

**Não muda:** BRL, Pix, CPF/CRP/CEP, fuso `America/Sao_Paulo`, URLs (`/pacientes`…), nomes
de campos e valores no banco, conteúdo digitado pela psicóloga.

**Fora do escopo:** landing indexável por idioma (`/en`), capturas de tela da landing
traduzidas, moeda ou fuso por conta, idioma por paciente.

## Desenho

### Biblioteca e catálogos
- `i18next` + `react-i18next` no web; só `i18next` na API (plural e interpolação iguais).
- Catálogos em **TypeScript**, um arquivo por área:
  `apps/web/src/i18n/locales/{pt-BR,en,es}/{common,auth,agendamento,pacientes,financeiro,…}.ts`.
  O pt-BR define o tipo e os outros são checados contra ele: chave faltando quebra o `tsc`,
  que o CI já roda. As chaves de `t()` também são tipadas (`CustomTypeOptions`).
- Na API, `apps/api/src/i18n/` no mesmo formato. Usar `.ts` evita import de JSON no `node dist`.
- Carregamento sob demanda: backend próprio com `import()`; `common` antes do primeiro
  render em `main.tsx`; cada rota em `route-modules.ts` carrega o módulo e seu namespace juntos
  (entra no PR 3, com o primeiro namespace além do `common`).

### Qual idioma vale
`resolveLocale()` em `apps/web/src/i18n/locale.ts`, nesta ordem:
1. rota `/consulta/entrar/*` → sempre `pt-BR`;
2. logada → `user.locale`;
3. `localStorage` `psy:locale:v1` (mantido no logout);
4. `navigator.languages`; 5. `pt-BR`.

`AuthGuard` aplica o idioma da conta, porque também cobre a sala da psicóloga, que fica fora
do `AppLayout`. A troca atualiza `<html lang>` e o título da página.

**Banco:** `user.locale text not null default 'pt-BR'`. As contas atuais ficam em português
mesmo com navegador em inglês. O cadastro envia o idioma em uso (`additionalFields` em
`lib/auth.ts`); `updateProfile` aceita só os três valores; a leitura normaliza valor inválido.

### Datas e valores
- `formatCurrency` continua `R$ 1.234,56` em todos os idiomas: é o formato dos campos, do CSV
  e do recibo, e trocar vírgula por ponto convida a erro de digitação.
- Datas usam `en-GB` para inglês e `es` para espanhol: mantêm dia/mês e 24h, então os
  `dd/MM/yyyy` existentes ficam. Mudam nomes de mês e dia da semana e o "às".
- Novo `apps/web/src/i18n/format.ts` entrega o `Intl.DateTimeFormat` e o locale do date-fns
  do idioma ativo. Substitui as constantes de módulo de `features/agendamento/lib/dates.ts` e
  os `ptBR` espalhados (`date-picker.tsx`, `date-range-picker.tsx`, `income-chart.tsx`…).

### Textos fora de componentes
Constantes de módulo congelam o idioma no import. Padrões:
- rótulos (`TYPE_OPTIONS`, `STATUS_LABELS`, `NAV_ITEMS`, `WEEK_ORDER`) guardam a **chave**,
  traduzida no render;
- schemas Zod viram `createXSchema(t)` com `useMemo`, inclusive `appointment-schema.ts`;
- os 19 plurais `=== 1 ?` viram `_one`/`_other`. Em pt-BR o zero cai em `_one` ("0 sessão"):
  onde zero aparece, definir `_zero`.

### API
- Middleware no Hono (`app.ts`) guarda o idioma da requisição em `AsyncLocalStorage`, e `t()`
  lê dali. Services e comandos CQRS não ganham parâmetro. Sem requisição, vale pt-BR, então
  os testes atuais continuam válidos.
- O web manda `Accept-Language` com o idioma ativo no `trpcClient`, no `authClient` e no
  export da conta. O CORS não precisa mudar.
- Traduz mensagens de `TRPCError`, `Error` repassado, Zod e rate limit. Erros internos em
  inglês e logs ficam como estão.
- Better Auth: o web traduz por `error.code`, com fallback genérico. Hoje `error.message` da
  biblioteca pode aparecer em inglês nos formulários de `features/auth`.
- E-mails de conta (senha, troca de e-mail) usam `user.locale`. README do export é traduzido;
  nomes de arquivos e chaves do JSON não.

### O que fica fixo em pt-BR
- `join-page.tsx` e a `ConsultaRoom` do paciente (resolvido pela regra 1 acima; a psicóloga
  vê a mesma sala no idioma dela).
- `buildSessionReminder`, `receipt.ts`, `charge-message.ts`. `paymentMethodLabel` é usado no
  recibo **e** na tela: separar em dois.
- Textos gravados no banco: "Pagamento de N sessões" e categoria "Sessão"
  (`billing.service.ts`), "Importado do Google Agenda" (`google-calendar.service.ts`).
- E-mail de feedback para o mantenedor.

### Termos e privacidade
Prosa longa não vai para catálogo: um componente por idioma, carregado sob demanda, sobre o
`legal-layout.tsx` atual. As traduções abrem com o aviso de que a versão em português
prevalece. **Exigem revisão humana antes de publicar.** O texto em português não muda,
então `CONSENT_VERSION` também não.

## Entrega

Um branch e um PR por linha, em sequência. O seletor e a detecção só entram no último PR:
até lá, produção segue em pt-BR sem mudança visível.

| # | PR | Conteúdo |
|---|---|---|
| 1 | Base web | i18next, tipos, `locale.ts`, `format.ts`, carregamento por rota, regra de lint, layout/sidebar/componentes comuns |
| 2 | Base API | `user.locale` + migration, `AsyncLocalStorage`, mensagens de erro, e-mails de conta, README do export |
| 3 | Login e perfil | `features/auth`, erros do Better Auth, perfil, segurança, expediente, feedback |
| 4 | Agenda e início | `features/agendamento`, `features/inicio` |
| 5 | Pacientes e documentos | `features/pacientes`, `features/documentos`, importação CSV |
| 6 | Financeiro e clínicas | `features/financeiro`, `components/billing` (tela), `features/clinicas`, exportação CSV |
| 7 | Teleconsulta | `features/consulta`, com paciente em pt-BR |
| 8 | Landing e textos legais | `pages/landing`, termos, privacidade |
| 9 | Ativação | seletor no Perfil, login e landing; detecção do navegador; E2E em en/es |

Cada PR de tela já entrega os três idiomas. Antes do PR 3, fechar um **glossário** curto
(prontuário, sessão, abonar, psicóloga, sala…) em `ai/context/i18n.md`, revisado pelo mantenedor.

**Lint:** `no-restricted-syntax` para texto literal em JSX, em `placeholder`/`title`/
`aria-label` e em `toast.*`, ligado por pasta conforme ela é convertida. Sem dependência nova.

**Documentação**
- PR 1: criar `ai/tasks/task-internacionalizacao.md` (este plano, com checklist) e
  `ai/context/i18n.md`; trocar em `CLAUDE.md`, `_template.md` e `frontend-guidelines.md` a
  regra "todo texto em pt-BR" por "todo texto vem do catálogo, nos três idiomas; o que o
  paciente vê é pt-BR"; ajustar a skill `nova-tela`.
- PR 9: atualizar `project-brief.md` e `current-state.md`.

**Caminhos protegidos** (`ci-guard.sh` pede revisão manual): `package.json`, `bun.lock`,
`apps/api/drizzle/` e `lib/auth.ts`, nos PRs 1 e 2.

## Verificação

**Em cada PR**
- `bun run test:web`, `bun run test:api`, `bun run test:integration`, `bun run test:e2e`,
  lint do web, `bun run build:web` e `bun run build:api`.
- Os E2E atuais rodam com `locale: "pt-BR"` e buscam por texto: devem passar **sem editar as
  asserções**. São a prova de que o português não mudou.
- No navegador, telas do PR nos três idiomas, em desktop e celular (espanhol costuma ser mais
  longo: conferir botões, abas e tabelas).

**Testes novos**
- Web: ordem do `resolveLocale`, rota do paciente sempre pt-BR, plurais com 0/1/2, mesmas
  variáveis `{{x}}` nos três catálogos, recibo e cobrança em pt-BR com a interface em inglês.
- API: idioma por requisição sem vazar entre chamadas simultâneas, padrão pt-BR, e-mail de
  senha em `user.locale`, lembrete do paciente em pt-BR com a psicóloga em inglês, `locale`
  inválido recusado.
- E2E (PR 9): navegador em inglês abre o login em inglês; trocar no Perfil persiste após
  logout e em outro contexto; psicóloga em inglês e paciente em português na mesma consulta.

## Riscos

- **Qualidade da tradução:** en/es são escritos com IA; termos clínicos e jurídicos precisam de
  revisão de quem domina o idioma.
- **Custo permanente:** toda tela nova passa a exigir três textos.
- **Conflito com trabalho paralelo:** os PRs tocam quase todas as telas. Mergear cada um logo
  e evitar mudança grande de UI na mesma área.
