import { createHmac, timingSafeEqual } from "node:crypto";
import type { DispatchTransport } from "./dispatch";
import type { RequestOptions } from "../core/request";

/**
 * Webhook endpoints receive signed Deskline events. The signing
 * secret is shown once, when the endpoint is created or rotated.
 */
export class Webhooks {
  constructor(private readonly transport: DispatchTransport) {}

  listEndpoints(options?: RequestOptions): Promise<unknown> {
    return this.transport.request("GET", "/v1/webhook-endpoints", undefined, options);
  }

  createEndpoint(input: Record<string, unknown>, options?: RequestOptions): Promise<unknown> {
    return this.transport.request("POST", "/v1/webhook-endpoints", input, options);
  }

  retrieveEndpoint(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "GET", `/v1/webhook-endpoints/${encodeURIComponent(id)}`, undefined, options);
  }

  updateEndpoint(id: string, input: Record<string, unknown>, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "PATCH", `/v1/webhook-endpoints/${encodeURIComponent(id)}`, input, options);
  }

  deleteEndpoint(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "DELETE", `/v1/webhook-endpoints/${encodeURIComponent(id)}`, undefined, options);
  }

  /** Send a signed test event to one endpoint. */
  testEndpoint(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "POST", `/v1/webhook-endpoints/${encodeURIComponent(id)}/test`, {}, options);
  }

  /** Rotate an endpoint signing secret. The new secret is shown once. */
  rotateSecret(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "POST", `/v1/webhook-endpoints/${encodeURIComponent(id)}/rotate-secret`, {}, options);
  }

  listDeliveries(options?: RequestOptions): Promise<unknown> {
    return this.transport.request("GET", "/v1/webhook-deliveries", undefined, options);
  }

  retryDelivery(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "POST", `/v1/webhook-deliveries/${encodeURIComponent(id)}/retry`, {}, options);
  }

  replayDelivery(id: string, options?: RequestOptions): Promise<unknown> {
    return this.transport.request(
      "POST", `/v1/webhook-deliveries/${encodeURIComponent(id)}/replay`, {}, options);
  }

  listEvents(options?: RequestOptions): Promise<unknown> {
    return this.transport.request("GET", "/v1/webhook-events", undefined, options);
  }
}

/**
 * Verify a `Deskline-Signature` header (`t=<unix>,v1=<hex>`). The
 * signature is HMAC-SHA256 over the timestamp, a dot, and the raw
 * body, keyed with the endpoint signing secret. Timestamps outside
 * the tolerance window (five minutes by default) are rejected. Pass
 * the body exactly as received, before any JSON parsing.
 */
export function verifyWebhookSignature(
  secret: string,
  rawBody: string | Buffer,
  header: string | undefined | null,
  toleranceSeconds = 300,
  nowSeconds?: number,
): boolean {
  if (!secret || !header) return false;
  const parts: Record<string, string> = {};
  for (const piece of header.split(",")) {
    const at = piece.indexOf("=");
    if (at > 0) parts[piece.slice(0, at).trim()] = piece.slice(at + 1).trim();
  }
  const timestamp = Number(parts.t);
  const signature = parts.v1 ?? "";
  if (!Number.isInteger(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) {
    return false;
  }
  const now = nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > toleranceSeconds) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, "utf8");
  const expected = createHmac("sha256", secret)
    .update(Buffer.concat([Buffer.from(`${timestamp}.`, "utf8"), body]))
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
