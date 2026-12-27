export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest(path, { body, ...options } = {}) {
  const headers = new Headers(options.headers);
  let requestBody = body;

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    body: requestBody,
    credentials: "include",
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const unavailable = response.status >= 500;
    throw new ApiError(
      payload?.error?.message ??
        (unavailable
          ? "The learning service is unavailable. Check the backend connection and try again."
          : `Request failed (${response.status}).`),
      response.status,
      payload?.error?.code ?? (unavailable ? "SERVICE_UNAVAILABLE" : undefined),
    );
  }

  return payload?.data ?? null;
}
