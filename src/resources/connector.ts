/**
 * WooCommerce through Deskline. One property per resource the Deskline
 * coverage data lists for this connector, each speaking unified
 * dispatch. Bind to an end user with the client's `forConsumer`.
 */
import type { DispatchTransport } from "./dispatch";
import { CustomersResource } from "./customers";
import { ListingResource } from "./listing";
import { OrdersResource } from "./orders";
import { ProductsResource } from "./products";
import { SettingsResource } from "./settings";
import { StoresResource } from "./stores";

export class WoocommerceConnector {
  readonly customers: CustomersResource;
  readonly listing: ListingResource;
  readonly orders: OrdersResource;
  readonly products: ProductsResource;
  readonly settings: SettingsResource;
  readonly stores: StoresResource;

  constructor(transport: DispatchTransport, consumerId?: string) {
    this.customers = new CustomersResource(transport, consumerId);
    this.listing = new ListingResource(transport, consumerId);
    this.orders = new OrdersResource(transport, consumerId);
    this.products = new ProductsResource(transport, consumerId);
    this.settings = new SettingsResource(transport, consumerId);
    this.stores = new StoresResource(transport, consumerId);
  }
}

/** Resources and operations for WooCommerce, from Deskline coverage. */
export const RESOURCES = [
  {
    "resource": "customers",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  },
  {
    "resource": "listing",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  },
  {
    "resource": "orders",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  },
  {
    "resource": "products",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  },
  {
    "resource": "settings",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  },
  {
    "resource": "stores",
    "operations": [
      "list",
      "get",
      "create",
      "update",
      "void",
      "delete",
      "batch"
    ]
  }
] as const;
