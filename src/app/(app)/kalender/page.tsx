import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CALENDAR_AGENDA, CALENDAR_DAYS, type BadgeTone } from "@/lib/data";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const CHIP_CLASS: Record<BadgeTone, string> = {
  success: "bg-mint-bg text-mint-text",
  warning: "bg-warning-bg text-warning-text",
  danger: "bg-red-bg text-red-text",
  info: "bg-track text-navy",
  neutral: "bg-track text-light-on-surface-variant",
  navy: "bg-navy text-light-on-primary",
};

/** Halaman Kalender Operasional — grid Desember 2026 + jadwal terdekat. */
export default function KalenderPage() {
  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Kalender Operasional
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Desember 2026 · Deadline job dan jadwal tutup buku payroll
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Grid kalender (8 kolom) */}
        <Card className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="grid grid-cols-7 gap-gutter-sm text-center font-label text-label-sm text-light-on-surface-variant">
            {DAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-gutter-sm text-center">
            {CALENDAR_DAYS.map((cell) => (
              <div
                key={cell.day}
                className={`h-16 rounded-md p-2 text-left font-label text-label-sm ${
                  cell.highlighted ? "bg-navy text-light-on-primary" : "bg-bg/60"
                }`}
              >
                {cell.day}
                {cell.event ? (
                  <div
                    className={`mt-1 px-1.5 py-0.5 rounded-full truncate ${CHIP_CLASS[cell.event.tone]}`}
                  >
                    {cell.event.label}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>

        {/* Agenda mendatang (4 kolom) */}
        <Card className="lg:col-span-4 flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-text">Jadwal Terdekat</h2>
          <div className="divide-y divide-track">
            {CALENDAR_AGENDA.map((a) => (
              <div key={a.title} className="py-gutter-sm flex items-center justify-between">
                <div>
                  <p className="font-label text-label-lg text-text">{a.title}</p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">{a.meta}</p>
                </div>
                <Badge tone={a.tone} className="px-gutter-sm py-0.5">
                  {a.tag}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </main>
  );
}
