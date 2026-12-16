export function stepSlide(current: number, total: number, delta: number) {
    if (total <= 0) return 0;
    return (((current + delta) % total) + total) % total;
}
