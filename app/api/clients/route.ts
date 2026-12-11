import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type ClientBody = {
  company_name?: unknown;
  contact_name?: unknown;
  email?: unknown;
  phone?: unknown;
  partner_name?: unknown;
  payment_status?: unknown;
  plan?: unknown;
  // Intentionally ignored: license assignment and validity are managed by
  // the License Keys page and its assignment route.
  license_key?: unknown;
  start_date?: unknown;
  expiry_date?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function profilePayload(body: ClientBody, mode: "create" | "update") {
  const company_name = text(body.company_name);
  const email = text(body.email);
  if (!company_name || !email) return { error: "Company name and email are required." } as const;

  return {
    company_name,
    contact_name: text(body.contact_name),
    email,
    phone: text(body.phone),
    partner_name: text(body.partner_name) || null,
    // Add Client no longer exposes payment input. New records use the normal
    // paid default; payment remains editable from the Edit Client dialog.
    ...(mode === "create"
      ? { payment_status: "Paid" as const }
      : {
          payment_status: ["Paid", "Unpaid", "Overdue"].includes(text(body.payment_status))
            ? text(body.payment_status)
            : "Unpaid",
        }),
    plan: text(body.plan) || "Basic",
  };
}

export async function GET() {
  const { data: clients, error } = await supabase
    .from("license_clients")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[api/clients][GET] Supabase error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Read assignments directly from licenses; no denormalized sync or trigger
  // is needed for the Clients page.
  const { data: licenses, error: licensesError } = await supabase
    .from("licenses")
    .select("*")
    .not("client_id", "is", null)
    .order("updated_at", { ascending: false });
  if (licensesError) {
    console.error("[api/clients][GET] License assignment lookup error:", licensesError);
    return NextResponse.json({ error: licensesError.message }, { status: 500 });
  }

  const latestLicenseByClient = new Map<string, NonNullable<typeof licenses>[number]>();
  for (const license of licenses ?? []) {
    const row = license as Record<string, unknown>;
    const clientId = typeof row.client_id === "string" ? row.client_id : "";
    if (!clientId || row.revoked_at || latestLicenseByClient.has(clientId)) continue;
    latestLicenseByClient.set(clientId, license);
  }

  const result = (clients ?? []).map((client) => {
    const license = latestLicenseByClient.get(client.id);
    if (!license) {
      return {
        ...client,
        license_key: null,
        start_date: null,
        expiry_date: null,
      };
    }
    const row = license as Record<string, unknown>;
    const licenseKey = [row.code, row.license_key, row.key, row.licenseKey]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0) ?? null;
    const plan = [row.plan_name, row.plan]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0);
    return {
      ...client,
      license_key: licenseKey,
      plan: plan ?? client.plan ?? "Basic",
      start_date: row.issued_at ?? row.start_date ?? null,
      expiry_date: row.expires_at ?? row.expiry_date ?? null,
    };
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  try {
    const parsed = profilePayload(await request.json() as ClientBody, "create");
    if ("error" in parsed) return NextResponse.json(parsed, { status: 400 });
    const { data, error } = await supabase
      .from("license_clients")
      .insert(parsed)
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create client.";
    console.error("[api/clients][POST] Supabase error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
