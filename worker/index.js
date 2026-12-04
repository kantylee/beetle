// Cloudflare Worker + Durable Object (WebSocket Hibernation API) — Beetle Terrarium
// 每個甲蟲缸房間對應獨立的 BeetleRoom Durable Object，支援多支手機即時投果凍、逗蟲毛刷、誘蟲手電筒與保濕噴霧

import { DurableObject } from "cloudflare:workers";

function sanitizeRoom(raw) {
  const clean = String(raw || "DEFAULT").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return clean || "DEFAULT";
}

export class BeetleRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const upgradeHeader = request.headers.get("Upgrade");
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const role = url.searchParams.get("role") === "jar" ? "jar" : "tank";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server, [role]);
    this._broadcastPresence();

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string") return;
    let msg;
    try { msg = JSON.parse(message); } catch { return; }

    if (msg.type === "_ping") {
      try { ws.send(JSON.stringify({ type: "_pong" })); } catch {}
      return;
    }

    const tags = this.ctx.getTags(ws);
    const senderRole = tags.includes("jar") ? "jar" : "tank";
    const target = msg.to === "all" ? "all" : (msg.to || (senderRole === "jar" ? "tank" : "jar"));
    const serialized = JSON.stringify({
      id: msg.id,
      from: senderRole,
      type: msg.type,
      payload: msg.payload || {},
      ts: Date.now(),
    });

    const targets = target === "all"
      ? this.ctx.getWebSockets()
      : this.ctx.getWebSockets(target);

    for (const sock of targets) {
      if (sock === ws) continue;
      try { sock.send(serialized); } catch {}
    }
  }

  webSocketClose(ws, code, reason) {
    try { ws.close(code, reason); } catch {}
    this._broadcastPresence();
  }

  webSocketError(ws) {
    try { ws.close(1011, "WebSocket error"); } catch {}
    this._broadcastPresence();
  }

  _broadcastPresence() {
    const tanks = this.ctx.getWebSockets("tank").length;
    const jars = this.ctx.getWebSockets("jar").length;
    const payload = JSON.stringify({
      type: "presence",
      payload: { tanks, jars },
      ts: Date.now(),
    });

    for (const sock of this.ctx.getWebSockets()) {
      try { sock.send(payload); } catch {}
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/cf-info") {
      return Response.json({
        mode: "cloudflare-ws",
        roomRelay: true,
      }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (url.pathname === "/ws") {
      const room = sanitizeRoom(url.searchParams.get("room"));
      return env.BEETLE_ROOM.getByName(room).fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
