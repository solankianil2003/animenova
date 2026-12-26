const ALLOWED_HOSTS = ["megaplay.buzz", "vidwish.live"];

export async function handleCheckStream(req, res) {
  res.setHeader("Content-Type", "application/json");
  const urlObj = new URL(req.url || "/", "http://localhost");
  const targetUrl = urlObj.searchParams.get("url") || "";

  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, available: false, reason: "Invalid URL" }));
    return;
  }

  if (!ALLOWED_HOSTS.includes(parsed.hostname.toLowerCase())) {
    res.statusCode = 403;
    res.end(JSON.stringify({ ok: false, available: false, reason: "Host not allowed" }));
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const upstream = await fetch(targetUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ok: true,
          available: false,
          status: upstream.status,
          reason:
            upstream.status === 404
              ? "404 Not Found"
              : upstream.status === 403 || upstream.status === 451
              ? "Blocked / Copyright Removed"
              : `Server Error (${upstream.status})`,
        })
      );
      return;
    }

    const snippet = (await upstream.text()).slice(0, 4000).toLowerCase();
    const blockedPattern =
      /404 not found|video not found|file was deleted|removed due to copyright|dmca/i;

    if (blockedPattern.test(snippet)) {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ok: true,
          available: false,
          status: 404,
          reason: "Stream removed or not found on this server",
        })
      );
      return;
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, available: true, status: upstream.status }));
  } catch {
    // If check times out or network fails, allow iframe to try loading normally
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, available: true, status: 0 }));
  }
}
