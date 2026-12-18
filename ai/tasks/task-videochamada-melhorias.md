# Task: Videochamada mais completa (câmera móvel, chat e quadro)

Status: draft

## Goal

Deixar a videochamada da consulta confortável para uma sessão inteira. Uma
psicóloga do beta usou e achou "crua". O pedido, por prioridade:

1. **Câmera própria móvel:** arrastar a miniatura do próprio vídeo para qualquer
   canto ou posição da tela, como no Google Meet.
2. **Chat** durante a chamada.
3. **Quadro (um a mais):** a psicóloga escreve ou desenha e o paciente vê em tempo
   real.

## Context

Relevant files:

- `apps/web/src/features/consulta/components/consulta-room.tsx`: a sala. A
  miniatura local é fixa (`absolute bottom-24 right-4`, `w-36`), e o clique só
  troca qual vídeo fica grande (`swapped`). Também tem tela cheia, troca de
  microfone e câmera, link do paciente e encerrar.
- `apps/web/src/features/consulta/hooks/use-webrtc-call.ts`: um
  `RTCPeerConnection` 1:1, com sinalização por WebSocket
  (`/ws/signaling/:sessionId`). Ainda não existe nenhum `RTCDataChannel`.
- `apps/web/src/features/consulta/psychologist-page.tsx` e `join-page.tsx`: o lado
  da psicóloga (autenticado) e o do paciente (link com token).
- `apps/api/src/ws/signaling.ts` e `apps/api/src/ws/rooms.ts`: repassam só
  `join`, `offer`, `answer` e `ice`.
- `apps/api/src/routes/video-session.ts`: servidores ICE, STUN e TURN da
  Cloudflare (`CF_TURN_*`).

Existing behavior:

- Só áudio e vídeo. Não há chat, quadro, compartilhamento de tela nem gravação.
- A mídia é ponta a ponta (P2P, ou via TURN quando a rede exige). O servidor só
  sinaliza.

## Requirements

- **Câmera móvel:**
  - a miniatura local pode ser arrastada com mouse e com toque e "gruda" no canto
    mais próximo ao soltar (sem ficar em cima dos controles);
  - a posição fica salva no navegador (`localStorage`) para a próxima chamada;
  - manter a troca de vídeo grande/pequeno sem conflitar com o arrastar (por
    exemplo: tocar troca, arrastar move);
  - dá para minimizar a própria câmera.
- **Chat:**
  - mensagens por `RTCDataChannel` na conexão que já existe. Assim não passam pelo
    servidor e **não são gravadas em lugar nenhum**;
  - painel lateral no desktop e folha de baixo para cima no celular, com aviso de
    mensagem nova quando o painel está fechado;
  - links clicáveis, mostrados como texto, sem HTML;
  - ao encerrar, o histórico some. Mostrar isso no painel ("as mensagens não são
    salvas");
  - opcional, se a decisão for salvar: botão para a psicóloga copiar a conversa
    para a evolução do prontuário.
- **Quadro (fase 2, depois do chat):**
  - a psicóloga abre um quadro sobre a área do vídeo e desenha (caneta, cores
    básicas, borracha, limpar);
  - os traços vão pelo mesmo `RTCDataChannel` (pontos normalizados de 0 a 1,
    independentes do tamanho da tela);
  - o paciente vê em tempo real. Decidir se ele também desenha;
  - "Salvar imagem" baixa um PNG localmente. Nada vai para o servidor.

## Constraints

- Keep user-facing text in pt-BR.
- Follow existing patterns in nearby files.
- Do not touch unrelated modules.
- Do not read or expose `.env` secrets.
- **Sigilo:** chat e quadro não podem passar pelo servidor nem ser guardados nele.
  Se a psicóloga quiser registrar algo, ela mesma copia para o prontuário.
- Sem dependências pesadas: o arrastar e o quadro (`<canvas>`) dá para fazer à mão.
  Se uma biblioteca de quadro for considerada, justificar pelo tamanho no bundle.
- Funciona no celular do paciente: é por lá que boa parte entra.

## Open Questions (decidir com psicólogas, use `/grill-me`)

- O chat deve poder ir para o prontuário ou é melhor nunca salvar?
- O paciente também desenha no quadro, ou só vê?
- Compartilhar a tela (`getDisplayMedia`) entra junto? Para material de apoio, ele
  resolve parte do que o quadro resolveria.
- Enviar arquivos pelo chat? Isso pede mais cuidado: tamanho e o que acontece com o
  arquivo depois.

## Acceptance Criteria

- A miniatura local arrasta com mouse e toque, gruda nos cantos e lembra a posição.
- Psicóloga e paciente trocam mensagens, com aviso de mensagem nova, e nada disso
  aparece nos logs nem no banco.
- (Fase 2) O que a psicóloga desenha aparece para o paciente em menos de 1 s, nas
  proporções certas, em telas de tamanhos diferentes.
- Teste e2e com duas páginas (psicóloga e paciente) cobrindo pelo menos o chat.
- Relevant checks pass or are documented.

## Suggested Verification

```bash
bun run test:web
bun run build:web
bun run --filter @psy-manager/e2e test -- tests/teleconsulta.spec.ts
```

Teste manual: uma chamada entre um computador e um celular em redes diferentes (4G),
para exercitar o TURN.
