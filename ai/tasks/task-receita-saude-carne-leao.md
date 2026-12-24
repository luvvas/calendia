# Task: Receita Saúde e carnê-leão

Status: draft — aguarda a reunião com as psicólogas (24/12/2026). Não implementar antes de
preencher as respostas da pauta e rever a proposta técnica.

## Goal

A psicóloga que atende como pessoa física escolhe um período, baixa um arquivo com os
pagamentos já registrados no Calendia e o importa no site da Receita, em vez de digitar
recibo por recibo.

## Entenda o assunto

| | Pergunta que responde | Para quem vai |
|---|---|---|
| Receita Saúde | "Este paciente me pagou quanto, e quando?" | Receita Federal e paciente |
| Carnê-leão | "Quanto imposto devo sobre o que ganhei no mês?" | Receita Federal |
| NFS-e | "Que serviço eu prestei?" | Prefeitura (ISS) e quem contratou |

Itens com **[contador]** não vieram de fonte oficial: confirmar com um contador antes de
virar texto para as psicólogas.

### Como elas podem trabalhar

- **Pessoa física (CPF):** recebe direto do paciente. Usa Receita Saúde e carnê-leão. É o
  público desta task.
- **Pessoa jurídica (CNPJ):** emite NFS-e e paga imposto pela empresa. Sobre essa renda não
  usa Receita Saúde nem carnê-leão. Psicóloga não pode ser MEI. **[contador]**
- **As duas formas:** por exemplo, particular no CPF e convênio no CNPJ. **[contador]**

### Carnê-leão

Quem recebe de pessoas físicas não tem patrão que desconte o imposto, então calcula todo mês:
soma o que recebeu, subtrai as despesas do consultório (o **livro-caixa**) e outras deduções,
como o INSS. Se houver imposto, paga um DARF até o último dia útil do mês seguinte. Conforme a
renda, pode não haver nada a pagar. Os valores entram depois na declaração anual. **[contador]**

### Receita Saúde

Recibo digital oficial, obrigatório desde 01/01/2025 para psicólogas que atendem como pessoa
física. Regras do manual oficial:

- Um recibo por **pagamento**, não por sessão, emitido na data do pagamento.
- Emissão atrasada é aceita até o último dia de fevereiro do ano seguinte (pagamentos de
  2026: 28/02/2027).
- Recibo com erro pode ser cancelado em até 10 dias da emissão.
- Não emitir, ou emitir com erro, sujeita a multa de R$ 100 por mês ou fração.
- O recibo fica disponível na declaração pré-preenchida do paciente e já entra como
  rendimento no carnê-leão dela.
- Exige conta gov.br prata ou ouro, registro ativo no CRP e cadastro no Carnê-Leão Web, que é
  renovado a cada ano.
- Ela pode autorizar outra pessoa a emitir, por procuração eletrônica no e-CAC.

### NFS-e

Nota fiscal de serviço, ligada ao ISS municipal. Para a autônoma, as fontes encontradas
divergem sobre a obrigação e nenhuma é oficial. Emitir nota **não** dispensa a pessoa física do
Receita Saúde (manual, pergunta 18).

## Pauta da reunião

O repositório é público: anotar as respostas resumidas, sem nome nem dado de ninguém.

1. Você atende no CPF, no CNPJ ou nos dois?
   - Resposta:
2. Quem faz seu carnê-leão: você ou um contador?
   - Resposta:
3. Você emite o Receita Saúde a cada pagamento ou junta tudo? Quanto tempo leva?
   - Resposta:
4. Você tem o CPF de todos os pacientes e de quem paga por eles?
   - Resposta:
5. Você anota as despesas do consultório? Onde?
   - Resposta:
6. Alguém já pediu nota fiscal? Quem?
   - Resposta:
7. Baixar um arquivo no Calendia e importar no site da Receita ajudaria?
   - Resposta:
8. Quem toparia testar com a própria conta gov.br?
   - Resposta:

### O que as respostas decidem

| Se a maioria disser… | Então |
|---|---|
| Atendo no CNPJ | Esta task perde força; pesquisar a NFS-e |
| O contador faz tudo | O arquivo precisa servir ao contador; ouvir um antes |
| Não tenho os CPFs | Começar por completar o cadastro |
| Não anoto despesas | Adiar a entrega 2 |
| Ninguém quer testar | Não abrir para todas: falta validar no site da Receita |

### O que prometer e o que não prometer

- Prometer: o Calendia organiza os pagamentos e prepara o arquivo; ela confere e importa.
- Não prometer: cálculo do imposto, geração do DARF, decisão sobre o que é dedutível ou
  substituição do contador.

## Context

Relevant files:

- `apps/api/src/services/billing.service.ts` — `payment` (valor, data, forma) e cobranças.
- `apps/api/src/services/financial.service.ts` — despesas, com categoria em texto livre.
- `apps/web/src/features/pacientes/components/patient-billing.tsx` — `payerOf` decide quem
  paga; o pagador "outro" não tem CPF.
- `apps/web/src/components/billing/receipt.ts` — recibo impresso, que não é o Receita Saúde.
- `apps/web/src/features/financeiro/components/export-button.tsx` — download de CSV.

## O que a Receita aceita

Fontes oficiais, lidas em 24/12/2026. Reler antes de implementar:

- [Formato do arquivo](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao/manual/formato-arquivo)
- [Manual do Carnê-Leão](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao/manual/manual)
- [Modelos em zip](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/escrituracao-do-carne-leao/escrituracao-carne-leao.zip)
- [Códigos de despesa](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao/manual/pagamentos-plano)
- [Manual do Receita Saúde 2.1](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/orientacao-tributaria/receita-saude-2.1.pdf)

O manual não cita API; o caminho em lote é importar um CSV no Carnê-Leão Web (e-CAC).

- Separador `;`, até 1.000 linhas, recibos de um só ano por arquivo. Os modelos vêm em
  ISO-8859-1, CRLF, sem cabeçalho e sem aspas.
- Recibo, 16 campos:
  `DD/MM/AAAA;R01.001.001;255;150,00;;descrição;PF;cpfPagador;cpfBeneficiario;;;;;S;cpfProfissional;registro`.
  O registro pode ir vazio se ela só tem um ativo.
- Despesa: `DD/MM/AAAA;P10.01.00002;1200,00;histórico`.
- O recibo importado já lança o rendimento. Não gerar também arquivo de rendimentos.
- Reimportar duplica os lançamentos. Linhas com erro são puladas e o resto entra.
- "Analisar Arquivo" confere sem emitir. "Desfazer", no Histórico da Escrituração, cancela os
  recibos do lote.

## Proposta técnica

Hipótese a rever depois da reunião. Preferência inicial do mantenedor: recibos e despesas, ela
confirma a importação, flag desligada e validação com 1 ou 2 psicólogas. NFS-e fora.

### Entrega 1: recibos

- Tabela `fiscal_batch` (tipo, ano, `pending | confirmed`, quantidade, total) e
  `payment.fiscal_batch_id`. Flag `carne_leao`, desligada.
- `patient.responsavel_financeiro_cpf`, cifrado, pelo CQRS e no `db:reencrypt`.
- `lib/cpf.ts` valida os dígitos verificadores; hoje só se confere o tamanho.
- `lib/carne-leao-file.ts` isola o leiaute em funções puras e remove `;`, aspas, quebras de
  linha e caracteres fora do ISO-8859-1.
- `fiscal.service.ts` e `routes/fiscal.ts`: listar prontos e pendentes, criar lote em transação
  (`for update`), confirmar com as linhas recusadas, descartar lote pendente e liberar item
  cancelado na Receita.
- `billing.undoPayment` recusa pagamento que está em lote.
- Descrição só com "Atendimento psicológico" e as datas das sessões.
- Tela `/financeiro/carne-leao`: período, pendências com atalho para o cadastro, download,
  passo a passo do e-CAC e histórico de lotes. Mostra quantas receitas lançadas à mão ficam
  fora, porque só `payment` vira recibo.

### Entrega 2: despesas do livro-caixa

- `financial_transaction.livro_caixa_code`, com os 14 códigos dedutíveis (`P10.01.00001` a
  `P10.01.00014`), e `fiscal_batch_id`.
- Ela classifica cada despesa; só as classificadas e pagas entram.
- `financial.update/delete` recusa mudar despesa que está em lote.

### Constraints

- Toda leitura e escrita filtra pelo `psychologistId` da sessão.
- Datas pelo dia de São Paulo; despesa importada por CSV à meia-noite UTC usa o dia UTC.
- Nome do paciente e dado clínico não entram no arquivo.
- Textos nos três idiomas; o conteúdo do arquivo é sempre em português.
- Lotes entram em "Exportar meus dados".

### Acceptance Criteria

- A linha do recibo bate campo a campo com o modelo oficial.
- Um pagamento nunca fica em dois lotes, inclusive em chamadas simultâneas.
- Uma psicóloga não vê nem altera lote de outra.
- Antes de abrir para todas, uma psicóloga passa o arquivo em "Analisar Arquivo" e depois
  importa um lote pequeno, com a própria conta gov.br.

### Riscos

- O leiaute da Receita pode mudar.
- Sem CPF do paciente ou do pagador não há recibo em lote.
- Apagar o paciente apaga os pagamentos no Calendia, mas não o recibo na Receita.
- O CSV de recibos gerados que a Receita devolve não tem formato documentado nas páginas lidas.

### NFS-e, se a reunião mostrar demanda

Existe API nacional, com conexão por certificado digital. Falta confirmar em fonte oficial a
obrigação da autônoma, o certificado aceito para CPF e a adesão de cada município.

## Suggested Verification

```bash
bun run test:api
bun run test:integration
bun run test:web
bun run test:e2e
bun run --filter @psy-manager/web lint
bun run build:web
```
