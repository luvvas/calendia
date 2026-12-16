import { useId } from "react";
import { cn } from "@/lib/utils";

const BACK_PETALS = [-66, -22, 22, 66];
const FRONT_PETALS = [-44, 0, 44];

export function CalendiaMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("shrink-0", className)}>
            <g className="fill-brand-leaf stroke-brand-leaf">
                <path d="M50 57 C50 70 50 80 50 93" fill="none" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M50 83 C41 82 33 76 30 67 C40 67 47 73 50 81Z" stroke="none" />
                <path d="M50 75 C58 73 65 68 68 60 C59 60 53 65 50 72Z" stroke="none" />
            </g>
            <g className="fill-brand-petal-light">
                {BACK_PETALS.map((angle) => (
                    <ellipse key={angle} cx="50" cy="28" rx="9" ry="18" transform={`rotate(${angle} 50 50)`} />
                ))}
            </g>
            <g className="fill-brand-petal">
                {FRONT_PETALS.map((angle) => (
                    <ellipse key={angle} cx="50" cy="31" rx="8.6" ry="15" transform={`rotate(${angle} 50 50)`} />
                ))}
            </g>
            <path d="M32 49 Q50 52 68 49 Q66 61 50 61 Q34 61 32 49Z" className="fill-brand-core" />
        </svg>
    );
}

const STEM_PATH = "M50 57 C50 70 50 80 50 93";
const LEAF_PATHS = ["M50 83 C41 82 33 76 30 67 C40 67 47 73 50 81Z", "M50 75 C58 73 65 68 68 60 C59 60 53 65 50 72Z"];
const CUP_PATH = "M32 49 Q50 52 68 49 Q66 61 50 61 Q34 61 32 49Z";

function MarkShapes({ stemWidth }: { stemWidth: number }) {
    return (
        <>
            <path d={STEM_PATH} fill="none" strokeWidth={stemWidth} strokeLinecap="round" />
            {LEAF_PATHS.map((d) => (
                <path key={d} d={d} />
            ))}
            {BACK_PETALS.map((angle) => (
                <ellipse key={`b${angle}`} cx="50" cy="28" rx="9" ry="18" transform={`rotate(${angle} 50 50)`} />
            ))}
            {FRONT_PETALS.map((angle) => (
                <ellipse key={`f${angle}`} cx="50" cy="31" rx="8.6" ry="15" transform={`rotate(${angle} 50 50)`} />
            ))}
            <path d={CUP_PATH} />
            <ellipse cx="50" cy="47" rx="17" ry="7" />
        </>
    );
}

function FrontPetalShapes() {
    return (
        <>
            {FRONT_PETALS.map((angle) => (
                <ellipse key={angle} cx="50" cy="31" rx="8.6" ry="15" transform={`rotate(${angle} 50 50)`} />
            ))}
            <ellipse cx="50" cy="47" rx="17" ry="7" />
        </>
    );
}

export function CalendiaWatermark({ className, strokeWidth = 0.6 }: { className?: string; strokeWidth?: number }) {
    const maskId = useId();
    const frontMaskId = useId();
    return (
        <svg viewBox="-5 -5 110 110" aria-hidden="true" className={cn("pointer-events-none shrink-0", className)}>
            <mask id={maskId} maskUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110">
                <g fill="white" stroke="white" strokeWidth={strokeWidth * 2} strokeLinejoin="round">
                    <MarkShapes stemWidth={3.6 + strokeWidth * 2} />
                </g>
                <g fill="black" stroke="black" strokeWidth="0">
                    <MarkShapes stemWidth={3.6} />
                </g>
            </mask>
            <mask id={frontMaskId} maskUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110">
                <g fill="white" stroke="white" strokeWidth={strokeWidth} strokeLinejoin="round">
                    <FrontPetalShapes />
                </g>
                <g fill="black">
                    <FrontPetalShapes />
                    <path d={CUP_PATH} />
                </g>
            </mask>
            <g fill="currentColor" stroke="currentColor" strokeWidth="0" opacity="0.35">
                <MarkShapes stemWidth={3.6} />
            </g>
            <rect x="-5" y="-5" width="110" height="110" fill="currentColor" mask={`url(#${maskId})`} />
            <rect
                x="-5"
                y="-5"
                width="110"
                height="110"
                fill="currentColor"
                opacity="0.55"
                mask={`url(#${frontMaskId})`}
            />
            <path d="M33 50 Q50 53 67 50" fill="none" stroke="currentColor" strokeWidth={strokeWidth * 0.5} strokeLinecap="round" opacity="0.55" />
        </svg>
    );
}

export function CalendiaWordmark({ className }: { className?: string }) {
    return <span className={cn("font-brand font-semibold tracking-tight", className)}>Calendia</span>;
}
