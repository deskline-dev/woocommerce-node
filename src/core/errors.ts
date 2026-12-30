/**
 * Errors from the Deskline API share one envelope: a stable `code`, a
 * human `message`, `fix` text that says what to change, a `guideUrl`,
 * and `details` carrying the `requestId`. This class mirrors that
 * envelope so a failed call can be logged, shown to a user, or quoted
 * in a support message without extra parsing.
 */
export class DesklineError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fix: string;
  readonly guideUrl: string;
  readonly requestId: string | null;
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    body: unknown,
    fallbackRequestId: string | null = null,
  ) {
    const err =
      body && typeof body === "object" &&
      typeof (body as Record<string, unknown>).error === "object" &&
      (body as Record<string, unknown>).error !== null
        ? ((body as Record<string, unknown>).error as Record<string, unknown>)
        : {};
    const message =
      typeof err.message === "string" && err.message
        ? err.message
        : `Deskline request failed with status ${status}.`;
    super(message);
    this.name = "DesklineError";
    this.status = status;
    this.code =
      typeof err.code === "string" && err.code ? err.code : "UNKNOWN_ERROR";
    this.fix = typeof err.fix === "string" ? err.fix : "";
    this.guideUrl = typeof err.guideUrl === "string" ? err.guideUrl : "";
    this.details =
      err.details && typeof err.details === "object"
        ? (err.details as Record<string, unknown>)
        : {};
    const rid = this.details.requestId;
    this.requestId = typeof rid === "string" ? rid : fallbackRequestId;
  }
}

/** The request never produced an HTTP response (DNS, TLS, timeout). */
export class APIConnectionError extends DesklineError {
  readonly cause: unknown;
  constructor(message: string, cause?: unknown) {
    super(0, { error: { code: "TRANSPORT_ERROR", message } });
    this.name = "APIConnectionError";
    this.cause = cause;
  }
}

/** A request that exceeded the configured timeout. */
export class APIConnectionTimeoutError extends APIConnectionError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "APIConnectionTimeoutError";
  }
}
