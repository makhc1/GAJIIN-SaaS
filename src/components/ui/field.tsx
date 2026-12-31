/** Label + field input/select sesuai gaya form gajiin. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label className="font-label text-label-sm text-text">{label}</label>
      {children}
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border-track bg-bg/60 px-gutter-md py-2.5 text-body-md text-text focus:border-navy focus:ring-navy";

export const inputSolidClass =
  "w-full rounded-md border-track bg-surface px-gutter-md py-2 text-body-md text-text focus:border-navy focus:ring-navy";
