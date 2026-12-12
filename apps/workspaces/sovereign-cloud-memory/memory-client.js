export const OWNER_EMAIL = "engrtaher2017@gmail.com";
export const SUPABASE_URL = "https://iqmnjkjswzwovuastvet.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_F9z-BPC8oxz6LVlGvuMNyg_WxpUrPJY";
export const MEMORY_FUNCTION = "owner-cloud-memory";

export function isOwnerEmail(value) {
  return typeof value === "string" && value.trim().toLowerCase() === OWNER_EMAIL;
}

export function parseMemoryJson(raw) {
  try {
    return { ok: true, value: JSON.parse(raw), error: null };
  } catch (error) {
    return { ok: false, value: null, error: error instanceof Error ? error.message : "Invalid JSON" };
  }
}

export function buildActionBody(action, fields = {}) {
  const allowed = new Set(["list", "get", "upsert", "archive", "audit"]);
  if (!allowed.has(action)) throw new TypeError("Unsupported memory action");
  return { action, ...fields };
}

export async function invokeMemoryFunction(client, action, fields = {}) {
  const body = buildActionBody(action, fields);
  const { data, error } = await client.functions.invoke(MEMORY_FUNCTION, { body });
  if (error) {
    const message = data?.error || error.message || "Memory API request failed";
    throw new Error(message);
  }
  if (!data || data.ok !== true) throw new Error(data?.error || "Unexpected memory API response");
  return data;
}