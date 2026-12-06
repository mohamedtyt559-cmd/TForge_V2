Deno.serve(async (request: Request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "*",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const reqUrl = new URL(request.url);
  if (reqUrl.pathname !== "/download") {
    return new Response("T FORGE Deno Proxy Active", {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const target = reqUrl.searchParams.get("url");
  const customName = reqUrl.searchParams.get("name") || "tforge-file";

  if (!target) {
    return new Response("Missing url parameter", { status: 400, headers: corsHeaders });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return new Response("Invalid url", { status: 400, headers: corsHeaders });
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return new Response("Unsupported protocol", { status: 400, headers: corsHeaders });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: { "User-Agent": "T-FORGE-Downloader/1.0" },
      redirect: "follow",
    });

    if (!upstream.ok) {
      return new Response(`Upstream error: ${upstream.status}`, {
        status: upstream.status,
        headers: corsHeaders,
      });
    }

    const headers = new Headers(upstream.headers);
    Object.entries(corsHeaders).forEach(([k, v]) => headers.set(k, v));

    const cleanName = String(customName).replace(/["\r\n]/g, "_");
    if (!headers.get("Content-Disposition")) {
      headers.set("Content-Disposition", `attachment; filename="${cleanName}"`);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(`Proxy error: ${msg}`, {
      status: 502,
      headers: corsHeaders,
    });
  }
});
