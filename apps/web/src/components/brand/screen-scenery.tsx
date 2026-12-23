import { Armchair, FloorLamp, PottedPlant, SideTable } from "./office-objects";

export function ScreenScenery() {
    return (
        <div
            aria-hidden="true"
            data-slot="screen-scenery"
            className="-mx-6 -mb-6 border-b-[12px] border-brand-terracotta [--decor:var(--brand-terracotta)] sm:-mx-10 [@media(max-height:699px)]:hidden"
        >
            <div className="mx-auto flex max-w-5xl items-end justify-between gap-4 px-6">
                <div className="flex items-end gap-2 sm:gap-3 [@media(max-height:959px)]:[zoom:0.55]">
                    <FloorLamp className="h-28 sm:h-44" />
                    <Armchair className="h-20 sm:h-28" />
                </div>
                <div className="flex items-end gap-6 [@media(max-height:959px)]:[zoom:0.55]">
                    <SideTable className="hidden h-32 md:block" />
                    <PottedPlant className="h-24 sm:h-36" />
                </div>
            </div>
        </div>
    );
}
