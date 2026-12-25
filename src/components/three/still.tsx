/** Pictures of the 3D scenes, rendered from the scenes themselves by scripts/render-stills.ts. */
export function Still({ name, className = "", priority = false, only = false }: { name: string; className?: string; priority?: boolean; only?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed at build time
    <img src={`/stills/${name}.webp`} alt="" width={900} height={720} decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} className={`${only ? "still-only" : "still"} ${className}`} />
  );
}
