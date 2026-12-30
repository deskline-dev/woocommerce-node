export { DesklineWoocommerceClient, type ClientOptions } from "./client";
export { default } from "./client";
export {
  DesklineError,
  APIConnectionError,
  APIConnectionTimeoutError,
} from "./core/errors";
export { CursorPage, type CursorPageResponse } from "./core/pagination";
export type { RequestOptions, FetchLike } from "./core/request";
export * from "./resources/index";
export * from "./resources/end-users";
export * from "./resources/auth-sessions";
export * from "./resources/webhooks";
export { VERSION } from "./version";
