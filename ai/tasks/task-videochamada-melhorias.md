# Task: Videochamada mais completa (câmera móvel, chat e quadro)

Status: review

## Goal

Deixar a videochamada da consulta confortável para uma sessão inteira. Uma
psicóloga do beta usou e achou "crua". O pedido, por prioridade:

1. **Câmera própria móvel e redimensionável:** arrastar a miniatura do próprio
   vídeo para qualquer canto e mudar o tamanho dela, como no Google Meet.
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
  - redimensionar puxando o canto da miniatura (com limites mínimo e máximo e a
    proporção mantida), mais um atalho de tamanhos (pequeno, médio, grande). O
    tamanho também fica salvo;
  - dá para minimizar a própria câmera;
  - opção de layout lado a lado (dois vídeos do mesmo tamanho), útil em sessões
    com crianças ou casais.
- **Chat:**
  - mensagens por `RTCDataChannel` na conexão que já existe. Assim não passam pelo
    servidor e **não são gravadas em lugar nenhum**;
  - painel lateral no desktop e folha de baixo para cima no celular, com aviso de
    mensagem nova quando o painel está fechado;
  - links clicáveis, mostrados como texto, sem HTML;
  - ao encerrar, o histórico some. Mostrar isso no painel ("as mensagens não são
    salvas");
  - decidido (18/12/2026): o chat **não** vai para o prontuário.
- **Quadro (fase 2, depois do chat):**
  - a psicóloga abre um quadro sobre a área do vídeo e desenha (caneta, cores
    básicas, borracha, limpar);
  - os traços vão pelo mesmo `RTCDataChannel` (pontos normalizados de 0 a 1,
    independentes do tamanho da tela);
  - o paciente só vê, em tempo real: decidido (18/12/2026) que ele não desenha;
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

- Enviar arquivos pelo chat: decidido (18/12/2026) que **por enquanto não**.

## Compartilhar a tela (decidido em 18/12/2026: entra)

Decisão: **só a psicóloga compartilha** (o paciente não tem o botão). Ela escolhe
**uma janela ou a tela inteira**. A aba do navegador
fica de fora. Ao escolher a tela inteira, mostrar antes o aviso de sigilo abaixo.
Como nem todo navegador deixa esconder a opção "aba", conferir depois de escolher:
se `track.getSettings().displaySurface === "browser"`, parar a faixa e explicar
("escolha uma janela ou a tela inteira"). No Chrome, pedir com
`selfBrowserSurface: "exclude"` para a própria Calendia não aparecer na lista.


Dificuldade baixa a média, e reaproveita o que já existe:

- O navegador oferece `navigator.mediaDevices.getDisplayMedia()`: abre o seletor do
  sistema (tela inteira, janela ou aba) e devolve um `MediaStream` como o da câmera.
- O caminho mais simples é trocar a faixa de vídeo que já está sendo enviada:
  `sender.replaceTrack(trilhaDaTela)` no `RTCRtpSender` da câmera. Isso **não pede
  renegociação** (nada de nova offer/answer), e a troca de câmera já usa o mesmo
  mecanismo. Ao parar (`track.onended`, quando a pessoa clica em "Parar de
  compartilhar" no navegador), volta-se a faixa da câmera.
- A alternativa, mostrar tela **e** câmera ao mesmo tempo, adiciona uma segunda
  faixa (`addTrack`) e exige renegociação. Fica para depois, se fizer falta.
- Limites: **no celular os navegadores não permitem compartilhar a tela**. O botão
  só aparece no computador (`"getDisplayMedia" in navigator.mediaDevices`). Para o
  caso comum (a psicóloga no computador mostrando material ao paciente no celular),
  isso basta. O som do computador não vai junto (só o Chrome no Windows envia o
  som com a tela inteira). Vídeo com som fica para depois, se fizer falta.
- Cuidado de sigilo: avisar antes de compartilhar a tela inteira (notificações e
  outros prontuários abertos ficam visíveis) e sugerir compartilhar só uma janela.
- Pela TURN da Cloudflare passa mais tráfego (tela em alta resolução). Limitar a
  resolução e a taxa de quadros (`applyConstraints`, por exemplo 1080p a 5–15 fps
  para conteúdo parado).

Ordem: depois do chat e antes do quadro. Para mostrar material, compartilhar a
tela resolve parte do que o quadro resolveria.

## Acceptance Criteria

- A miniatura local arrasta com mouse e toque, gruda nos cantos, redimensiona e
  lembra a posição e o tamanho.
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

## Follow-ups

- Teste manual pendente: chamada entre computador e celular em redes diferentes (4G),
  para exercitar o canal de dados via TURN.
- Tela e câmera ao mesmo tempo (segunda faixa, com renegociação) e som do computador
  no compartilhamento ficaram para depois.
