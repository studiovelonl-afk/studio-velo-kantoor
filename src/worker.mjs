import { handleEdgeRequest } from "./edge-api.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleEdgeRequest(request, { env });
    }
    if (env?.ASSETS?.fetch) {
      const asset = await env.ASSETS.fetch(request);
      const headers = new Headers(asset.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("X-Frame-Options", "DENY");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      return new Response(asset.body, { status: asset.status, headers });
    }
    return new Response("Niet gevonden", { status: 404 });
  }
};
