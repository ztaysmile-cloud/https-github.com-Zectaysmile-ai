import { timingSafeEqual } from "node:crypto";

const ALLOWED_ORIGIN = "https://sparkly-brigadeiros-bdf29a.netlify.app";
const ALLOWED_METHODS = new Set([
  "eth_chainId",
  "eth_blockNumber",
  "eth_getBalance",
  "eth_getTransactionCount",
  "eth_getBlockByNumber",
  "eth_getTransactionReceipt",
  "eth_call",
  "eth_getLogs"
]);
const MAX_BODY_BYTES = 32 * 1024;
const MAX_LOG_BLOCK_SPAN = 2000;

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-origin": ALLOWED_ORIGIN,
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "vary": "Origin"
};

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers });
}

function validAddress(value) {
  return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
}

function validBlockTag(value) {
  return typeof value === "string" && (/^0x[0-9a-fA-F]{1,16}$/.test(value) || ["latest", "safe", "finalized", "pending", "earliest"].includes(value));
}

function validateParams(method, params) {
  if (!Array.isArray(params) || params.length > 4) return false;
  switch (method) {
    case "eth_chainId":
    case "eth_blockNumber":
      return params.length === 0;
    case "eth_getBalance":
    case "eth_getTransactionCount":
      return params.length === 2 && validAddress(params[0]) && validBlockTag(params[1]);
    case "eth_getBlockByNumber":
      return params.length === 2 && validBlockTag(params[0]) && typeof params[1] === "boolean";
    case "eth_getTransactionReceipt":
      return params.length === 1 && typeof params[0] === "string" && /^0x[a-fA-F0-9]{64}$/.test(params[0]);
    case "eth_call":
      return params.length === 2 && params[0] && typeof params[0] === "object" &&
        (!params[0].to || validAddress(params[0].to)) &&
        (!params[0].data || (typeof params[0].data === "string" && /^0x([a-fA-F0-9]{2})*$/.test(params[0].data) && params[0].data.length <= 16386)) &&
        validBlockTag(params[1]);
    case "eth_getLogs": {
      if (params.length !== 1 || !params[0] || typeof params[0] !== "object") return false;
      const f = params[0];
      if (f.address && !(validAddress(f.address) || (Array.isArray(f.address) && f.address.length <= 20 && f.address.every(validAddress)))) return false;
      if (f.topics && (!Array.isArray(f.topics) || f.topics.length > 4)) return false;
      if (f.fromBlock !== undefined && !validBlockTag(f.fromBlock)) return false;
      if (f.toBlock !== undefined && !validBlockTag(f.toBlock)) return false;
      if (f.fromBlock && f.toBlock && /^0x/.test(f.fromBlock) && /^0x/.test(f.toBlock)) {
        const span = Number(BigInt(f.toBlock) - BigInt(f.fromBlock));
        if (span < 0 || span > MAX_LOG_BLOCK_SPAN) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export default async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method === "GET") {
    return reply(200, { ok: true, service: "zectaysmile-base-readonly-rpc", network: "base-mainnet", chainId: 8453, configured: Boolean(process.env.ALCHEMY_BASE_RPC_URL) });
  }
  if (request.method !== "POST") return reply(405, { error: "Method not allowed" });
  if (request.headers.get("origin") && request.headers.get("origin") !== ALLOWED_ORIGIN) return reply(403, { error: "Origin not allowed" });

  const endpoint = process.env.ALCHEMY_BASE_RPC_URL;
  if (!endpoint) return reply(503, { error: "Base RPC is not configured" });
  let parsedUrl;
  try { parsedUrl = new URL(endpoint); } catch { return reply(503, { error: "Base RPC configuration is invalid" }); }
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "base-mainnet.g.alchemy.com") {
    return reply(503, { error: "Only the Alchemy Base Mainnet HTTPS endpoint is accepted" });
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return reply(413, { error: "Request too large" });
  let rpc;
  try { rpc = JSON.parse(raw); } catch { return reply(400, { error: "Invalid JSON" }); }
  if (!rpc || typeof rpc !== "object" || Array.isArray(rpc) || rpc.jsonrpc !== "2.0" ||
      !["string", "number"].includes(typeof rpc.id) || !ALLOWED_METHODS.has(rpc.method) ||
      !validateParams(rpc.method, rpc.params ?? [])) {
    return reply(400, { error: "Unsupported or invalid read-only JSON-RPC request" });
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: rpc.id, method: rpc.method, params: rpc.params ?? [] })
    });
    if (!upstream.ok) return reply(502, { error: "Blockchain RPC provider returned an error", upstreamStatus: upstream.status });
    const result = await upstream.json();
    if (result.error) return reply(502, { jsonrpc: "2.0", id: rpc.id, error: { code: result.error.code, message: "Blockchain RPC request failed" } });
    if (rpc.method === "eth_chainId" && result.result?.toLowerCase() !== "0x2105") {
      return reply(502, { error: "Configured RPC is not Base Mainnet (chain ID 8453)" });
    }
    return reply(200, result);
  } catch (error) {
    console.error("Base RPC proxy failure", error);
    return reply(502, { error: "Unable to reach Base Mainnet RPC" });
  }
};
