"use strict";

/**
 * HTTP entry point: POST one JSON-RPC message (or a batch) to /mcp
 * and get the response back as JSON. GET /health answers a plain
 * status object. This is for running the bridge on your own machine
 * or server; if you do not want to run anything yourself, Deskline
 * hosts the same tool surface at https://deskline.dev/mcp, with the
 * read-only variant at https://deskline.dev/mcp/read-only.
 */

const http = require("node:http");
const { createMcpServer } = require("./server");

function createHttpServer(options = {}) {
  const mcp = createMcpServer(options);
  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "GET" && req.url === "/health") {
      send(200, { ok: true, server: "deskline-woocommerce-mcp", readOnly: mcp.readOnly });
      return;
    }
    if (req.method !== "POST" || req.url !== "/mcp") {
      send(404, { error: "Not found. POST JSON-RPC to /mcp, or GET /health." });
      return;
    }
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", async () => {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        send(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
        return;
      }
      if (Array.isArray(parsed)) {
        const responses = [];
        for (const message of parsed) {
          const response = await mcp.handleMessage(message);
          if (response) responses.push(response);
        }
        send(200, responses);
        return;
      }
      const response = await mcp.handleMessage(parsed);
      send(200, response ?? {});
    });
  });
}

function main() {
  if (!process.env["DESKLINE_API_KEY"]) {
    process.stderr.write(
      "deskline-woocommerce-mcp: DESKLINE_API_KEY is not set. " +
        "Set it to your Deskline API key and start the server again.\n",
    );
    process.exit(1);
  }
  const port = Number(process.env["DESKLINE_MCP_PORT"] ?? process.env["PORT"] ?? 3000);
  const readOnly = process.argv.includes("--read-only") ? true : undefined;
  createHttpServer({ readOnly }).listen(port, () => {
    process.stderr.write(`deskline-woocommerce-mcp listening on port ${port}\n`);
  });
}

if (require.main === module) main();

module.exports = { createHttpServer, main };
