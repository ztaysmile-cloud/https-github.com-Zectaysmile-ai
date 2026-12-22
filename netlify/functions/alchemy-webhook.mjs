import { createHmac, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const store = getStore("zectaysmile-base-events");
const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

function validSignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected, "hex");
  let b;
  try { b = Buffer.from(signature, "hex"); } catch { return false; }
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async (request) => {
  if (request.httpMethod === "GET") {
    try {
      const listed = await store.list({ prefix: "event/", limit: 100 });
      const events = await Promise.all((listed.blobs || []).map(x => store.get(x.key, { type: "json" })));
      return json(200, { ok: true, network: "base-mainnet", chainId: 8453, count: events.filter(Boolean).length, events: events.filter(Boolean) });
    } catch (error) {
      console.error("Webhook read error", error);
      return json(500, { ok: false, error: "Unable to read event store" });
    }
  }
  if (request.httpMethod !== "POST") return json(405, { ok: false, error: "Method not allowed" });
  const secret = process.env.ALCHEMY_WEBHOOK_SIGNING_KEY;
  if (!secret) return json(503, { ok: false, error: "Webhook signing key is not configured" });
  const rawBody = request.body || "";
  const signature = request.headers["x-alchemy-signature"];
  if (!validSignature(rawBody, signature, secret)) return json(401, { ok: false, error: "Invalid webhook signature" });
  let payload;
  try { payload = JSON.parse(rawBody); } catch { return json(400, { ok: false, error: "Invalid JSON body" }); }

  const entries = Array.isArray(payload) ? payload : [payload];
  const receivedAt = new Date().toISOString();
  try {
    for (const item of entries) {
      const id = String(item.event?.activity?.[0]?.hash || item.webhookId || item.id || createHmac("sha256", secret).update(JSON.stringify(item)).digest("hex"));
      const key = "event/" + id.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
      await store.setJSON(key, { ...item, receivedAt, network: "base-mainnet", chainId: 8453, verified: true });
    }
    return json(200, { ok: true, accepted: entries.length, network: "base-mainnet" });
  } catch (error) {
    console.error("Webhook write error", error);
    return json(500, { ok: false, error: "Unable to store webhook event" });
  }
};