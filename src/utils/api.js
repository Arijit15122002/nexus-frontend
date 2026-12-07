const baseUrl = (import.meta.env?.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { token, body, signal, stream } = {}) {
  const headers = { Accept: stream ? "text/event-stream" : "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: body ? "POST" : "GET",
      headers,
      body: body && JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("ORKA is unreachable. Check your connection and try again.");
  }

  if (!response.ok) {
    const messages = {
      401: "Your session has expired. Sign in again.",
      403: "You don’t have access to this request.",
      404: "This conversation could not be found.",
      429: "ORKA is busy. Try again in a moment.",
    };
    throw new ApiError(messages[response.status] || "ORKA couldn’t complete the request.", response.status);
  }
  return stream ? response : response.json();
}

export async function* readChatEvents(response) {
  if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new ApiError("ORKA returned an unexpected response.");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  const separator = /\r\n\r\n|\n\n|\r\r|\r\n\n|\n\r\n/;

  function parse(frame) {
    const data = frame.split(/\r\n|\n|\r/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""))
      .join("\n");
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      throw new ApiError("ORKA sent an unreadable response.");
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      let boundary = separator.exec(buffer);
      while (boundary) {
        const event = parse(buffer.slice(0, boundary.index));
        buffer = buffer.slice(boundary.index + boundary[0].length);
        if (event) yield event;
        boundary = separator.exec(buffer);
      }
    }
    const event = parse(buffer);
    if (event) yield event;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
