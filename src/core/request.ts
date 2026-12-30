export interface RequestOptions {
  /** Per-request timeout in milliseconds. */
  timeout?: number;
  /** Per-request retry count. */
  maxRetries?: number;
  /** Extra headers, merged over the defaults. */
  headers?: Record<string, string>;
  /**
   * Idempotency key for a write. A string is sent as given, `false`
   * sends no key (the write is then never retried automatically), and
   * omitting it generates one, which is the default.
   */
  idempotencyKey?: string | false;
  /** Abort signal for the underlying fetch call. */
  signal?: AbortSignal;
}

export type FetchLike = (
  url: string,
  init: Record<string, unknown>,
) => Promise<{
  status: number;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
}>;
