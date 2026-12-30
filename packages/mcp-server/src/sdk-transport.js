"use strict";

/**
 * The live transport. It executes tool calls through the Deskline
 * WooCommerce SDK in this repository, against the Deskline API, with
 * the caller's own API key. Nothing is stored and nothing is
 * cached here: each call is one real-time SDK call.
 */

const RESOURCE_PROPS = { "customers": "customers", "listing": "listing", "orders": "orders", "products": "products", "settings": "settings", "stores": "stores" };

function createSdkTransport(options = {}) {
  const apiKey = options.apiKey ?? process.env["DESKLINE_API_KEY"];
  if (!apiKey) {
    throw new Error(
      "DESKLINE_API_KEY is not set. Set it to your Deskline API key so the MCP server can call the Deskline API.",
    );
  }
  const consumerId =
    options.consumerId ?? process.env["DESKLINE_CONSUMER_ID"];
  // Required lazily: the SDK is a file dependency on the repo root
  // and its dist build is produced by the root build script.
  // eslint-disable-next-line global-require
  const sdk = require("deskline-woocommerce");
  const Client = sdk.DesklineWoocommerceClient ?? sdk.default;
  const client = new Client({
    apiKey,
    baseUrl: options.baseUrl ?? process.env["DESKLINE_BASE_URL"],
    fetch: options.fetch,
  });

  function bound() {
    if (!consumerId) {
      throw new Error(
        "DESKLINE_CONSUMER_ID is not set. Set it to the end user (consumer) ID the tools should work on.",
      );
    }
    return client.forConsumer(consumerId);
  }

  function resourceFor(args) {
    const prop = RESOURCE_PROPS[args.resource];
    const found = prop ? bound()[prop] : undefined;
    if (!found) {
      throw new Error(`Unknown resource: ${args.resource}`);
    }
    return found;
  }

  return {
    async listRecords(args) {
      const page = await resourceFor(args).list({ limit: args.limit, cursor: args.cursor });
      return { data: page.data ?? [...page], nextCursor: page.nextCursor ?? null };
    },
    getRecord(args) {
      return resourceFor(args).retrieve(args.recordId);
    },
    createRecord(args) {
      return resourceFor(args).create(args.data ?? {});
    },
    updateRecord(args) {
      return resourceFor(args).update(args.recordId, args.data ?? {});
    },
    voidRecord(args) {
      return resourceFor(args).void(args.recordId);
    },
    deleteRecord(args) {
      return resourceFor(args).delete(args.recordId);
    },
    batchRecords(args) {
      return resourceFor(args).batch(args.records ?? [], args.itemOperation ?? "create");
    },
  };
}

module.exports = { createSdkTransport };
