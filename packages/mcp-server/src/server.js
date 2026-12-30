"use strict";

/**
 * A small Model Context Protocol server core: JSON-RPC messages in,
 * JSON-RPC responses out, with no transport code of its own. The
 * stdio and HTTP entry points both sit on top of this. Tool calls
 * are executed by the injected transport; in production that is the
 * SDK transport in this package, in tests it is a fake.
 */

const { buildTools, getResources, WRITE_TOOLS } = require("./tools");
const { createSdkTransport } = require("./sdk-transport");

const PROTOCOL_VERSION = "2024-11-05";

const TOOL_HANDLERS = {
  woocommerce_list_records: (t, a) => t.listRecords(a),
  woocommerce_get_record: (t, a) => t.getRecord(a),
  woocommerce_create_record: (t, a) => t.createRecord(a),
  woocommerce_update_record: (t, a) => t.updateRecord(a),
  woocommerce_void_record: (t, a) => t.voidRecord(a),
  woocommerce_delete_record: (t, a) => t.deleteRecord(a),
  woocommerce_batch_records: (t, a) => t.batchRecords(a),
};

function createMcpServer(options = {}) {
  const readOnly =
    options.readOnly ??
    (process.env["DESKLINE_MCP_READ_ONLY"] === "1" ||
      process.env["DESKLINE_MCP_READ_ONLY"] === "true");
  const resources = options.resources ?? getResources();
  const tools = buildTools(resources).filter(
    (tool) => !readOnly || !WRITE_TOOLS.has(tool.name),
  );
  let transport = options.transport ?? null;
  let transportError = null;

  function getTransport() {
    if (transport) return transport;
    if (transportError) throw transportError;
    try {
      transport = createSdkTransport(options);
      return transport;
    } catch (err) {
      transportError = err;
      throw err;
    }
  }

  function result(id, value) {
    return { jsonrpc: "2.0", id, result: value };
  }

  function error(id, code, message) {
    return { jsonrpc: "2.0", id, error: { code, message } };
  }

  function toolErrorResult(id, err) {
    return result(id, {
      content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
      isError: true,
    });
  }

  async function callTool(id, params) {
    const name = params?.name;
    const handler = TOOL_HANDLERS[name];
    if (!handler || !tools.some((tool) => tool.name === name)) {
      return toolErrorResult(
        id,
        new Error(
          readOnly && WRITE_TOOLS.has(name)
            ? `Tool ${name} is a write tool and this server is running read-only.`
            : `Unknown tool: ${name}`,
        ),
      );
    }
    try {
      const value = await handler(getTransport(), params.arguments ?? {});
      return result(id, {
        content: [{ type: "text", text: JSON.stringify(value ?? null, null, 2) }],
      });
    } catch (err) {
      return toolErrorResult(id, err);
    }
  }

  /** Handle one JSON-RPC message. Returns a response, or null for notifications. */
  async function handleMessage(message) {
    if (!message || typeof message !== "object") return null;
    const { id, method, params } = message;
    if (id === undefined || id === null) return null; // notification
    switch (method) {
      case "initialize":
        return result(id, {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: {
            name: "deskline-woocommerce-mcp",
            version: "0.1.0",
          },
        });
      case "ping":
        return result(id, {});
      case "tools/list":
        return result(id, { tools });
      case "tools/call":
        return callTool(id, params ?? {});
      default:
        return error(id, -32601, `Method not found: ${method}`);
    }
  }

  return { handleMessage, listTools: () => tools, readOnly };
}

module.exports = { createMcpServer, PROTOCOL_VERSION };
