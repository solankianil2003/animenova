import { handleTvCastRequest } from "../lib/tvCastPlugin.js";

export default async function handler(req, res) {
  const urlObj = new URL(req.url || "/", "http://localhost");
  const subPath = urlObj.searchParams.get("__path") || "/";
  urlObj.searchParams.delete("__path");
  const qs = urlObj.searchParams.toString();
  const normalizedPath = subPath.startsWith("/") ? subPath : `/${subPath}`;
  req.url = qs ? `${normalizedPath}?${qs}` : normalizedPath;
  return handleTvCastRequest(req, res);
}
