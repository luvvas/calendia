# Task: Videochamada — compartilhar a tela com clareza e enquadramento no celular

Status: done — PR #90 (18/12/2026); testada em produção em 22/12/2026.

## Goal

Três problemas que apareceram no teste em produção (18/12/2026):

1. A lista do navegador para escolher o que compartilhar é difícil de entender
   (no Linux, principalmente).
2. A psicóloga compartilha e não tem nenhum sinal de que está compartilhando quando
   vai para a janela do material.
3. Com o paciente no celular em pé, o vídeo deitado da psicóloga é cortado e ela não
   sabe onde se posicionar.

## Context

Relevant files:

- `apps/web/src/features/consulta/components/consulta-room.tsx`
- `apps/web/src/features/consulta/components/self-view.tsx`
- `apps/web/src/features/consulta/hooks/use-webrtc-call.ts`
- `apps/web/src/features/consulta/lib/call-protocol.ts`

Existing behavior:

- Antes do seletor há um aviso de sigilo só em texto; depois vem a lista do
  navegador (uma página não pode desenhar a própria lista de janelas, como o
  Discord, que é um app instalado).
- Durante o compartilhamento, o único sinal é uma etiqueta no topo da chamada.
- O vídeo grande usa `object-cover`: num celular em pé, sobra só a faixa central da
  câmera da psicóloga.

## Decisões (18/12/2026)

- Uma tela nossa antes do seletor, com "Uma janela" (recomendado) e "Tela inteira",
  no lugar do aviso em texto. O navegador continua mostrando a lista depois.
- Sinal de compartilhamento: janela flutuante sempre por cima (Document
  Picture-in-Picture, Chrome/Edge no computador) com o vídeo do paciente e "Parar",
  mais um preview "o que o paciente está vendo" dentro da chamada.
- Enquadramento: moldura na própria câmera mostrando a área que o outro lado vê, e
  um botão para alternar entre ver a imagem inteira e preencher a tela.

## Requirements

- Os cartões de escolha passam `displaySurface` ("window" ou "monitor") para o
  seletor já abrir na aba certa. A aba do navegador continua recusada.
- Onde houver `CaptureController.setFocusBehavior`, a Calendia continua em foco
  depois da escolha, para a psicóloga ver o preview e abrir a janela flutuante.
- A janela flutuante abre sozinha se o navegador ainda considerar o clique recente,
  e por um botão no preview nos outros casos. Ela fecha quando o compartilhamento
  para ou a chamada termina.
- Cada lado manda, pelo canal de dados, o formato da área onde mostra o vídeo do
  outro e se está cortando (`{t:"view"}`). Quem recebe desenha a moldura na própria
  miniatura, só quando o corte é relevante.
- Nada disso passa pelo servidor.

## Constraints

- Keep user-facing text in pt-BR.
- Follow existing patterns in nearby files.
- Sem dependências novas.

## Acceptance Criteria

- O e2e cobre: tela de escolha, preview do compartilhamento, moldura na câmera da
  psicóloga com o paciente num viewport de celular e o botão de imagem inteira.
- A janela flutuante é conferida à mão no Chrome (o Playwright headless não tem
  Document Picture-in-Picture).

## Suggested Verification

```bash
bun run test:web
bun run build:web
bun run --filter @psy-manager/e2e test -- tests/teleconsulta.spec.ts
```

## Follow-ups

- Conferir à mão a janela flutuante no Chrome do computador: nem o Chromium do
  Playwright nem a máquina de desenvolvimento têm Document Picture-in-Picture.
- No Firefox não há janela flutuante (fica só o preview), e a sugestão de
  `displaySurface` é ignorada.
