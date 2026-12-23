import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FlowerHead } from "./meadow";

type ObjectProps = { className?: string };

function Drawing({ width, height, className, children }: ObjectProps & { width: number; height: number; children: ReactNode }) {
    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
            className={cn("pointer-events-none block w-auto shrink-0", className)}
        >
            {children}
        </svg>
    );
}

export function Armchair({ className }: ObjectProps) {
    return (
        <Drawing width={220} height={190} className={className}>
            <path d="M48 160 L40 190 M172 160 L180 190" className="stroke-brand-core" strokeWidth={8} strokeLinecap="round" />
            <rect x={42} y={8} width={136} height={140} rx={40} className="fill-(--decor)" />
            <path d="M84 24 V96 M110 20 V96 M136 24 V96" className="stroke-brand-core/20" strokeWidth={2.5} strokeLinecap="round" />
            <rect x={40} y={104} width={140} height={60} rx={14} className="fill-(--decor)" />
            <rect x={50} y={98} width={120} height={30} rx={13} className="fill-(--decor-soft)" />
            <rect x={14} y={76} width={42} height={90} rx={20} className="fill-(--decor)" />
            <rect x={164} y={76} width={42} height={90} rx={20} className="fill-(--decor)" />
            <path d="M56 98 V150 M164 98 V150" className="stroke-brand-core/25" strokeWidth={2.5} strokeLinecap="round" />
            <g transform="rotate(-10 92 78)">
                <rect x={66} y={54} width={50} height={48} rx={11} className="fill-brand-leaf" />
                <path d="M78 68 H104 M78 78 H104 M78 88 H104" className="stroke-card/60" strokeWidth={2.5} strokeLinecap="round" />
            </g>
        </Drawing>
    );
}

export function FloorLamp({ className, light }: ObjectProps & { light?: "on" | "off" }) {
    return (
        <Drawing width={110} height={270} className={cn(light === "on" && "overflow-visible", className)}>
            {light === "on" && <path d="M6 82 H104 L150 270 H-40Z" className="fill-brand-petal-light/25" />}
            <path d="M55 78 V262" className="stroke-brand-core" strokeWidth={5} />
            <path d="M26 270 Q28 256 55 256 Q82 256 84 270Z" className="fill-brand-core" />
            <path d="M32 6 H78 L104 82 H6Z" className={light === "off" ? "fill-brand-watermark" : "fill-(--decor-soft)"} />
            <path d="M11 68 H99 L104 82 H6Z" className="fill-(--decor)" />
            <path d="M76 82 V112" className="stroke-brand-core" strokeWidth={2} />
            <circle cx={76} cy={115} r={4} className="fill-(--decor)" />
        </Drawing>
    );
}

const PLANT_LEAVES = [
    { angle: -58, length: 92, width: 17 },
    { angle: 58, length: 88, width: 17 },
    { angle: -32, length: 122, width: 20 },
    { angle: 34, length: 116, width: 20 },
    { angle: -8, length: 140, width: 21 },
    { angle: 13, length: 104, width: 18 },
];

export function PottedPlant({ className }: ObjectProps) {
    return (
        <Drawing width={200} height={230} className={className}>
            {PLANT_LEAVES.map(({ angle, length, width }) => (
                <g key={angle} transform={`translate(100 160) rotate(${angle})`}>
                    <path
                        d={`M0 0 C${-width * 1.5} ${-length * 0.4} ${-width} ${-length * 0.85} 0 ${-length} C${width} ${-length * 0.85} ${width * 1.5} ${-length * 0.4} 0 0Z`}
                        className="fill-brand-leaf stroke-(--decor-ground)"
                        strokeWidth={2}
                    />
                    <path d={`M0 0 V${-length * 0.82}`} className="stroke-card/50" strokeWidth={2} strokeLinecap="round" />
                </g>
            ))}
            <path d="M64 160 H136 L127 222 H73Z" className="fill-(--decor)" />
            <rect x={56} y={220} width={88} height={10} rx={4} className="fill-brand-core" />
            <rect x={58} y={152} width={84} height={18} rx={5} className="fill-(--decor-soft)" />
        </Drawing>
    );
}

const VINES = [
    { x: 40, length: 74, bend: -10 },
    { x: 60, length: 108, bend: 5 },
    { x: 82, length: 62, bend: 11 },
];

export function HangingPlant({ className }: ObjectProps) {
    return (
        <Drawing width={120} height={250} className={className}>
            <path d="M60 0 V44 L32 100 M60 44 L88 100" fill="none" className="stroke-brand-core" strokeWidth={2.5} />
            {VINES.map(({ x, length, bend }) => (
                <g key={x}>
                    <path d={`M${x} 118 q${bend * 2} ${length * 0.5} ${bend} ${length}`} fill="none" className="stroke-brand-leaf" strokeWidth={3} strokeLinecap="round" />
                    {[0.3, 0.52, 0.74, 0.96].map((at, index) => {
                        const side = index % 2 === 0 ? 1 : -1;
                        const cx = x + 4 * bend * at * (1 - at) + bend * at * at + side * 8;
                        const cy = 118 + length * at;
                        return <ellipse key={at} cx={cx} cy={cy} rx={9} ry={5.5} transform={`rotate(${side * 32} ${cx} ${cy})`} className="fill-brand-leaf" />;
                    })}
                </g>
            ))}
            <g className="fill-brand-leaf">
                <ellipse cx={42} cy={86} rx={11} ry={20} transform="rotate(-34 42 86)" />
                <ellipse cx={78} cy={86} rx={11} ry={20} transform="rotate(34 78 86)" />
                <ellipse cx={60} cy={80} rx={11} ry={22} />
            </g>
            <path d="M26 98 H94 Q92 142 60 142 Q28 142 26 98Z" className="fill-(--decor)" />
            <path d="M28 110 H92" className="stroke-(--decor-soft)" strokeWidth={5} />
        </Drawing>
    );
}

export function PendantLamp({ className }: ObjectProps) {
    return (
        <Drawing width={120} height={190} className={className}>
            <path d="M60 0 V110" className="stroke-brand-core" strokeWidth={3} />
            <circle cx={60} cy={170} r={13} className="fill-brand-petal-light" />
            <rect x={51} y={102} width={18} height={14} rx={4} className="fill-brand-core" />
            <path d="M8 170 Q10 114 60 114 Q110 114 112 170Z" className="fill-(--decor)" />
            <path d="M8 170 L10 158 H110 L112 170Z" className="fill-(--decor-soft)" />
        </Drawing>
    );
}

export function BooksAndTea({ className }: ObjectProps) {
    return (
        <Drawing width={190} height={150} className={className}>
            <rect x={8} y={124} width={168} height={26} rx={5} className="fill-(--decor)" />
            <path d="M28 124 V150 M38 124 V150" className="stroke-(--decor-soft)" strokeWidth={3} />
            <rect x={22} y={100} width={150} height={24} rx={5} className="fill-brand-leaf" />
            <path d="M120 112 H158" className="stroke-card/70" strokeWidth={3} strokeLinecap="round" />
            <rect x={14} y={78} width={138} height={22} rx={5} className="fill-brand-petal-light" />
            <path d="M32 78 V100" className="stroke-brand-core/50" strokeWidth={3} />
            <path d="M112 46 H122 Q136 46 136 57 Q136 68 118 68" fill="none" className="stroke-(--decor-mug)" strokeWidth={6} />
            <path d="M58 38 H114 V58 Q114 78 94 78 H78 Q58 78 58 58Z" className="fill-(--decor-mug)" />
            <path d="M58 48 H114" className="stroke-brand-petal" strokeWidth={4} />
            <path d="M76 28 q-6 -8 0 -14 q6 -6 0 -12 M96 28 q-6 -8 0 -14 q6 -6 0 -12" fill="none" className="stroke-(--decor) opacity-50" strokeWidth={3} strokeLinecap="round" />
        </Drawing>
    );
}

function Vase() {
    return (
        <g>
            <path d="M58 96 Q54 72 46 54 M62 96 Q64 66 72 40 M66 96 Q78 80 94 68" fill="none" className="stroke-brand-leaf" strokeWidth={3} strokeLinecap="round" />
            <FlowerHead x={45} y={54} tilt={-16} scale={0.52} />
            <FlowerHead x={95} y={68} tilt={24} scale={0.42} />
            <FlowerHead x={72} y={38} tilt={6} scale={0.62} />
            <path d="M52 92 H74 Q72 104 82 116 Q92 146 63 146 Q34 146 44 116 Q54 104 52 92Z" className="fill-(--decor)" />
        </g>
    );
}

export function CalendulaVase({ className }: ObjectProps) {
    return (
        <Drawing width={120} height={150} className={className}>
            <Vase />
        </Drawing>
    );
}

export function SideTable({ className }: ObjectProps) {
    return (
        <Drawing width={180} height={230} className={className}>
            <path d="M56 156 L40 230 M124 156 L140 230 M90 156 V212" className="stroke-brand-core" strokeWidth={6} strokeLinecap="round" />
            <rect x={14} y={146} width={152} height={13} rx={6} className="fill-brand-core" />
            <Vase />
            <path d="M112 112 Q116 92 126 98 Q138 84 142 112Z" className="fill-(--decor-mug)" />
            <rect x={102} y={110} width={52} height={36} rx={6} className="fill-(--decor-soft)" />
            <path d="M114 110 H142" className="stroke-brand-core/50" strokeWidth={4} strokeLinecap="round" />
        </Drawing>
    );
}

export function PictureFrames({ className }: ObjectProps) {
    return (
        <Drawing width={170} height={210} className={className}>
            <rect x={5} y={25} width={92} height={118} rx={4} className="fill-card stroke-brand-core" strokeWidth={6} />
            <path d="M51 122 Q50 94 51 78" fill="none" className="stroke-brand-leaf" strokeWidth={3} strokeLinecap="round" />
            <path d="M51 108 q-20 -2 -24 -18 q20 0 24 18Z M51 102 q18 -2 21 -16 q-18 0 -21 16Z" className="fill-brand-leaf" />
            <FlowerHead x={51} y={74} tilt={0} scale={0.68} />
            <rect x={111} y={5} width={54} height={66} rx={4} className="fill-highlight stroke-brand-core" strokeWidth={5} />
            <path d="M121 60 V44 a17 17 0 0 1 34 0 V60Z" className="fill-brand-petal" />
            <path d="M130 60 V46 a8 8 0 0 1 16 0 V60Z" className="fill-brand-petal-light" />
            <rect x={111} y={87} width={54} height={74} rx={4} className="fill-card stroke-brand-core" strokeWidth={5} />
            <circle cx={138} cy={112} r={11} className="fill-brand-petal-light" />
            <path d="M114 142 Q128 122 141 136 Q152 126 162 138 V158 H114Z" className="fill-brand-leaf" />
        </Drawing>
    );
}

export function DeskCalendar({ className }: ObjectProps) {
    return (
        <Drawing width={170} height={150} className={className}>
            <path d="M22 18 H148 L164 150 H6Z" className="fill-brand-core" />
            <rect x={20} y={14} width={130} height={118} rx={8} className="fill-card" />
            <path d="M28 14 H142 Q150 14 150 22 V44 H20 V22 Q20 14 28 14Z" className="fill-brand-petal" />
            <path d="M48 6 V24 M74 6 V24 M98 6 V24 M122 6 V24" className="stroke-brand-core" strokeWidth={5} strokeLinecap="round" />
            {[0, 1, 2].flatMap((row) =>
                [0, 1, 2, 3, 4].map((column) => (
                    <rect
                        key={`${row}-${column}`}
                        x={32 + column * 22}
                        y={56 + row * 24}
                        width={16}
                        height={16}
                        rx={4}
                        className={row === 1 && column === 2 ? "fill-primary" : (row + column) % 4 === 0 ? "fill-brand-leaf" : "fill-secondary"}
                    />
                )),
            )}
        </Drawing>
    );
}

export function WallClock({ className }: ObjectProps) {
    return (
        <Drawing width={110} height={110} className={className}>
            <circle cx={55} cy={55} r={49} className="fill-card stroke-brand-core" strokeWidth={7} />
            <path d="M55 17 V24 M55 86 V93 M17 55 H24 M86 55 H93" className="stroke-brand-petal" strokeWidth={4} strokeLinecap="round" />
            <path d="M55 55 V30 M55 55 L73 65" className="stroke-foreground" strokeWidth={5} strokeLinecap="round" />
            <circle cx={55} cy={55} r={5} className="fill-brand-petal" />
        </Drawing>
    );
}

export function CoinJar({ className }: ObjectProps) {
    return (
        <Drawing width={170} height={150} className={className}>
            <rect x={34} y={30} width={84} height={120} rx={20} className="fill-(--decor-mug)" />
            <path d="M34 92 H118 V130 Q118 150 98 150 H54 Q34 150 34 130Z" className="fill-brand-petal-light" />
            <g className="fill-brand-petal stroke-brand-petal-light" strokeWidth={3}>
                <circle cx={54} cy={96} r={13} />
                <circle cx={78} cy={90} r={13} />
                <circle cx={100} cy={98} r={13} />
                <circle cx={64} cy={118} r={13} />
                <circle cx={90} cy={120} r={13} />
            </g>
            <path d="M46 48 V122" className="stroke-card/70" strokeWidth={5} strokeLinecap="round" />
            <rect x={30} y={18} width={92} height={18} rx={6} className="fill-(--decor)" />
            <path d="M62 27 H90" className="stroke-brand-core/60" strokeWidth={5} strokeLinecap="round" />
            <g className="fill-brand-petal stroke-brand-petal-light" strokeWidth={3}>
                <rect x={126} y={138} width={38} height={11} rx={5} />
                <rect x={130} y={127} width={38} height={11} rx={5} />
                <rect x={125} y={116} width={38} height={11} rx={5} />
            </g>
        </Drawing>
    );
}

export function PaperFolder({ className }: ObjectProps) {
    return (
        <Drawing width={180} height={150} className={className}>
            <path d="M16 42 Q16 32 26 32 H68 L82 48 H154 Q164 48 164 58 V140 Q164 150 154 150 H26 Q16 150 16 140Z" className="fill-brand-core" />
            <g transform="rotate(-6 70 70)">
                <rect x={36} y={10} width={76} height={100} rx={5} className="fill-(--decor-mug)" />
                <path d="M48 28 H92 M48 42 H100 M48 56 H84" className="stroke-brand-leaf" strokeWidth={5} strokeLinecap="round" />
            </g>
            <g transform="rotate(7 116 70)">
                <rect x={82} y={18} width={70} height={92} rx={5} className="fill-card stroke-(--decor-mug)" strokeWidth={3} />
                <path d="M94 36 H136 M94 50 H140" className="stroke-brand-watermark" strokeWidth={5} strokeLinecap="round" />
            </g>
            <path d="M8 76 Q7 66 17 66 H163 Q173 66 172 76 L164 140 Q163 150 153 150 H27 Q17 150 16 140Z" className="fill-(--decor)" />
            <rect x={66} y={92} width={48} height={24} rx={5} className="fill-(--decor-soft)" />
        </Drawing>
    );
}

export function OfficeDoor({ className }: ObjectProps) {
    return (
        <Drawing width={170} height={180} className={className}>
            <path d="M34 180 V16 Q34 6 44 6 H112 Q122 6 122 16 V180Z" className="fill-brand-core" />
            <path d="M43 180 V20 Q43 15 48 15 H108 Q113 15 113 20 V180Z" className="fill-(--decor)" />
            <rect x={54} y={28} width={48} height={52} rx={6} className="fill-(--decor-soft)" />
            <path d="M78 28 V80 M54 54 H102" className="stroke-brand-core/50" strokeWidth={3} />
            <rect x={54} y={112} width={48} height={52} rx={6} className="fill-brand-core/15" />
            <circle cx={104} cy={100} r={5} className="fill-brand-petal-light" />
            <rect x={60} y={88} width={34} height={14} rx={3} className="fill-(--decor-mug)" />
            <rect x={22} y={174} width={112} height={6} rx={3} className="fill-brand-leaf" />
            <path d="M150 146 Q132 130 138 108 Q152 122 150 146 Q152 118 166 112 Q168 134 150 146Z" className="fill-brand-leaf" />
            <path d="M138 146 H164 L160 180 H142Z" className="fill-brand-petal" />
        </Drawing>
    );
}
