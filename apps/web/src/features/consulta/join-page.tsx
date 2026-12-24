import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import { trpc } from "@/lib/trpc";
import { useWebRtcCall } from "./hooks/use-webrtc-call";
import { ConsultaRoom } from "./components/consulta-room";
import { BrandScreen } from "@/components/brand/brand-screen";
import { PageLoader } from "@/components/page-loader";
import { Button } from "@/components/ui/button";
import { Video, AlertCircle } from "lucide-react";

export function JoinPage() {
    const { token } = useParams<{ token: string }>();
    const [joined, setJoined] = useState(false);

    const { data, isLoading, isFetching, error, refetch } = trpc.videoSession.validateToken.useQuery(
        { token: token! },
        { enabled: !!token }
    );

    const fetchIceServers = useCallback(async () => {
        const fresh = await refetch();
        return fresh.isError ? undefined : fresh.data?.iceServers;
    }, [refetch]);

    const {
        localStream,
        remoteStream,
        status,
        errorMessage,
        startCall,
        endCall,
        switchDevice,
        channel,
        isSharingScreen,
        screenStream,
        remoteSharingScreen,
        startScreenShare,
        stopScreenShare,
    } = useWebRtcCall({
        sessionId: data?.sessionId ?? "",
        role: "patient",
        joinToken: token!,
        iceServers: data?.iceServers,
        fetchIceServers,
    });

    const handleJoin = async () => {
        const fresh = await fetchIceServers();
        if (!fresh) return;
        setJoined(true);
        startCall(fresh);
    };

    const handleLeave = () => {
        endCall();
        setJoined(false);
    };

    if (isLoading) {
        return <PageLoader />;
    }

    if (!data || (error && !joined)) {
        const msg =
            (error as { message?: string })?.message ??
            "Este link é inválido ou expirou. Solicite um novo link ao seu psicólogo.";

        return (
            <BrandScreen scenery>
                <AlertCircle className="size-12 text-destructive" />
                <h1 className="text-xl font-semibold">Link inválido</h1>
                <p className="text-muted-foreground max-w-sm">{msg}</p>
            </BrandScreen>
        );
    }

    if (joined) {
        return (
            <ConsultaRoom
                role="patient"
                localStream={localStream}
                remoteStream={remoteStream}
                status={status}
                errorMessage={errorMessage}
                channel={channel}
                isSharingScreen={isSharingScreen}
                screenStream={screenStream}
                remoteSharingScreen={remoteSharingScreen}
                onStartScreenShare={startScreenShare}
                onStopScreenShare={stopScreenShare}
                onSwitchAudioDevice={(deviceId) => switchDevice("audioinput", deviceId)}
                onSwitchVideoDevice={(deviceId) => switchDevice("videoinput", deviceId)}
                onEndCall={handleLeave}
            />
        );
    }

    return (
        <BrandScreen scenery>
            <div className="flex flex-col items-center gap-3">
                <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
                    <Video className="size-8 text-primary" />
                </div>
                <h1 className="text-2xl font-semibold">Consulta online</h1>
                <p className="text-muted-foreground">
                    Você foi convidado para uma consulta com{" "}
                    <span className="font-medium text-foreground">{data.psychologistName}</span>.
                </p>
            </div>

            <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <p>Ao entrar, sua câmera e microfone serão ativados.</p>
                <p>Certifique-se de estar em um ambiente tranquilo e bem iluminado.</p>
            </div>

            <Button size="lg" onClick={handleJoin} disabled={isFetching} className="gap-2 px-8">
                <Video className="size-5" />
                Entrar na consulta
            </Button>
        </BrandScreen>
    );
}
