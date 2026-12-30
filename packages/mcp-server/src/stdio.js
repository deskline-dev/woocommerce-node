#!/usr/bin/env node
"use strict";

/**
 * Stdio entry point: newline-delimited JSON-RPC on stdin and
 * stdout, the way local MCP clients launch a server. Logs go to
 * stderr only, so stdout carries nothing but protocol messages.
 *
 * Requires DESKLINE_API_KEY. Record tools also require
 * DESKLINE_CONSUMER_ID. Set DESKLINE_MCP_READ_ONLY=1 or pass
 * --read-only to hide the write tools.
 */

const readline = require("node:readline");
const { createMcpServer } = require("./server");

function main() {
  if (!process.env["DESKLINE_API_KEY"]) {
    process.stderr.write(
      "deskline-woocommerce-mcp: DESKLINE_API_KEY is not set. " +
        "Set it to your Deskline API key and start the server again.\n",
    );
    process.exit(1);
  }
  const readOnly = process.argv.includes("--read-only")
    ? true
    : undefined;
  const server = createMcpServer({ readOnly });
  const rl = readline.createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let message;
    try {
      message = JSON.parse(trimmed);
    } catch {
      process.stderr.write("deskline-woocommerce-mcp: skipped a line that was not JSON.\n");
      return;
    }
    try {
      const response = await server.handleMessage(message);
      if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
    } catch (err) {
      process.stderr.write(
        `deskline-woocommerce-mcp: ${err instanceof Error ? err.message : String(err)}\n`,
      );
    }
  });
}

if (require.main === module) main();

module.exports = { main };
