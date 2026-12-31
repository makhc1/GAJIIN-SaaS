import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./env";

let adminClient: SupabaseClient | null = null;

/**
 * Supabase client dengan service role key.
 * HANYA boleh dipakai di Route Handler / kode server. Jangan pernah di-import
 * dari Client Component.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!adminClient) {
    const { url, serviceKey } = getSupabaseConfig();
    adminClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return adminClient;
}

const DEFAULT_PAGE_SIZE = 1000;

/**
 * Mengambil seluruh baris hasil query Supabase dengan pagination `.range()`
 * agar tidak terpotong batas default PostgREST (1000 baris).
 * Pastikan builder query menyertakan `.order(..., { ascending: true })` yang deterministik (mis. `id`).
 */
export async function fetchAllRows<T>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<{ data: T[]; error: unknown }> {
  const all: T[] = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await buildQuery(from, to);
    if (error) return { data: [], error };
    const chunk = (data ?? []) as T[];
    all.push(...chunk);
    if (chunk.length < pageSize) break;
    from += pageSize;
  }

  return { data: all, error: null };
}
