/**
 * The dispatch layer. Every WooCommerce operation shares one endpoint:
 *
 *   POST /v1/platform/dispatch
 *
 * The body names the connector (serviceId "woocommerce"), its category
 * ("ecommerce"), the resource, and the operation. Reads need the
 * `<resource>:read` scope, writes need `<resource>:write`, and delete
 * needs `<resource>:delete`; this client sends all three so the
 * methods below work without extra setup. List responses carry
 * `data` plus a `pagination` block with `nextCursor` and `hasMore`.
 */
import { CursorPage } from "../core/pagination";
import type { RequestOptions } from "../core/request";

export interface DispatchInput {
  resource: string;
  operation: string;
  consumerId?: string;
  companyId?: string;
  record?: Record<string, unknown>;
  id?: string;
  limit?: number;
  cursor?: string;
  scopes?: string[];
  [key: string]: unknown;
}

export interface DispatchTransport {
  request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T>;
  dispatch<T>(input: DispatchInput, options?: RequestOptions): Promise<T>;
  dispatchListPage<T>(
    input: DispatchInput,
    options?: RequestOptions,
  ): Promise<CursorPage<T>>;
}

export interface ConnectorRecord {
  id?: string;
  [key: string]: unknown;
}

export interface ListParams {
  limit?: number;
  cursor?: string;
  [key: string]: unknown;
}

export class Resource {
  constructor(
    protected readonly transport: DispatchTransport,
    readonly resource: string,
    protected readonly consumerId?: string,
  ) {}

  protected input(
    operation: string,
    extra: Partial<DispatchInput> = {},
  ): DispatchInput {
    return {
      resource: this.resource,
      operation,
      ...(this.consumerId ? { consumerId: this.consumerId } : {}),
      scopes: [
        `${this.resource}:read`,
        `${this.resource}:write`,
        `${this.resource}:delete`,
      ],
      ...extra,
    };
  }
}
