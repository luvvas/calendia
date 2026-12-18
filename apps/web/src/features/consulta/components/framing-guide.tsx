import type { FrameRect } from "../lib/framing";

interface FramingGuideProps {
    frame: FrameRect;
    label: string;
}

export function FramingGuide({ frame, label }: FramingGuideProps) {
    return (
        <div
            role="img"
            aria-label={label}
            className="pointer-events-none absolute rounded-sm border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.5)]"
            style={{
                left: `${frame.left * 100}%`,
                top: `${frame.top * 100}%`,
                width: `${frame.width * 100}%`,
                height: `${frame.height * 100}%`,
            }}
        >
            <span className="absolute inset-x-0 bottom-0.5 text-center text-[9px] font-medium leading-tight text-white drop-shadow">
                {label}
            </span>
        </div>
    );
}
