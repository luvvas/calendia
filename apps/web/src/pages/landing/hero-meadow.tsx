import { cn } from "@/lib/utils";

const WIDTH = 440;
const GROUND = 120;
const BACK_PETALS = [-66, -22, 22, 66];
const FRONT_PETALS = [-44, 0, 44];

type Flower = { x: number; height: number; tilt: number; scale: number; bend: number };

const BACK_FLOWERS: Flower[] = [
    { x: 128, height: 66, tilt: -12, scale: 0.46, bend: -6 },
    { x: 262, height: 76, tilt: 10, scale: 0.5, bend: 6 },
    { x: 408, height: 54, tilt: 14, scale: 0.42, bend: 6 },
];

const FRONT_FLOWERS: Flower[] = [
    { x: 54, height: 84, tilt: -8, scale: 0.66, bend: -8 },
    { x: 196, height: 52, tilt: 6, scale: 0.52, bend: 4 },
    { x: 334, height: 100, tilt: 6, scale: 0.72, bend: 8 },
];

const BUDS = [
    { x: 92, height: 46, bend: 3 },
    { x: 226, height: 40, bend: -3 },
    { x: 380, height: 42, bend: -4 },
];

function FlowerHead({ x, y, tilt, scale }: { x: number; y: number; tilt: number; scale: number }) {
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

function FlowerStem({ flower }: { flower: Flower }) {
    const { x, height, tilt, scale, bend } = flower;
    const top = GROUND - height;
    return (
        <g>
            <path
                d={`M${x} ${GROUND + 4} Q${x + bend} ${GROUND - height * 0.5} ${x + bend * 0.6} ${top}`}
                fill="none"
                className="stroke-brand-leaf"
                strokeWidth={2.6}
                strokeLinecap="round"
            />
            <path
                d={`M${x + bend * 0.5} ${GROUND - height * 0.35} q${-8 - scale * 14} -2 ${-12 - scale * 18} -14 q${10 + scale * 12} 1 ${12 + scale * 18} 12Z`}
                className="fill-brand-leaf"
            />
            <FlowerHead x={x + bend * 0.6} y={top} tilt={tilt} scale={scale} />
        </g>
    );
}

export function HeroMeadow({ className }: { className?: string }) {
    return (
        <svg viewBox={`0 0 ${WIDTH} ${GROUND}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" className={cn("overflow-visible", className)}>
            {BACK_FLOWERS.map((flower) => (
                <FlowerStem key={flower.x} flower={flower} />
            ))}
            {BUDS.map(({ x, height, bend }) => (
                <g key={x}>
                    <path
                        d={`M${x} ${GROUND + 4} Q${x + bend} ${GROUND - height * 0.5} ${x + bend * 0.6} ${GROUND - height}`}
                        fill="none"
                        className="stroke-brand-leaf"
                        strokeWidth={2}
                        strokeLinecap="round"
                    />
                    <ellipse cx={x + bend * 0.6} cy={GROUND - height - 4} rx={5} ry={7} className="fill-brand-petal-light" />
                </g>
            ))}
            {FRONT_FLOWERS.map((flower) => (
                <FlowerStem key={flower.x} flower={flower} />
            ))}
        </svg>
    );
}
