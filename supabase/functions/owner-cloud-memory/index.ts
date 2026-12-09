import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://trtt-voyage.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
};

function keyFromEnv(jsonName: string, legacyName: string): string {
  const raw = Deno.env.get(jsonName);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed.default) return parsed.default;
  }
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  throw new Error("Required Supabase key is not configured");
}

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    if (!url) return reply({ error: "Service configuration unavailable" }, 500);

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return reply({ error: "Authentication required" }, 401);

    const publishableKey = keyFromEnv("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
    const secretKey = keyFromEnv("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");

    const authClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user || !user.email || !user.email_confirmed_at) {
      return reply({ error: "A verified Owner sign-in is required" }, 401);
    }

    const email = user.email.toLowerCase();
    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: owner, error: ownerError } = await admin
      .schema("memory").from("owner_allowlist")
      .select("email").eq("email", email).eq("enabled", true).maybeSingle();

    if (ownerError || !owner) return reply({ error: "Owner access denied" }, 403);

    const body = await req.json();
    const action = body?.action;
    const db = admin.schema("memory");

    if (action === "list") {
      let query = db.from("records").select("id,namespace,record_key,summary,classification,status,version,created_at,updated_at").order("updated_at", { ascending: false }).limit(200);
      if (body.namespace) query = query.eq("namespace", String(body.namespace));
      const { data, error } = await query;
      if (error) throw error;
      return reply({ ok: true, owner: email, records: data });
    }

    if (action === "get") {
      if (!body.namespace || !body.record_key) return reply({ error: "namespace and record_key are required" }, 400);
      const { data, error } = await db.from("records").select("*")
        .eq("namespace", String(body.namespace)).eq("record_key", String(body.record_key)).maybeSingle();
      if (error) throw error;
      if (!data) return reply({ error: "Record not found" }, 404);
      const { data: versions, error: versionError } = await db.from("record_versions")
        .select("version,summary,content,change_reason,created_at").eq("record_id", data.id)
        .order("version", { ascending: true });
      if (versionError) throw versionError;
      return reply({ ok: true, owner: email, record: data, versions });
    }

    if (action === "upsert") {
      const namespace = String(body.namespace ?? "").trim();
      const record_key = String(body.record_key ?? "").trim();
      const summary = String(body.summary ?? "").trim();
      if (!namespace || !record_key || !summary || body.content === undefined) {
        return reply({ error: "namespace, record_key, summary and content are required" }, 400);
      }
      if (namespace.length > 120 || record_key.length > 200 || summary.length > 1000) {
        return reply({ error: "Input exceeds allowed length" }, 400);
      }
      const { data, error } = await db.rpc("owner_upsert_record", {
        p_namespace: namespace,
        p_record_key: record_key,
        p_summary: summary,
        p_content: body.content,
        p_classification: body.classification ?? "internal",
        p_provenance: "owner-approved",
        p_change_reason: String(body.change_reason ?? "Owner memory write").slice(0, 500),
        p_actor: email,
      });
      if (error) throw error;
      return reply({ ok: true, owner: email, record: data });
    }

    if (action === "archive") {
      const namespace = String(body.namespace ?? "").trim();
      const record_key = String(body.record_key ?? "").trim();
      if (!namespace || !record_key) return reply({ error: "namespace and record_key are required" }, 400);
      const { data, error } = await db.rpc("owner_archive_record", {
        p_namespace: namespace, p_record_key: record_key, p_actor: email,
      });
      if (error) throw error;
      return reply({ ok: true, owner: email, record: data });
    }

    if (action === "audit") {
      const { data, error } = await db.from("audit_events").select("*")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return reply({ ok: true, owner: email, events: data });
    }

    return reply({ error: "Unsupported action. Use list, get, upsert, archive or audit." }, 400);
  } catch (_error) {
    return reply({ error: "Request failed. Check input and service logs; no secret details are exposed." }, 400);
  }
});
