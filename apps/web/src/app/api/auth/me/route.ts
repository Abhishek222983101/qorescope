import { handle } from "@/lib/api";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

export async function GET(req: Request) {
  return handle(req, { policy: "read", cache: "private, no-store", key: "me" }, async () => {
    const address = await sessionAddress(req);
    return address ? { address } : problem(401, "not-signed-in", "Not signed in");
  });
}
