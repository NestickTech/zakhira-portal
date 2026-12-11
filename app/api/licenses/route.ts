import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const maxBatchSize = 500;

type Body = { quantity?: unknown; plan?: unknown; plan_id?: unknown; client_id?: unknown; client_name?: unknown; duration?: unknown };
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function calculateExpiry(issued: Date, duration: string) {
  if (duration === "lifetime") return null;
  const match = /^(minutes|hours|days|months):(\d+)$/.exec(duration);
  if (!match) return null;
  const amount = Number(match[2]);
  const expiry = new Date(issued);
  if (match[1] === "minutes") expiry.setMinutes(expiry.getMinutes() + amount);
  if (match[1] === "hours") expiry.setHours(expiry.getHours() + amount);
  if (match[1] === "days") expiry.setDate(expiry.getDate() + amount);
  if (match[1] === "months") return addMonths(issued, amount).toISOString();
  return expiry.toISOString();
}

function makeCode(plan: string) {
  const prefix = plan.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "KEY";
  const token = randomBytes(8).toString("hex").toUpperCase();
  return `ZKH-${prefix}-${new Date().getFullYear()}-${token.slice(0, 4)}-${token.slice(4, 8)}`;
}

function hashLicenseKey(key: string) {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

function errorInfo(error: unknown) {
  const value = typeof error === "object" && error !== null ? error as Record<string, unknown> : {};
  return {
    message: typeof value.message === "string" ? value.message : error instanceof Error ? error.message : "Unknown Supabase error.",
    code: typeof value.code === "string" ? value.code : null,
    details: typeof value.details === "string" ? value.details : null,
    hint: typeof value.hint === "string" ? value.hint : null,
  };
}

export async function GET() {
  try {
    console.info("[api/licenses][GET] Loading licenses from Supabase...");
    const { data, error } = await supabase
      .from("licenses")
      .select("*, license_clients(company_name), license_plans(name)")
      .order("issued_at", { ascending: false });
    if (error) {
      const info = errorInfo(error);
      console.error("[api/licenses][GET] Supabase query error:", info);
      return NextResponse.json({ error: info.message, code: info.code, details: info.details, hint: info.hint }, { status: 500 });
    }

    const records = (data ?? []).map((row) => {
      const client = Array.isArray(row.license_clients) ? row.license_clients[0] : row.license_clients;
      const plan = Array.isArray(row.license_plans) ? row.license_plans[0] : row.license_plans;
      return {
        id: row.id,
        code: row.license_key ?? row.code ?? row.key ?? "",
        client: client?.company_name ?? "Unassigned",
        clientId: row.client_id,
        plan: plan?.name ?? row.plan_name ?? row.plan ?? "Basic",
        planId: row.plan_id,
        issuedAt: row.issued_at,
        expiresAt: row.expires_at,
        activatedAt: row.activated_at,
        revokedAt: row.revoked_at,
      };
    });
    console.info(`[api/licenses][GET] Loaded ${records.length} license record(s).`);
    return NextResponse.json(records);
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/licenses][GET] Unexpected error:", info);
    return NextResponse.json({ error: info.message, code: info.code, details: info.details, hint: info.hint }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Body;
    const plan = text(body.plan) || "Basic";
    const quantity = Number(body.quantity ?? 1);
    const duration = text(body.duration) || "12";
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxBatchSize) {
      return NextResponse.json({ error: `Quantity must be between 1 and ${maxBatchSize}.` }, { status: 400 });
    }
    const issued = new Date();
    const expires_at = calculateExpiry(issued, duration);
    if (expires_at === null && duration !== "lifetime") {
      return NextResponse.json({ error: "Invalid license duration." }, { status: 400 });
    }
    let clientId = text(body.client_id) || null;
    if (!clientId && text(body.client_name)) {
      const { data: client, error: clientError } = await supabase
        .from("license_clients")
        .select("id")
        .eq("company_name", text(body.client_name))
        .maybeSingle();
      if (clientError) throw clientError;
      if (!client) return NextResponse.json({ error: "Selected client was not found." }, { status: 404 });
      clientId = client.id;
    }
    let planId = text(body.plan_id) || null;
    if (!planId) {
      const { data: planRow, error: planError } = await supabase
        .from("license_plans")
        .select("id")
        .eq("name", plan)
        .maybeSingle();
      if (planError) throw planError;
      if (!planRow) return NextResponse.json({ error: `Selected plan "${plan}" was not found.` }, { status: 404 });
      planId = planRow.id;
    }
    const rows = Array.from({ length: quantity }, () => {
      const licenseKey = makeCode(plan);
      return {
      license_key: licenseKey,
      license_key_hash: hashLicenseKey(licenseKey),
      license_key_prefix: licenseKey.split("-").slice(0, 2).join("-"),
      client_id: clientId,
      plan_id: planId,
      issued_at: issued.toISOString(),
      expires_at,
      activated_at: null,
      revoked_at: null,
      };
    });
    const { data, error } = await supabase.from("licenses").insert(rows).select("*");
    if (error) throw error;
    return NextResponse.json(data ?? [], { status: 201 });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/licenses][POST] Supabase error:", info);
    return NextResponse.json({ error: info.message, code: info.code, details: info.details, hint: info.hint }, { status: 500 });
  }
}
