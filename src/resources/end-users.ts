import type { DispatchTransport } from "./dispatch";
import type { RequestOptions } from "../core/request";

export interface EndUser {
  id?: string;
  [key: string]: unknown;
}

/**
 * End users are the people or businesses whose WooCommerce
 * accounts you connect. Create one per customer, then open a hosted
 * connect session for them with `authSessions`.
 */
export class EndUsers {
  constructor(private readonly transport: DispatchTransport) {}

  list(options?: RequestOptions): Promise<unknown> {
    return this.transport.request("GET", "/v1/end-users", undefined, options);
  }

  create(input: Record<string, unknown>, options?: RequestOptions): Promise<EndUser> {
    return this.transport.request<EndUser>("POST", "/v1/end-users", input, options);
  }

  retrieve(id: string, options?: RequestOptions): Promise<EndUser> {
    return this.transport.request<EndUser>(
      "GET", `/v1/end-users/${encodeURIComponent(id)}`, undefined, options);
  }

  update(id: string, input: Record<string, unknown>, options?: RequestOptions): Promise<EndUser> {
    return this.transport.request<EndUser>(
      "PATCH", `/v1/end-users/${encodeURIComponent(id)}`, input, options);
  }

  /** Delete an end user. Needs a delete-scoped key and `confirm: true`. */
  delete(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "DELETE", `/v1/end-users/${encodeURIComponent(id)}`,
      { confirm: true }, options);
  }

  /** Transfer an end user between projects. */
  transfer(id: string, input: Record<string, unknown>, options?: RequestOptions): Promise<EndUser> {
    return this.transport.request<EndUser>(
      "POST", `/v1/end-users/${encodeURIComponent(id)}/transfer`, input, options);
  }
}
