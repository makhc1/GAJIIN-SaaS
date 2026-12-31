/**
 * Helper response & error API. Semua pesan error dalam Bahasa Indonesia.
 */

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function errorResponse(message: string, status: number, details?: unknown) {
  const body: Record<string, unknown> = { error: message };
  if (details !== undefined) body.details = details;
  return Response.json(body, { status });
}

export function handleApiError(error: unknown): Response {
  if (error instanceof ApiError) {
    return errorResponse(error.message, error.status, error.details);
  }
  console.error("[api] unexpected error:", error);
  return errorResponse("Terjadi kesalahan pada server. Silakan coba lagi.", 500);
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("Body request harus berupa JSON yang valid.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError("Body request harus berupa objek JSON.", 400);
  }
  return body as Record<string, unknown>;
}

/**
 * Menerjemahkan error yang dilempar RPC PostgreSQL (prefix kode error)
 * menjadi ApiError dengan status HTTP yang sesuai.
 */
export function mapDbError(error: { message?: string } | null | undefined, fallback: string): ApiError {
  const message = error?.message ?? "";
  const rules: Array<{ prefix: string; status: number }> = [
    { prefix: "VALIDATION_ERROR:", status: 400 },
    { prefix: "NOT_FOUND:", status: 404 },
    { prefix: "ALREADY_DECIDED:", status: 409 },
  ];
  for (const rule of rules) {
    if (message.startsWith(rule.prefix)) {
      return new ApiError(message.slice(rule.prefix.length).trim(), rule.status);
    }
  }
  console.error("[db] unexpected error:", error);
  return new ApiError(fallback, 500);
}
