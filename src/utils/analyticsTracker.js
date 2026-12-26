const VISITOR_ID_KEY = "animenova_visitor_id_v1";

function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/**
 * Sends a lightweight non-blocking visit ping to /api/analytics
 * for daily unique-visitor + country reporting on Telegram.
 */
export function trackDailyVisit(pathname) {
  if (typeof window === "undefined") return;
  try {
    const visitorId = getOrCreateVisitorId();
    const payload = JSON.stringify({
      visitorId,
      path: pathname || window.location.pathname || "/",
    });

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Ignore client network/privacy errors
  }
}
