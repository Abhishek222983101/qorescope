import { problem } from "./problem";

/** Reads a small JSON body with a hard size cap. Returns the parsed value or a ready-made problem response. */
export async function readJson(req: Request, maxBytes = 16 * 1024): Promise<unknown | Response> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return problem(415, "unsupported-media-type", "Send application/json");
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return problem(413, "too-large", "Body too large");
  const text = await req.text();
  if (text.length > maxBytes) return problem(413, "too-large", "Body too large");
  try {
    return JSON.parse(text);
  } catch {
    return problem(400, "bad-json", "That is not valid JSON");
  }
}
