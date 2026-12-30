/**
 * Deskline WooCommerce client.
 *
 * Server-side only: the API key is a secret, so never ship it in a
 * browser or a mobile app. One client serves every customer account;
 * bind it to one end user with `forConsumer(id)` so calls cannot
 * mix up customers.
 */
import { DesklineError, APIConnectionError, APIConnectionTimeoutError } from "./core/errors";
import type { FetchLike, RequestOptions } from "./core/request";
import type { DispatchInput, DispatchTransport } from "./resources/dispatch";
import { CursorPage } from "./core/pagination";
import { EndUsers } from "./resources/end-users";
import { AuthSessions } from "./resources/auth-sessions";
import { Webhooks } from "./resources/webhooks";
import { WoocommerceConnector } from "./resources/connector";

const SERVICE_ID = "woocommerce";
const CATEGORY = "ecommerce";
import { VERSION } from "./version";

export interface ClientOptions {
  /**
   * Deskline API key. Defaults to process.env["DESKLINE_API_KEY"].
   * Keys are scoped (read, read_write, delete) and the scope is
   * enforced on every call.
   */
  apiKey?: string;
  /**
   * API base URL. Defaults to process.env["DESKLINE_BASE_URL"], or
   * https://deskline.dev when neither is set.
   */
  baseUrl?: string;
  /**
   * Milliseconds a single request may run before it times out.
   * Calls run against a live provider account, so the default
   * is a patient 60 seconds, matching the Deskline unified API.
   */
  timeout?: number;
  /**
   * Retries for a failed request. Default 2. Only safe requests are
   * retried: reads, and writes carrying an idempotency key (writes
   * get one automatically unless you opt out).
   */
  maxRetries?: number;
  /** Base delay in milliseconds for exponential backoff. Default 250. */
  retryBaseMs?: number;
  /** Headers sent on every request, merged over the defaults. */
  defaultHeaders?: Record<string, string>;
  /** Custom fetch implementation. Defaults to the global fetch. */
  fetch?: FetchLike;
  /** Sleep function, injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
}

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

export class DesklineWoocommerceClient implements DispatchTransport {
  readonly endUsers: EndUsers;
  readonly authSessions: AuthSessions;
  readonly webhooks: Webhooks;

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly maxRetries: number;
  private readonly retryBaseMs: number;
  private readonly defaultHeaders: Record<string, string>;
  private readonly fetchImpl: FetchLike;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(options: ClientOptions = {}) {
    const apiKey = options.apiKey ?? process.env["DESKLINE_API_KEY"];
    if (!apiKey) {
      throw new Error(
        "A Deskline API key is required: pass apiKey or set DESKLINE_API_KEY.",
      );
    }
    this.apiKey = apiKey;
    this.baseUrl = (
      options.baseUrl ?? process.env["DESKLINE_BASE_URL"] ?? "https://deskline.dev"
    ).replace(/\/$/, "");
    this.timeout = options.timeout ?? 60_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.retryBaseMs = options.retryBaseMs ?? 250;
    this.defaultHeaders = options.defaultHeaders ?? {};
    const globalFetch = (globalThis as { fetch?: unknown }).fetch;
    this.fetchImpl =
      options.fetch ??
      (typeof globalFetch === "function"
        ? (globalFetch as FetchLike)
        : (() => {
            throw new Error("No fetch implementation available; pass options.fetch.");
          }) as FetchLike);
    this.sleep =
      options.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.endUsers = new EndUsers(this);
    this.authSessions = new AuthSessions(this);
    this.webhooks = new Webhooks(this);
  }

  /** Bind the client to one end user so WooCommerce calls stay scoped. */
  forConsumer(consumerId?: string): WoocommerceConnector {
    return new WoocommerceConnector(this, consumerId);
  }

  /**
   * One unified dispatch call for WooCommerce. The body is completed
   * with this connector's serviceId and category, and the routing
   * headers mirror the consumer and service IDs.
   */
  async dispatch<T>(
    input: DispatchInput,
    options: RequestOptions = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      "x-deskline-service-id": SERVICE_ID,
    };
    if (input.consumerId) {
      headers["x-deskline-consumer-id"] = input.consumerId;
    }
    return this.request<T>(
      "POST",
      "/v1/platform/dispatch",
      { serviceId: SERVICE_ID, category: CATEGORY, ...input },
      { ...options, headers: { ...headers, ...(options.headers ?? {}) } },
    );
  }

  /** One page of a dispatch list call, with cursor following built in. */
  async dispatchListPage<T>(
    input: DispatchInput,
    options: RequestOptions = {},
  ): Promise<CursorPage<T>> {
    const raw = await this.dispatch<Record<string, unknown>>(input, options);
    const data = Array.isArray(raw?.data) ? (raw.data as T[]) : [];
    const pagination =
      raw?.pagination && typeof raw.pagination === "object"
        ? (raw.pagination as Record<string, unknown>)
        : {};
    const nextCursor =
      typeof pagination.nextCursor === "string"
        ? pagination.nextCursor
        : typeof raw?.nextCursor === "string"
          ? raw.nextCursor
          : null;
    const fetchNext = nextCursor
      ? () => this.dispatchListPage<T>({ ...input, cursor: nextCursor }, options)
      : null;
    return new CursorPage<T>({ data, nextCursor }, fetchNext);
  }

  /** Service health. */
  health(options?: RequestOptions): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>("GET", "/health", undefined, options);
  }

  /** Generic request helper for any documented operation. */
  async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    const timeout = options.timeout ?? this.timeout;
    const maxRetries = options.maxRetries ?? this.maxRetries;
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.apiKey}`,
      "content-type": "application/json",
      accept: "application/json",
      "user-agent": `deskline-woocommerce-node/${VERSION}`,
      ...this.defaultHeaders,
      ...(options.headers ?? {}),
    };
    let safeToRetry = method.toUpperCase() === "GET";
    if (method.toUpperCase() !== "GET") {
      if (typeof options.idempotencyKey === "string" && options.idempotencyKey) {
        headers["idempotency-key"] = options.idempotencyKey;
        safeToRetry = true;
      } else if (options.idempotencyKey !== false) {
        headers["idempotency-key"] = globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        safeToRetry = true;
      }
    }
    const payload = body === undefined ? undefined : JSON.stringify(body);
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      let status = 0;
      let respHeaders: { get(name: string): string | null } | null = null;
      let text = "";
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
          const res = await this.fetchImpl(this.baseUrl + path, {
            method: method.toUpperCase(),
            headers,
            body: payload,
            signal: options.signal ?? controller.signal,
          });
          status = res.status;
          respHeaders = res.headers;
          text = await res.text();
        } finally {
          clearTimeout(timer);
        }
      } catch (err) {
        const timedOut =
          err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
        lastError = timedOut
          ? new APIConnectionTimeoutError(
              `Deskline request timed out after ${timeout} ms.`, err)
          : new APIConnectionError("Deskline request did not complete.", err);
        if (!safeToRetry || attempt === maxRetries) throw lastError;
        await this.sleep(this.backoffMs(attempt, null));
        continue;
      }
      let parsed: unknown = {};
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = {};
        }
      }
      if (status >= 200 && status < 300) return parsed as T;
      const error = new DesklineError(
        status, parsed, respHeaders?.get("x-request-id") ?? null);
      lastError = error;
      if (!safeToRetry || !RETRYABLE_STATUSES.has(status) || attempt === maxRetries) {
        throw error;
      }
      await this.sleep(this.backoffMs(attempt, respHeaders));
    }
    throw lastError instanceof Error ? lastError : new Error("Request failed.");
  }

  private backoffMs(
    attempt: number,
    headers: { get(name: string): string | null } | null,
  ): number {
    const retryAfter = headers?.get("retry-after");
    if (retryAfter) {
      const seconds = Number(retryAfter);
      if (Number.isFinite(seconds)) return Math.min(Math.max(seconds, 0) * 1000, 30_000);
      const when = Date.parse(retryAfter);
      if (Number.isFinite(when)) {
        return Math.min(Math.max(when - Date.now(), 0), 30_000);
      }
    }
    return this.retryBaseMs * 2 ** attempt + Math.random() * this.retryBaseMs;
  }
}

export default DesklineWoocommerceClient;
