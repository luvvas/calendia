import { cn } from "@/lib/utils";

const WIDTH = 440;
const GROUND = 168;
const BACK_PETALS = [-66, -22, 22, 66];
const FRONT_PETALS = [-44, 0, 44];

const ring = (count: number, offset = 0) => Array.from({ length: count }, (_, index) => offset + (index * 360) / count);

const OUTER_RING = ring(12);
const MIDDLE_RING = ring(12, 15);
const INNER_RING = ring(9, 8);
const SEEDS = ring(8);

const petal = (length: number, width: number) =>
    `M0 0 C${-width * 0.7} ${-length * 0.35} ${-width} ${-length * 0.92} ${-width * 0.28} ${-length} Q0 ${-length * 0.93} ${width * 0.28} ${-length} C${width} ${-length * 0.92} ${width * 0.7} ${-length * 0.35} 0 0Z`;

type Bloom = { x: number; height: number; bend: number; size: number; tilt: number; view: "open" | "side" | "bud"; leaves: number[] };

const BACK_BLOOMS: Bloom[] = [
    { x: 62, height: 116, bend: -8, size: 0.5, tilt: -14, view: "side", leaves: [0.45] },
    { x: 150, height: 124, bend: 8, size: 0.54, tilt: 8, view: "side", leaves: [0.4, 0.62] },
    { x: 262, height: 84, bend: 7, size: 0.8, tilt: 8, view: "bud", leaves: [0.5] },
    { x: 298, height: 132, bend: -8, size: 0.56, tilt: -8, view: "side", leaves: [0.42, 0.64] },
    { x: 414, height: 88, bend: 8, size: 0.5, tilt: 16, view: "side", leaves: [0.45] },
];

const FRONT_BLOOMS: Bloom[] = [
    { x: 28, height: 56, bend: -6, size: 0.8, tilt: -12, view: "bud", leaves: [0.5] },
    { x: 108, height: 84, bend: -8, size: 0.88, tilt: -10, view: "open", leaves: [0.26, 0.46] },
    { x: 176, height: 52, bend: 5, size: 0.75, tilt: 10, view: "bud", leaves: [0.45] },
    { x: 222, height: 112, bend: 6, size: 1, tilt: 6, view: "open", leaves: [0.24, 0.44, 0.6] },
    { x: 322, height: 60, bend: -5, size: 0.62, tilt: -8, view: "open", leaves: [0.32] },
    { x: 364, height: 104, bend: 8, size: 0.92, tilt: 10, view: "open", leaves: [0.28, 0.5] },
];

export function FlowerHead({ x, y, tilt, scale }: { x: number; y: number; tilt: number; scale: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale}) translate(-50 -56)`}>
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
        </g>
    );
}

function OpenBloom() {
    return (
        <g transform="scale(1 0.9)">
            <g className="fill-brand-petal stroke-brand-core/35" strokeWidth={0.7}>
                {OUTER_RING.map((angle) => (
                    <path key={angle} d={petal(35, 10)} transform={`rotate(${angle})`} />
                ))}
            </g>
            <g className="fill-brand-petal-light stroke-brand-petal" strokeWidth={0.8}>
                {MIDDLE_RING.map((angle) => (
                    <path key={angle} d={petal(26, 8)} transform={`rotate(${angle})`} />
                ))}
            </g>
            <g className="fill-brand-petal stroke-brand-core/35" strokeWidth={0.6}>
                {INNER_RING.map((angle) => (
                    <path key={angle} d={petal(17, 6.5)} transform={`rotate(${angle})`} />
                ))}
            </g>
            <circle r={8.5} className="fill-brand-core" />
            <g className="fill-brand-petal-light">
                <circle r={1.3} />
                {SEEDS.map((angle) => (
                    <circle key={angle} cy={-5} r={1.1} transform={`rotate(${angle})`} />
                ))}
            </g>
        </g>
    );
}

function Bud() {
    return (
        <g>
            <path d="M-7 0 Q-9 -16 -3 -21 Q0 -17 3 -21 Q9 -16 7 0Z" className="fill-brand-petal" />
            <path d="M-3 0 Q-4 -15 0 -19 Q4 -15 3 0Z" className="fill-brand-petal-light" />
            <path d="M-8 -3 Q-9 -11 -6 -13 Q-4 -8 -2.5 -7 Q0 -13 2.5 -7 Q4 -8 6 -13 Q9 -11 8 -3 Q6 5 0 5 Q-6 5 -8 -3Z" className="fill-brand-leaf" />
        </g>
    );
}

function BloomStem({ bloom, order, still }: { bloom: Bloom; order: number; still: boolean }) {
    const { x, height, bend, size, tilt, view, leaves } = bloom;
    const headX = x + bend * 0.6;
    const headY = GROUND - height;
    const at = (progress: number) => ({
        x: x + 2 * progress * (1 - progress) * bend + progress * progress * bend * 0.6,
        y: GROUND - height * progress,
    });
    return (
        <g
            className={still ? undefined : "origin-bottom animate-meadow-sway [transform-box:fill-box] motion-reduce:animate-none"}
            style={still ? undefined : { animationDelay: `${order * -0.9}s`, animationDuration: `${6 + (order % 3)}s` }}
        >
            <path
                d={`M${x} ${GROUND + 8} V${GROUND} Q${x + bend} ${GROUND - height * 0.5} ${headX} ${headY}`}
                fill="none"
                className="stroke-brand-leaf"
                strokeWidth={view === "open" ? 3.2 : 2.4}
                strokeLinecap="round"
            />
            {leaves.map((progress, index) => {
                const base = at(progress);
                const side = (index + order) % 2 === 0 ? 1 : -1;
                const length = 0.75 + size * 0.45;
                return (
                    <g key={progress} transform={`translate(${base.x} ${base.y}) scale(${side * length} ${length})`}>
                        <path d="M0 0 C4 -13 15 -20 27 -20 C27 -8 15 2 0 0Z" className="fill-brand-leaf" />
                        <path d="M3 -2 Q13 -7 22 -16" fill="none" className="stroke-background/60" strokeWidth={1} strokeLinecap="round" />
                    </g>
                );
            })}
            {view === "side" ? (
                <FlowerHead x={headX} y={headY} tilt={tilt} scale={size} />
            ) : (
                <g transform={`translate(${headX} ${headY}) rotate(${tilt}) scale(${size})`}>
                    {view === "open" ? <OpenBloom /> : <Bud />}
                </g>
            )}
        </g>
    );
}

export function Meadow({ className, still = false }: { className?: string; still?: boolean }) {
    return (
        <svg viewBox={`0 0 ${WIDTH} ${GROUND}`} aria-hidden="true" className={cn("pointer-events-none overflow-visible", className)}>
            {BACK_BLOOMS.map((bloom, index) => (
                <BloomStem key={bloom.x} bloom={bloom} order={index} still={still} />
            ))}
            {FRONT_BLOOMS.map((bloom, index) => (
                <BloomStem key={bloom.x} bloom={bloom} order={index + BACK_BLOOMS.length} still={still} />
            ))}
        </svg>
    );
}
