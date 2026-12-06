export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const target = req.query?.url;
  const customName = req.query?.name || "tforge-file";

  if (!target) {
    return res.status(400).send("Missing url parameter");
  }

  let parsed;
  try {
    parsed = new URL(String(target));
  } catch {
    return res.status(400).send("Invalid url");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return res.status(400).send("Unsupported protocol");
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: { "User-Agent": "T-FORGE-Downloader/1.0" },
      redirect: "follow",
    });

    if (!upstream.ok) {
      return res.status(upstream.status).send(`Upstream error: ${upstream.status}`);
    }

    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      res.setHeader("Content-Type", contentType);
    }

    const cleanName = String(customName).replace(/["\r\n]/g, "_");
    const disposition = upstream.headers.get("content-disposition") || `attachment; filename="${cleanName}"`;
    res.setHeader("Content-Disposition", disposition);

    res.status(upstream.status);
    const buffer = Buffer.from(await upstream.arrayBuffer());
    return res.send(buffer);
  } catch (err) {
    return res.status(502).send(`Proxy error: ${err.message}`);
  }
}
