import { handleHindiStreamRequest } from "../lib/hindiStream.js";

export default async function handler(req, res) {
  return handleHindiStreamRequest(req, res);
}
