import { generateText, Output } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { getGeminiConfig } from "./env";

export interface WorkerRef {
  id: string;
  name: string;
  sector: string;
  daily_avg_output: number;
  status: string;
}

export interface JobRateRef {
  id: string;
  job_name: string;
  sector: string;
  unit: string;
  default_rate: number;
}

export const extractionSchema = z.object({
  items: z
    .array(
      z.object({
        worker_name: z.string().min(1).describe("Nama pekerja yang disebut pengguna (apa adanya jika tidak ada di daftar)"),
        job_name: z.string().min(1).describe("Nama jenis job yang disebut pengguna (apa adanya jika tidak ada di daftar)"),
        qty: z.number().int().positive().describe("Jumlah output yang disetorkan"),
        work_date: z
          .string()
          .nullable()
          .describe("Tanggal kerja format YYYY-MM-DD jika disebut di prompt, selain itu null"),
      }),
    )
    .min(1),
});

export type ExtractedItems = z.infer<typeof extractionSchema>["items"];

export function formatNumberId(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const [intPart, decPart] = String(rounded).split(".");
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decPart ? `${withDots},${decPart}` : withDots;
}

export function formatRupiah(value: number): string {
  return `Rp${formatNumberId(Math.round(value))}`;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Panggil Gemini (via Vercel AI SDK) untuk mengekstrak entitas setoran
 * dari perintah bahasa alami. Hanya nama pekerja/job dari daftar yang diberikan
 * yang boleh dikembalikan model.
 */
export async function extractSubmissionItems(
  prompt: string,
  workers: WorkerRef[],
  jobRates: JobRateRef[],
): Promise<ExtractedItems> {
  const { apiKey, model } = getGeminiConfig();
  const google = createGoogleGenerativeAI({ apiKey });

  const workerList = workers
    .map((w) => `- ${w.name} (${w.sector})`)
    .join("\n");
  const rateList = jobRates
    .map(
      (r) =>
        `- ${r.job_name} (${r.sector}, satuan ${r.unit}, tarif Rp${formatNumberId(r.default_rate)}/${r.unit})`,
    )
    .join("\n");

  const system = [
    "Kamu adalah asisten pencatat setoran kerja Gajiin.",
    "Tugasmu mengekstrak daftar setoran dari perintah pengguna menjadi JSON terstruktur.",
    "Aturan:",
    "1. Isi worker_name dengan nama pekerja yang disebut pengguna. Jika yang disebut adalah nama dari daftar, gunakan ejaan lengkap dari daftar. JIKA nama yang disebut TIDAK ADA di daftar, tetaplah tulis nama yang disebut pengguna apa adanya — JANGAN menggantinya dengan nama lain yang ada di daftar (backend yang akan menolak nama yang tidak dikenal).",
    "2. Isi job_name dengan jenis job yang disebut pengguna. Jika ada di daftar, gunakan nama dari daftar. Jika tidak ada di daftar, tulis apa adanya — JANGAN menggantinya dengan job lain.",
    "3. qty adalah jumlah output yang disetorkan (bilangan bulat positif).",
    "4. Jika pengguna menyebut tanggal kerja, isi work_date dengan format YYYY-MM-DD; jika tidak, isi null.",
    "5. Jika ada lebih dari satu setoran dalam satu perintah, kembalikan semuanya di array items.",
    "",
    "Daftar pekerja:",
    workerList,
    "",
    "Daftar job & tarif:",
    rateList,
  ].join("\n");

  const { output } = await generateText({
    model: google(model),
    system,
    prompt,
    output: Output.object({ schema: extractionSchema }),
  });

  return output.items;
}

export function resolveWorker(
  query: string,
  workers: WorkerRef[],
): { matched: WorkerRef | null; ambiguous: WorkerRef[] } {
  const q = normalizeText(query);
  if (!q) return { matched: null, ambiguous: [] };

  const exact = workers.filter((w) => normalizeText(w.name) === q);
  if (exact.length === 1) return { matched: exact[0], ambiguous: [] };

  const qTokens = q.split(" ");
  const scored = workers
    .map((w) => {
      const name = normalizeText(w.name);
      const nameTokens = name.split(" ");
      const overlap = qTokens.filter((t) => nameTokens.includes(t)).length;
      const contains = name.includes(q) || q.includes(name);
      return { worker: w, score: overlap + (contains ? 2 : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return { matched: null, ambiguous: [] };
  if (scored.length > 1 && scored[0].score === scored[1].score) {
    return {
      matched: null,
      ambiguous: scored.filter((x) => x.score === scored[0].score).map((x) => x.worker),
    };
  }
  return { matched: scored[0].worker, ambiguous: [] };
}

export function resolveJobRate(
  query: string,
  jobRates: JobRateRef[],
  workerSector: string,
): JobRateRef | null {
  const q = normalizeText(query);
  if (!q) return null;

  const qTokens = q.split(" ").filter((t) => t.length > 1);
  if (qTokens.length === 0) return null;

  const scored = jobRates
    .map((rate) => {
      const name = normalizeText(rate.job_name);
      const nameTokens = name.split(" ");
      const overlap = qTokens.filter((t) => nameTokens.includes(t)).length;
      const exact = name === q ? 1 : 0;
      const contains = name.includes(q) || q.includes(name) ? 1 : 0;
      const sectorBonus = rate.sector === workerSector ? 0.25 : 0;
      const score = overlap / qTokens.length + exact + contains + sectorBonus;
      return { rate, score, overlap };
    })
    .filter((x) => x.overlap > 0)
    .sort((a, b) => b.score - a.score);

  return scored.length > 0 ? scored[0].rate : null;
}
