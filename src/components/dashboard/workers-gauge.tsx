/**
 * Gauge radial setengah lingkaran 28 blok untuk "Pekerja aktif".
 * Matematika render disalin dari script HTML referensi.
 */
export function WorkersGauge({ value = 143 }: { value?: number }) {
  const totalBlocks = 28;
  const cx = 140;
  const cy = 142;
  const radius = 108;

  const blocks = Array.from({ length: totalBlocks }, (_, i) => {
    const t = i / (totalBlocks - 1);
    const angleDeg = -180 + t * 180;
    const angleRad = (angleDeg * Math.PI) / 180;
    const x = cx + radius * Math.cos(angleRad);
    const y = cy + radius * Math.sin(angleRad);
    const rot = angleDeg + 90;
    const opacity = t > 0.72 ? Math.max(0.14, 1 - (t - 0.72) * 3.1) : 1;
    return { key: i, x, y, rot, opacity };
  });

  return (
    <div className="relative flex flex-col items-center justify-center pt-gutter-sm">
      <svg viewBox="0 0 280 156" className="w-full max-w-[280px] overflow-visible" aria-hidden="true">
        <g>
          {blocks.map((b) => (
            <rect
              key={b.key}
              x={-3.2}
              y={-12}
              width={6.4}
              height={24}
              rx={3}
              fill={`rgba(37,99,235,${b.opacity.toFixed(2)})`}
              transform={`translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(1)})`}
            />
          ))}
        </g>
      </svg>
      <div className="absolute bottom-2 flex flex-col items-center text-center">
        <span className="font-display text-display-lg-mobile md:text-display-lg text-text tabular-nums leading-none">
          {value}
        </span>
        <span className="font-label text-label-sm text-light-on-surface-variant mt-1">Pekerja Aktif</span>
      </div>
    </div>
  );
}
