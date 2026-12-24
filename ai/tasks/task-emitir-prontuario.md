# Task: Emitir o prontuário completo do paciente

Status: review — implementada com as recomendações abaixo; resoluções conferidas em 24/12/2026.

## Goal

A psicóloga gera, em poucos cliques, o prontuário completo de um paciente num arquivo só,
para entregar quando o paciente (ou o representante legal) pedir, e a Calendia registra
quem emitiu e quando.

## Context

- Pedido que chegou de fora (17/12/2026), com o artigo de uma concorrente:
  https://hotina.app/blog/prontuario-psicologico-acesso-pacientes/.
- Conferido no texto oficial da Res. CFP 01/2009
  (https://site.cfp.org.br/wp-content/uploads/2009/04/resolucao2009_01.pdf):
  - Art. 5º, II: acesso **integral** do usuário ou representante legal às informações
    registradas no prontuário.
  - Art. 2º, V: documentos resultantes de instrumentos de avaliação psicológica ficam em
    pasta de acesso exclusivo do psicólogo.
  - Art. 4º, § 1º: guarda por no mínimo 5 anos.
  - Não fixa prazo nem formato de entrega.
- Não conferido: Código de Ética (Res. CFP 10/2005), art. 1º, alíneas f e h; o PDF oficial
  não tem o texto extraível.
- Hoje: cada registro de prontuário (`clinical_record`: texto ou PDF enviado, categoria,
  data do atendimento, rascunho/finalizado, versões por `parentRecordId`) e cada documento
  podem ser abertos e baixados um por um (`patient-timeline.tsx`,
  `apps/api/src/routes/clinical-record.ts`). Não existe emissão consolidada.
- Leitura de prontuário deve entrar no log de `task-log-de-acesso-prontuario.md`; a emissão é
  um evento desse log.

## Decisões (24/12/2026, padrão até as psicólogas usarem)

1. **Formato:** ZIP com `capa-e-indice.pdf` e os PDFs originais.
2. **O que entra:** identificação, registros finalizados e documentos ligados ao paciente.
   Rascunhos ficam fora e a tela avisa quantos são. Não há versões anteriores: nada grava
   `parentRecordId`.
3. **Material de testes:** categoria `teste_psicologico`, sempre fora. Registro assinado antes de
   a categoria existir pode ser desmarcado na hora de emitir. A capa diz que existe.
4. **Período:** tudo, com filtro opcional.
5. **Quem pediu:** paciente, representante legal ou ordem judicial, e a data do pedido.

## Follow-ups

- O formulário de Documentos não deixa escolher o paciente, então hoje quase nenhum
  documento entra na emissão; só os registros de prontuário.
- O formulário de registro não pergunta a data do atendimento: vale a data do cadastro.

## Requirements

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
