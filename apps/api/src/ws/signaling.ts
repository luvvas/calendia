import type { WebSocket } from "ws";
import { videoSessionService } from "../services/video-session.service";
import { consumeAuthToken, getOrCreateRoom, getRoom, pruneRoom } from "./rooms";

type JoinPsychologist = { type: "join"; role: "psychologist"; wsAuthToken: string };
type JoinPatient = { type: "join"; role: "patient"; token: string };
type RelayMsg = { type: "offer" | "answer" | "ice" | "bye" | "ping"; [key: string]: unknown };
type InboundMsg = JoinPsychologist | JoinPatient | RelayMsg;

function send(ws: WebSocket, data: object): void {
    if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(data));
    }
}

function replaceStale(previous: WebSocket | undefined, next: WebSocket): void {
    if (previous && previous !== next) previous.terminate();
}

export function handleSignaling(ws: WebSocket, sessionId: string): void {
    ws.on("message", async (raw) => {
        let msg: InboundMsg;
        try {
            msg = JSON.parse(raw.toString()) as InboundMsg;
        } catch {
            ws.close(1003, "Invalid JSON");
            return;
        }

        if (msg.type === "join") {
            if (msg.role === "psychologist") {
                if (!consumeAuthToken(sessionId, msg.wsAuthToken)) {
                    ws.close(1008, "Unauthorized");
                    return;
                }
                const room = getOrCreateRoom(sessionId);
                replaceStale(room.psychologist, ws);
                room.psychologist = ws;
                if (room.patient) {
                    send(ws, { type: "ready" });
                    send(room.patient, { type: "ready" });
                }
                return;
            }

            if (msg.role === "patient") {
                if (!(await videoSessionService.canPatientJoin(sessionId, msg.token))) {
                    ws.close(1008, "Unauthorized");
                    return;
                }

                const room = getOrCreateRoom(sessionId);
                replaceStale(room.patient, ws);
                room.patient = ws;
                if (room.psychologist) {
                    send(room.psychologist, { type: "ready" });
                    send(ws, { type: "ready" });
                }
                return;
            }
        }

        const room = getRoom(sessionId);
        if (!room) return;

        const isPsychologist = room.psychologist === ws;
        const isPatient = room.patient === ws;
        const peer = isPsychologist ? room.patient : isPatient ? room.psychologist : undefined;
        if (!peer) return;

        if (msg.type === "offer" || msg.type === "answer" || msg.type === "ice") {
            send(peer, msg);
        } else if (msg.type === "bye") {
            send(peer, { type: "bye" });
        }
    });

    ws.on("close", () => {
        const room = getRoom(sessionId);
        if (!room) return;

        let peer: WebSocket | undefined;
        if (room.psychologist === ws) {
            room.psychologist = undefined;
            peer = room.patient;
        } else if (room.patient === ws) {
            room.patient = undefined;
            peer = room.psychologist;
        }

        if (peer) {
            send(peer, { type: "peer_left" });
        }

        pruneRoom(sessionId);
    });
}
