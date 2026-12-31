import { ApiError, handleApiError, mapDbError } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const ALLOWED_SECTORS = ["all", "Konveksi", "Agensi konten", "Kurir lokal"] as const;
const ALLOWED_SORTS = ["total_wage", "qc_pass_rate", "total_output"] as const;

const CRITERIA_LABELS: Record<(typeof ALLOWED_SORTS)[number], string> = {
  total_wage: "Total Upah",
  qc_pass_rate: "Tingkat Lolos QC (%)",
  total_output: "Total Output",
};

interface LeaderboardRow {
  rank: number | string;
  worker_id: string;
  worker_name: string;
  sector: string;
  total_output: number | string | null;
  unit: string | null;
  qc_pass_rate: number | string | null;
  total_wage: number | string | null;
}

/**
 * GET /api/reports/leaderboard
 * Query: sector (all | Konveksi | Agensi konten | Kurir lokal),
 *        sort_by (total_wage | qc_pass_rate | total_output),
 *        start_date, end_date (YYYY-MM-DD, opsional)
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const sector = url.searchParams.get("sector") ?? "all";
    const sortBy = url.searchParams.get("sort_by") ?? "total_wage";
    const startDate = url.searchParams.get("start_date");
    const endDate = url.searchParams.get("end_date");

    if (!ALLOWED_SECTORS.includes(sector as (typeof ALLOWED_SECTORS)[number])) {
      throw new ApiError(
        `Parameter sector tidak valid. Pilihan yang tersedia: ${ALLOWED_SECTORS.join(", ")}.`,
        400,
      );
    }
    if (!ALLOWED_SORTS.includes(sortBy as (typeof ALLOWED_SORTS)[number])) {
      throw new ApiError(
        `Parameter sort_by tidak valid. Pilihan yang tersedia: ${ALLOWED_SORTS.join(", ")}.`,
        400,
      );
    }
    if (startDate !== null && !isValidIsoDate(startDate)) {
      throw new ApiError("Format start_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (endDate !== null && !isValidIsoDate(endDate)) {
      throw new ApiError("Format end_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (startDate && endDate && startDate > endDate) {
      throw new ApiError("start_date tidak boleh lebih besar dari end_date.", 400);
    }

    const { data, error } = await getSupabaseAdmin().rpc("get_leaderboard", {
      p_workspace_id: getWorkspaceId(),
      p_sector: sector,
      p_sort_by: sortBy,
      p_start_date: startDate,
      p_end_date: endDate,
    });

    if (error) throw mapDbError(error, "Gagal mengambil laporan peringkat.");

    const rows = (data ?? []) as LeaderboardRow[];

    return Response.json({
      criteria_label: CRITERIA_LABELS[sortBy as (typeof ALLOWED_SORTS)[number]],
      sector,
      leaderboard: rows.map((row) => ({
        rank: Number(row.rank),
        worker_id: row.worker_id,
        worker_name: row.worker_name,
        sector: row.sector,
        total_output: Number(row.total_output ?? 0),
        unit: row.unit ?? "-",
        qc_pass_rate: row.qc_pass_rate === null ? null : Number(row.qc_pass_rate),
        total_wage: Number(row.total_wage ?? 0),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
