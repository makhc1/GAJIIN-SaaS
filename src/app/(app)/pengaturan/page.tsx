import { Card } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";

/** Halaman Pengaturan Workspace — profil usaha, peran & hak akses, notifikasi AI. */
export default function PengaturanPage() {
  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
          Pengaturan Workspace
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Kelola profil usaha, hak akses peran, dan pengingat notifikasi
        </p>
      </div>

      {/* Profil usaha */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Profil Usaha</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Field label="Nama Usaha">
            <input type="text" defaultValue="Konveksi Nusantara" className={inputClass} />
          </Field>
          <Field label="Periode Payroll Default">
            <select className={inputClass} defaultValue="Mingguan (Setiap Minggu)">
              <option>Mingguan (Setiap Minggu)</option>
              <option>Bulanan</option>
              <option>Harian</option>
            </select>
          </Field>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            className="px-gutter-lg py-2 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
          >
            Simpan Profil
          </button>
        </div>
      </Card>

      {/* Peran & hak akses */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Peran &amp; Hak Akses</h2>
        <div className="divide-y divide-track">
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Owner</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Semua akses, atur tarif, setujui &amp; bayar payroll
              </p>
            </div>
            <Badge tone="navy">1 pengguna</Badge>
          </div>
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Admin / Supervisor</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Buat job, verifikasi hasil QC, input atas nama pekerja
              </p>
            </div>
            <Badge tone="info">3 pengguna</Badge>
          </div>
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Pekerja</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Lihat tugas, lapor hasil, cek estimasi upah &amp; slip (HP)
              </p>
            </div>
            <Badge tone="success">143 pengguna</Badge>
          </div>
        </div>
      </Card>

      {/* Notifikasi */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Notifikasi &amp; Peringatan AI</h2>
        <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
          <span className="font-body text-body-md text-text">
            Peringatkan jika ada setoran dobel atau jumlah tidak wajar
          </span>
          <input type="checkbox" defaultChecked className="rounded text-navy focus:ring-navy" />
        </label>
        <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
          <span className="font-body text-body-md text-text">
            Ingatkan jadwal tutup buku payroll 1 hari sebelumnya
          </span>
          <input type="checkbox" defaultChecked className="rounded text-navy focus:ring-navy" />
        </label>
      </Card>
    </main>
  );
}
