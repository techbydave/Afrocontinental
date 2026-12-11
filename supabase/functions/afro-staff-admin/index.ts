// Afro Continental — owner-only staff login management.
// Deployed as the Supabase Edge Function "afro-staff-admin".
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const env = (k: string) => Deno.env.get(k) || "";
    const fromJson = (k: string) => { try { const o = JSON.parse(env(k) || "{}"); return o.default || Object.values(o)[0] || ""; } catch { return ""; } };
    const url = env("SUPABASE_URL");
    const anon = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY") || fromJson("SUPABASE_PUBLISHABLE_KEYS");
    const service = env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SECRET_KEY") || fromJson("SUPABASE_SECRET_KEYS");
    if (!url || !anon || !service) return json({ error: "Server keys missing in the Edge Function environment." }, 500);
    const authHeader = req.headers.get("Authorization") ?? "";

    // Who is calling? Must be an active owner.
    const asUser = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
    const { data: { user: me } } = await asUser.auth.getUser();
    if (!me) return json({ error: "Please sign in again." }, 401);
    const { data: role } = await asUser.rpc("afro_role");
    if (role !== "owner") return json({ error: "Only the owner can manage logins." }, 403);

    const admin = createClient(url, service, { auth: { persistSession: false } });
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!email.includes("@")) return json({ error: "Missing username or email." }, 400);
    // Protected logins can't be changed or removed from the dashboard.
    const PROTECTED = ["dave@techbydave.com"];
    if (PROTECTED.includes(email)) return json({ error: "This login is protected and can't be changed." }, 403);

    const findUser = async () => {
      for (let page = 1; page <= 20; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const u = data.users.find((x) => x.email?.toLowerCase() === email);
        if (u) return u;
        if (data.users.length < 200) return null;
      }
      return null;
    };
    const checkPw = (pw: unknown) => typeof pw === "string" && pw.length >= 6;

    if (body.action === "create") {
      if (!checkPw(body.password)) return json({ error: "Password must be at least 6 characters." }, 400);
      const r = ["owner", "manager", "staff"].includes(body.role) ? body.role : "staff";
      const { error: e1 } = await admin.from("afro_staff").upsert({ email, name: body.name || null, role: r, active: true });
      if (e1) throw e1;
      const existing = await findUser();
      if (existing) {
        const { error } = await admin.auth.admin.updateUserById(existing.id, { password: body.password, email_confirm: true });
        if (error) throw error;
        return json({ ok: true, updated: true });
      }
      const { error } = await admin.auth.admin.createUser({ email, password: body.password, email_confirm: true });
      if (error) throw error;
      return json({ ok: true });
    }

    if (body.action === "set_password") {
      if (!checkPw(body.password)) return json({ error: "Password must be at least 6 characters." }, 400);
      const { data: staff } = await admin.from("afro_staff").select("email").eq("email", email).maybeSingle();
      if (!staff) return json({ error: "That login isn't on the team list." }, 404);
      const u = await findUser();
      if (u) {
        const { error } = await admin.auth.admin.updateUserById(u.id, { password: body.password, email_confirm: true });
        if (error) throw error;
      } else {
        const { error } = await admin.auth.admin.createUser({ email, password: body.password, email_confirm: true });
        if (error) throw error;
      }
      return json({ ok: true });
    }

    if (body.action === "delete") {
      if (email === (me.email ?? "").toLowerCase()) return json({ error: "You can't remove yourself." }, 400);
      const u = await findUser();
      if (u) { const { error } = await admin.auth.admin.deleteUser(u.id); if (error) throw error; }
      const { error } = await admin.from("afro_staff").delete().eq("email", email);
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return json({ error: (e as Error)?.message ?? String(e) }, 500);
  }
});
