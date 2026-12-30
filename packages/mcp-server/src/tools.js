"use strict";

/**
 * The tool surface. It mirrors the SDK's record layer: the SDK
 * exposes one resource class per WooCommerce resource with the
 * operations Deskline exposes for it, so this server exposes one
 * tool per operation and takes the resource as a parameter. The
 * resource list is the SDK's RESOURCES (6 resources);
 * the fallback copy below is the same list, used before the SDK is
 * built.
 */

const FALLBACK_RESOURCES = [
  "customers",
  "listing",
  "orders",
  "products",
  "settings",
  "stores",
];

/** The SDK's RESOURCES when the SDK is built, else the copy above. */
function getResources() {
  try {
    // eslint-disable-next-line global-require
    const sdk = require("deskline-woocommerce");
    if (Array.isArray(sdk.RESOURCES) && sdk.RESOURCES.length > 0) {
      return sdk.RESOURCES.map((entry) => entry.resource);
    }
  } catch {
    // SDK not built yet; the fallback list above is the same resources.
  }
  return [...FALLBACK_RESOURCES];
}

const WRITE_TOOLS = new Set([
  "woocommerce_create_record",
  "woocommerce_update_record",
  "woocommerce_void_record",
  "woocommerce_delete_record",
  "woocommerce_batch_records",
]);

function buildTools(resources) {
  const resource = {
    type: "string",
    enum: resources,
    description: "WooCommerce resource, by its API name.",
  };
  const recordId = { type: "string", description: "The record's ID." };
  return [
    {
      name: "woocommerce_list_records",
      description:
        "List one page of WooCommerce records of a given resource through Deskline, in real time. Returns the page plus its next cursor.",
      inputSchema: {
        type: "object",
        properties: {
          resource,
          limit: { type: "number", description: "Page size." },
          cursor: { type: "string", description: "Cursor from a previous page." },
        },
        required: ["resource"],
      },
    },
    {
      name: "woocommerce_get_record",
      description: "Get one WooCommerce record by ID.",
      inputSchema: {
        type: "object",
        properties: { resource, recordId },
        required: ["resource", "recordId"],
      },
    },
    {
      name: "woocommerce_create_record",
      description:
        "Create a WooCommerce record. The data object carries the record's fields.",
      inputSchema: {
        type: "object",
        properties: {
          resource,
          data: { type: "object", description: "Fields for the new record." },
        },
        required: ["resource", "data"],
      },
    },
    {
      name: "woocommerce_update_record",
      description:
        "Update a WooCommerce record. The data object carries the fields to change.",
      inputSchema: {
        type: "object",
        properties: {
          resource,
          recordId,
          data: { type: "object", description: "Fields to change." },
        },
        required: ["resource", "recordId", "data"],
      },
    },
    {
      name: "woocommerce_void_record",
      description: "Void a WooCommerce record, where WooCommerce supports voiding that resource.",
      inputSchema: {
        type: "object",
        properties: { resource, recordId },
        required: ["resource", "recordId"],
      },
    },
    {
      name: "woocommerce_delete_record",
      description:
        "Delete a WooCommerce record. Needs a delete-scoped Deskline API key; the server sends the required confirmation.",
      inputSchema: {
        type: "object",
        properties: { resource, recordId },
        required: ["resource", "recordId"],
      },
    },
    {
      name: "woocommerce_batch_records",
      description:
        "Apply one operation to many WooCommerce records of one resource in a single call.",
      inputSchema: {
        type: "object",
        properties: {
          resource,
          records: { type: "array", items: { type: "object" }, description: "The records to apply the operation to." },
          itemOperation: { type: "string", enum: ["create", "update", "delete"], description: "The operation to apply to each record." },
        },
        required: ["resource", "records"],
      },
    }
  ];
}

module.exports = { buildTools, getResources, WRITE_TOOLS, FALLBACK_RESOURCES };
