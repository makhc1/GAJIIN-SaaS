/**
 * Konfigurasi environment khusus backend (hanya dibaca di server).
 */

/** Workspace demo bawaan — harus sama dengan workspace_id di supabase/seed.sql */
export const DEFAULT_WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";

export function getWorkspaceId(): string {
  return process.env.DEFAULT_WORKSPACE_ID?.trim() || DEFAULT_WORKSPACE_ID;
}

export function getSupabaseConfig(): { url: string; serviceKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap: isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local",
    );
  }
  return { url, serviceKey };
}

export function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Konfigurasi AI belum lengkap: isi GEMINI_API_KEY di .env.local");
  }
  // gemini-2.5-flash tidak lagi tersedia untuk API key baru; default ke model pengganti.
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  return { apiKey, model };
}
