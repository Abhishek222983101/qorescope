import { ReceiptInputSchema } from "@qorescope/core";
import { handle } from "@/lib/api";
import { problem } from "@/lib/problem";
import { verifySupplied } from "@/lib/receipts";

export const maxDuration = 30;
const MAX_BYTES = 64 * 1024;

/** Verify a receipt you send: a pasted one, or one the verify page tampered with. Nothing is stored. */
export async function POST(req: Request) {
  return handle(req, { policy: "receiptVerify", cache: "no-store", key: "verify" }, async () => {
    if (!(req.headers.get("content-type") ?? "").includes("application/json")) return problem(415, "unsupported-media-type", "Send application/json");
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES) return problem(413, "too-large", "Body too large", `A receipt is a few kilobytes; the limit is ${MAX_BYTES} bytes.`);
    const text = await req.text();
    if (text.length > MAX_BYTES) return problem(413, "too-large", "Body too large", `A receipt is a few kilobytes; the limit is ${MAX_BYTES} bytes.`);
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return problem(400, "bad-json", "That is not valid JSON");
    }
    const body = (json && typeof json === "object" && "receipt" in json ? (json as { receipt: unknown }).receipt : json) as unknown;
    const parsed = ReceiptInputSchema.safeParse(body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return problem(400, "bad-receipt", "That is not a settlement receipt", `${first?.path.join(".") || "receipt"}: ${first?.message ?? "invalid"}.`);
    }
    return verifySupplied(parsed.data);
  });
}
