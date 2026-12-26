const CATEGORY_LABELS = {
  issue: "🐛 Issue / Bug Report",
  request: "🎬 Anime Request",
  suggestion: "💡 Improvement Suggestion",
  other: "💬 General Feedback",
};

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 16384) raw = raw.slice(0, 16384);
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
    return;
  }

  const body = await readJsonBody(req);
  const categoryKey = CATEGORY_LABELS[body?.category] ? body.category : "other";
  const categoryLabel = CATEGORY_LABELS[categoryKey];
  const message = String(body?.message || "").trim().slice(0, 1200);
  const contact = String(body?.contact || "").trim().slice(0, 120);
  const pageUrl = String(body?.pageUrl || "").trim().slice(0, 300);
  const device = String(body?.device || "").trim().slice(0, 60);
  const username = String(body?.username || "").trim().slice(0, 60);

  if (message.length < 5) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        ok: false,
        error: "Please write at least 5 characters so we can understand your feedback.",
      })
    );
    return;
  }

  const country = String(
    req.headers["x-vercel-ip-country"] || req.headers["cf-ipcountry"] || "LOCAL"
  )
    .toUpperCase()
    .slice(0, 8);

  const lines = [
    `📩 <b>New Animenova User Feedback</b>`,
    `🏷️ <b>Type:</b> ${escapeHtml(categoryLabel)}`,
    ``,
    `📝 <b>Message:</b>`,
    escapeHtml(message),
    ``,
    pageUrl ? `🔗 <b>Page:</b> ${escapeHtml(pageUrl)}` : null,
    username ? `👤 <b>User:</b> ${escapeHtml(username)}` : null,
    contact ? `📞 <b>Contact:</b> ${escapeHtml(contact)}` : null,
    `🌍 <b>Country:</b> ${escapeHtml(country)}${device ? ` | 📱 ${escapeHtml(device)}` : ""}`,
  ].filter((line) => line !== null);

  const telegramText = lines.join("\n");
  const botToken = process.env.TELEGRAM_BOT_TOKEN || "";
  const chatId = process.env.TELEGRAM_CHAT_ID || "";

  if (!botToken || !chatId) {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        ok: true,
        delivered: false,
        note: "Saved in local mode (Telegram env vars are active on Vercel production).",
      })
    );
    return;
  }

  try {
    const tgRes = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: telegramText,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );
    const tgJson = await tgRes.json();
    if (!tgJson?.ok) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          ok: false,
          error: "Could not deliver message right now. Please try again shortly.",
        })
      );
      return;
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true, delivered: true }));
  } catch {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        ok: false,
        error: "Network error while sending feedback. Please try again.",
      })
    );
  }
}
