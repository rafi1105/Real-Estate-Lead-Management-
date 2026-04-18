export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      raw: text,
    };
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  json?: unknown;
};

export async function apiRequest<T>(url: string, options?: ApiRequestOptions): Promise<T> {
  const headers = new Headers(options?.headers || {});

  let body: BodyInit | undefined;
  if (typeof options?.json !== "undefined") {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }

  const response = await fetch(url, {
    method: options?.method || "GET",
    headers,
    body,
    credentials: "include",
    cache: "no-store",
  });

  const parsed = await parseJsonResponse(response);

  if (!response.ok) {
    const messageFromPayload =
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      typeof parsed.error === "string"
        ? parsed.error
        : response.statusText || "Request failed";

    throw new ApiError(messageFromPayload, response.status, parsed);
  }

  return parsed as T;
}

export function toQueryString(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === null || typeof value === "undefined" || value === "") {
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
