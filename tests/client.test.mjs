import { test } from "node:test";
import assert from "node:assert/strict";
import pkg, { DesklineError, verifyWebhookSignature } from "../dist/index.js";
const Deskline = pkg.default;
import { createHmac } from "node:crypto";

function fakeFetch(responder) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const { status, body } = responder(url, init, calls.length);
    return {
      status,
      headers: { get: (n) => (n === "x-request-id" ? "req_test" : null) },
      text: async () => JSON.stringify(body),
    };
  };
  return { fetch, calls };
}

test("client requires an API key", () => {
  const saved = process.env.DESKLINE_API_KEY;
  delete process.env.DESKLINE_API_KEY;
  assert.throws(() => new Deskline({ fetch: async () => {} }), /API key is required/);
  if (saved) process.env.DESKLINE_API_KEY = saved;
});

test("list dispatches with service, resource, and bearer", async () => {
  const { fetch, calls } = fakeFetch(() => ({
    status: 200,
    body: { data: [{ id: "1", name: "Acme" }], pagination: { nextCursor: null, hasMore: false } },
  }));
  const client = new Deskline({ apiKey: "sk_test", fetch, sleep: async () => {} });
  const page = await client.forConsumer("cons_1").customers.list({ limit: 10 });
  assert.equal(page.data[0].name, "Acme");
  assert.match(calls[0].url, /\/v1\/platform\/dispatch$/);
  assert.equal(calls[0].init.headers.authorization, "Bearer " + "sk_test");
  assert.equal(calls[0].init.headers["x-deskline-service-id"], "woocommerce");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.serviceId, "woocommerce");
  assert.equal(sent.resource, "customers");
  assert.equal(sent.operation, "list");
  assert.equal(sent.consumerId, "cons_1");
});

test("auto-pagination follows dispatch cursors and stops", async () => {
  const { fetch } = fakeFetch((url, init) => {
    const sent = JSON.parse(init.body);
    if (sent.cursor === "c2") {
      return { status: 200, body: { data: [{ id: "2" }], pagination: { nextCursor: null, hasMore: false } } };
    }
    return { status: 200, body: { data: [{ id: "1" }], pagination: { nextCursor: "c2", hasMore: true } } };
  });
  const client = new Deskline({ apiKey: "sk_test", fetch, sleep: async () => {} });
  const all = await client.forConsumer("c").customers.listAll();
  assert.deepEqual(all.map((r) => r.id), ["1", "2"]);
});

test("create sends an idempotency key", async () => {
  const { fetch, calls } = fakeFetch(() => ({ status: 200, body: { id: "9" } }));
  const client = new Deskline({ apiKey: "sk_test", fetch, sleep: async () => {} });
  await client.forConsumer("c").customers.create({ name: "New" });
  assert.ok(calls[0].init.headers["idempotency-key"]);
  assert.equal(calls[0].init.method, "POST");
});

test("API errors surface the Deskline envelope", async () => {
  const { fetch } = fakeFetch(() => ({
    status: 404,
    body: { error: { code: "NOT_FOUND", message: "No such record.",
                     fix: "Check the ID.", guideUrl: "/help/not-found",
                     details: { requestId: "req_1" } } },
  }));
  const client = new Deskline({ apiKey: "sk_test", fetch, sleep: async () => {} });
  await assert.rejects(
    () => client.forConsumer("c").customers.retrieve("nope"),
    (err) => {
      assert.ok(err instanceof DesklineError);
      assert.equal(err.status, 404);
      assert.equal(err.code, "NOT_FOUND");
      assert.equal(err.requestId, "req_1");
      return true;
    },
  );
});

test("webhook signatures verify", () => {
  const secret = "whsec_" + "test";
  const body = JSON.stringify({ id: "evt_1" });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  assert.equal(verifyWebhookSignature(secret, body, `t=${t},v1=${sig}`), true);
  assert.equal(verifyWebhookSignature(secret, body, `t=${t},v1=${"0".repeat(64)}`), false);
});
