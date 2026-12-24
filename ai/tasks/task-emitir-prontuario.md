# Task: Emitir o prontuário completo do paciente

Status: draft — validar as decisões abaixo com as psicólogas e conferir o texto oficial das
resoluções antes de virar `ready`.

## Goal

A psicóloga gera, em poucos cliques, o prontuário completo de um paciente num arquivo só,
para entregar quando o paciente (ou o representante legal) pedir, e a Calendia registra
quem emitiu e quando.

## Context

- Pedido que chegou de fora (17/12/2026), com o artigo de uma concorrente:
  https://hotina.app/blog/prontuario-psicologico-acesso-pacientes/. Pontos que o artigo
  atribui às resoluções do CFP (não conferidos no texto oficial):
  - Res. CFP 01/2009, art. 5º, II: acesso **integral** do usuário ou do representante
    legal ao que está registrado no prontuário.
  - Art. 4º: guarda por no mínimo 5 anos, pela psicóloga ou pela instituição.
  - Art. 2º: material de aplicação de testes fica em pasta exclusiva da psicóloga; o
    paciente tem direito ao resultado, não ao material.
  - Sem prazo nem formato definidos; pedido por escrito recomendado; entrega mediada é
    boa prática, não condição.
  - Código de Ética (Res. CFP 10/2005), art. 1º, alíneas f e h.
  - Textos oficiais:
    https://site.cfp.org.br/wp-content/uploads/2009/04/resolucao2009_01.pdf e
    https://site.cfp.org.br/wp-content/uploads/2005/07/resolucao2005_10.pdf
- Hoje: cada registro de prontuário (`clinical_record`: texto ou PDF enviado, categoria,
  data do atendimento, rascunho/finalizado, versões por `parentRecordId`) e cada documento
  podem ser abertos e baixados um por um (`patient-timeline.tsx`,
  `apps/api/src/routes/clinical-record.ts`). Não existe emissão consolidada.
- Leitura de prontuário deve entrar no log de `task-log-de-acesso-prontuario.md`; a emissão é
  um evento desse log.

## Decisões em aberto (recomendação entre parênteses)

1. **Formato:** um PDF único ou um ZIP? (Recomendado: ZIP com um PDF de capa e índice
   gerado pela Calendia mais os PDFs originais enviados, porque juntar PDFs de terceiros
   num só é frágil.)
2. **O que entra:** identificação do paciente, registros finalizados em ordem de data,
   documentos emitidos. Rascunhos e versões anteriores entram? (Recomendado: só
   finalizados, com a versão vigente; versões anteriores listadas no índice.)
3. **Material de testes:** como marcar o que não entra (categoria própria ou marcação por
   registro)? (Recomendado: categoria "material de teste", excluída por padrão.)
4. **Período:** tudo ou um intervalo de datas? (Recomendado: tudo, com filtro opcional.)
5. **Quem pediu:** registrar paciente, representante legal ou ordem judicial, e a data do
   pedido? (Recomendado: sim, no registro da emissão, sem anexar o pedido.)

## Requirements (a confirmar)

- Botão "Emitir prontuário" na página do paciente, só para a psicóloga dona.
- Geração no servidor, sem dado de outro paciente nem de colega de clínica.
- Capa com nome da psicóloga, CRP, paciente, período e data de emissão.
- Registro da emissão (quem, quando, paciente, quem pediu), visível para a psicóloga.

## Constraints

- PII e conteúdo clínico decriptados só durante a geração; nada fica em disco ou cache.
- Sem comentários no código. Texto em pt-BR.

## Acceptance Criteria

- O arquivo contém todos os registros finalizados do paciente e nada de outro paciente.
- Material de teste não entra por padrão.
- A emissão fica registrada.

## Suggested Verification

```bash
bun run test:api
bun run test:integration
bun run test:e2e
```
