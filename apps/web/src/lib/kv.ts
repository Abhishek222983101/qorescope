import { Redis } from "@upstash/redis";

let redis: Redis | null | undefined;

/** The shared Upstash client (Vercel KV env names), or null when it is not configured (local dev). */
export function kv(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}
