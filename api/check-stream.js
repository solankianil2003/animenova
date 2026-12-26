import { handleCheckStream } from "../lib/checkStream.js";

export default async function handler(req, res) {
  return handleCheckStream(req, res);
}
