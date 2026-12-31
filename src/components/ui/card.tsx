/** Kartu dasar gajiin — dua varian sesuai Figma: elevated (putih) dan navy (hero). */
export function Card({
  variant = "elevated",
  className = "",
  children,
  ...rest
}: React.ComponentPropsWithoutRef<"article"> & {
  variant?: "elevated" | "navy";
}) {
  const base =
    variant === "navy"
      ? "bg-navy text-light-on-primary rounded-card p-card-pad shadow-[0_8px_24px_rgba(37,99,235,0.22)]"
      : "bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)]";

  return (
    <article className={`${base} ${className}`} {...rest}>
      {children}
    </article>
  );
}
