const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, MCP-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "MCP-Protocol-Version, MCP-Session-Id",
  "Vary": "Origin"
};

const SERVER_INFO = {
  name: "Yuu-Nova",
  version: "0.3.1"
};

const TOOLS = [
  {
    name: "search_songs",
    description: "Search QQ Music for songs by keyword. Returns song metadata including songmid for lyric lookup.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Song title, artist, or keyword" },
        page: { type: "integer", minimum: 1, default: 1 },
        limit: { type: "integer", minimum: 1, maximum: 20, default: 10 }
      },
      required: ["keyword"],
      additionalProperties: false
    }
  },
  {
    name: "get_lyrics",
    description: "Get lyrics for a QQ Music song using its songmid, usually obtained from search_songs.",
    inputSchema: {
      type: "object",
      properties: {
        songmid: { type: "string", description: "QQ Music songmid returned by search_songs" }
      },
      required: ["songmid"],
      additionalProperties: false
    }
  }
];

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}

function rpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id, error };
}

function resolveAiIdentity(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const match = authorization.match(/^Bearer\\s+(.+)$/i);
  if (!match) return { ok: false, status: 401, error: "Missing bearer token" };

  if (!env || !env.AI_IDENTITY_TOKENS) {
    return { ok: false, status: 503, error: "AI identity authentication is not configured" };
  }

  let tokenMap;
  try {
    tokenMap = JSON.parse(env.AI_IDENTITY_TOKENS);
  } catch {
    return { ok: false, status: 500, error: "AI identity configuration is invalid" };
  }

  if (!tokenMap || typeof tokenMap !== "object" || Array.isArray(tokenMap)) {
    return { ok: false, status: 500, error: "AI identity configuration is invalid" };
  }

  const identityId = tokenMap[match[1]];
  if (typeof identityId !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(identityId)) {
    return { ok: false, status: 401, error: "Invalid bearer token" };
  }

  return { ok: true, identityId };
}

async function qqSearch(keyword, page = 1, limit = 10) {
  if (typeof keyword !== "string" || !keyword.trim()) {
    throw new Error("keyword must be a non-empty string");
  }

  const upstream = new URL("https://c.y.qq.com/soso/fcgi-bin/client_search_cp");
  upstream.search = new URLSearchParams({
    w: keyword.trim(),
    p: String(Math.max(1, Number(page) || 1)),
    n: String(Math.min(20, Math.max(1, Number(limit) || 10))),
    format: "json",
    inCharset: "utf8",
    outCharset: "utf-8",
    platform: "yqq.json",
    needNewCode: "0"
  }).toString();

  const response = await fetch(upstream.toString(), {
    headers: {
      "Referer": "https://y.qq.com/",
      "User-Agent": "Mozilla/5.0"
    }
  });

  if (!response.ok) throw new Error("QQ Music search upstream returned HTTP " + response.status);
  return await response.json();
}

async function qqLyrics(songmid) {
  if (typeof songmid !== "string" || !/^[a-zA-Z0-9]+$/.test(songmid)) {
    throw new Error("songmid is invalid");
  }

  const upstream = new URL("https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg");
  upstream.search = new URLSearchParams({
    songmid,
    format: "json",
    nobase64: "1",
    g_tk: "5381"
  }).toString();

  const response = await fetch(upstream.toString(), {
    headers: {
      "Referer": "https://y.qq.com/",
      "User-Agent": "Mozilla/5.0"
    }
  });

  if (!response.ok) throw new Error("QQ Music lyric upstream returned HTTP " + response.status);
  return await response.json();
}

async function callTool(name, args = {}) {
  if (name === "search_songs") {
    const data = await qqSearch(args.keyword, args.page, args.limit);
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: data,
      isError: false
    };
  }

  if (name === "get_lyrics") {
    const data = await qqLyrics(args.songmid);
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: data,
      isError: false
    };
  }

  throw new Error("Unknown tool: " + name);
}

function isNotification(message) {
  return message && typeof message === "object" && !Object.prototype.hasOwnProperty.call(message, "id");
}

async function handleRpc(message) {
  const id = message && Object.prototype.hasOwnProperty.call(message, "id") ? message.id : null;

  if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(id, -32600, "Invalid Request");
  }

  const params = message.params || {};

  if (message.method === "initialize") {
    const requested = params.protocolVersion || "2025-03-26";
    const supported = ["2025-11-25", "2025-06-18", "2025-03-26"];
    const protocolVersion = supported.includes(requested) ? requested : "2025-11-25";

    return rpcResult(id, {
      protocolVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: "Yuu-Nova provides QQ Music song search and lyric lookup. It does not define or manage the AI client's persona."
    });
  }

  if (message.method === "notifications/initialized") {
    return null;
  }

  if (message.method === "ping") {
    return rpcResult(id, {});
  }

  if (message.method === "tools/list") {
    return rpcResult(id, { tools: TOOLS });
  }

  if (message.method === "tools/call") {
    const name = params.name;
    try {
      const result = await callTool(name, params.arguments || {});
      return rpcResult(id, result);
    } catch (error) {
      return rpcResult(id, {
        content: [{ type: "text", text: error.message || "Tool execution failed" }],
        isError: true
      });
    }
  }

  return rpcError(id, -32601, "Method not found: " + message.method);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({
        name: SERVER_INFO.name,
        status: "online",
        version: SERVER_INFO.version,
        features: ["qq_music_search", "qq_music_lyrics", "mcp_streamable_http"],
        mcpEndpoint: url.origin + "/mcp"
      });
    }

    if (url.pathname === "/api/identity" && request.method === "GET") {
      const identity = resolveAiIdentity(request, env);
      if (!identity.ok) return json({ error: identity.error }, identity.status);
      return json({
        name: SERVER_INFO.name,
        authenticated: true,
        aiIdentityId: identity.identityId
      });
    }

    if (url.pathname === "/api/search" && request.method === "GET") {
      const keyword = url.searchParams.get("keyword");
      if (!keyword) return json({ error: "Missing keyword" }, 400);
      try {
        return json({ name: SERVER_INFO.name, type: "search", data: await qqSearch(keyword, url.searchParams.get("page"), url.searchParams.get("limit")) });
      } catch (error) {
        return json({ error: error.message }, 502);
      }
    }

    if (url.pathname === "/api/lyric" && request.method === "GET") {
      const songmid = url.searchParams.get("songmid");
      if (!songmid) return json({ error: "Missing songmid" }, 400);
      try {
        return json({ name: SERVER_INFO.name, type: "lyric", songmid, data: await qqLyrics(songmid) });
      } catch (error) {
        return json({ error: error.message }, 502);
      }
    }

    if (url.pathname === "/mcp") {
      const identity = resolveAiIdentity(request, env);
      if (!identity.ok) return json({ error: identity.error }, identity.status);

      if (request.method !== "POST") {
        return json({ error: "MCP endpoint accepts POST requests. Use Streamable HTTP." }, 405, { "Allow": "POST, OPTIONS" });
      }

      const contentType = request.headers.get("Content-Type") || "";
      if (!contentType.includes("application/json")) {
        return json({ error: "Content-Type must be application/json" }, 415);
      }

      let message;
      try {
        message = await request.json();
      } catch {
        return json(rpcError(null, -32700, "Parse error"), 400);
      }

      if (Array.isArray(message)) {
        return json(rpcError(null, -32600, "Batch requests are not supported"), 400);
      }

      const response = await handleRpc(message);
      if (response === null || isNotification(message)) {
        return new Response(null, { status: 202, headers: CORS });
      }

      return json(response, 200, {
        "MCP-Protocol-Version": "2025-11-25"
      });
    }

    return json({ name: SERVER_INFO.name, error: "Not Found" }, 404);
  }
};
