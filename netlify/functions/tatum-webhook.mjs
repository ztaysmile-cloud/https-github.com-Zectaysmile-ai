import { createHmac, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const store = getStore("zectaysmile-base-events");
const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

function verify(payload, signature, secret) {
  if (!signature || !secret) return false;
  const digest = createHmac("sha512", secret).update(JSON.stringify(payload)).digest();
  let supplied;
  try { supplied = Buffer.from(signature, "base64"); } catch { return false; }
  return digest.length === supplied.length && timingSafeEqual(digest, supplied);
}

export default async (request) => {
  if (request.method === "GET") {
    return json(200, {
      ok: true,
      service: "zectaysmile-tatum-notifications",
      network: "base-mainnet",
      chainId: 8453,
      hmacConfigured: Boolean(process.env.TATUM_NOTIFICATION_HMAC_SECRET)
    });
  }
  if (request.method !== "POST") return json(405, { ok: false, error: "Method not allowed" });

  const secret = process.env.TATUM_NOTIFICATION_HMAC_SECRET;
  if (!secret) return json(503, { ok: false, error: "Tatum HMAC secret is not configured" });

  let raw;
  try { raw = await request.text(); } catch { return json(400, { ok: false, error: "Unable to read request body" }); }
  if (Buffer.byteLength(raw, "utf8") > 256 * 1024) return json(413, { ok: false, error: "Payload too large" });

  let payload;
  try { payload = JSON.parse(raw); } catch { return json(400, { ok: false, error: "Invalid JSON" }); }

  const signature = request.headers.get("x-payload-hash");
  if (!verify(payload, signature, secret)) return json(401, { ok: false, error: "Invalid Tatum HMAC signature" });

  const data = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const txId = data.txId || data.transactionHash || data.hash || "";
  const subscriptionId = data.subscriptionId || payload.subscriptionId || "unknown";
  const identity = txId || createHmac("sha256", secret).update(JSON.stringify(payload)).digest("hex");
  const key = "tatum/" + String(subscriptionId).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) + "/" +
    String(identity).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100);

  try {
    await store.setJSON(key, {
      provider: "tatum",
      network: "base-mainnet",
      chainId: 8453,
      verified: true,
      receivedAt: new Date().toISOString(),
      payload
    });
    return json(200, { ok: true, accepted: true, provider: "tatum" });
  } catch (error) {
    console.error("Tatum webhook storage failure", error);
    return json(500, { ok: false, error: "Unable to store verified notification" });
  }
};
