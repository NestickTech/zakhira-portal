import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type PartnerBody = {
  name?: unknown;
  type?: unknown;
  contact?: unknown;
  email?: unknown;
  phone?: unknown;
  company?: unknown;
  commissionRate?: unknown;
  paymentTerms?: unknown;
  status?: unknown;
  since?: unknown;
  notes?: unknown;
};

type DbPartner = {
  id: string; name: string; type: string; contact: string; email: string; phone: string;
  company: string; commission_rate: number; payment_terms: string; revenue: number;
  commission_earned: number; commission_pending: number; status: string; since: string; notes: string;
};

type DbClient = { company_name: string; partner_name: string | null };

function errorInfo(error: unknown) {
  const value = typeof error === "object" && error !== null ? error as Record<string, unknown> : {};
  return {
    message: typeof value.message === "string" ? value.message : error instanceof Error ? error.message : "Unexpected server error.",
    details: typeof value.details === "string" ? value.details : null,
    hint: typeof value.hint === "string" ? value.hint : null,
    code: typeof value.code === "string" ? value.code : null,
  };
}

function toPartner(partner: DbPartner, clients: DbClient[]) {
  return {
    id: partner.id,
    name: partner.name,
    type: partner.type,
    contact: partner.contact,
    email: partner.email,
    phone: partner.phone,
    company: partner.company,
    commissionRate: Number(partner.commission_rate),
    paymentTerms: partner.payment_terms,
    revenue: Number(partner.revenue),
    commissionEarned: Number(partner.commission_earned),
    commissionPending: Number(partner.commission_pending),
    status: partner.status,
    since: partner.since,
    notes: partner.notes,
    clients: clients.filter((client) => client.partner_name === partner.name).map((client) => client.company_name),
  };
}

function parseBody(body: PartnerBody, partial = false) {
  const values: Record<string, string | number> = {};
  if (!partial || body.name !== undefined) values.name = typeof body.name === "string" ? body.name.trim() : "";
  if (!partial || body.type !== undefined) values.type = body.type === "Sales Partner" ? "Sales Partner" : "Business Partner";
  if (!partial || body.contact !== undefined) values.contact = typeof body.contact === "string" ? body.contact.trim() : "";
  if (!partial || body.email !== undefined) values.email = typeof body.email === "string" ? body.email.trim() : "";
  if (!partial || body.phone !== undefined) values.phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (!partial || body.company !== undefined) values.company = typeof body.company === "string" ? body.company.trim() : "";
  if (!partial || body.commissionRate !== undefined) values.commission_rate = Number(body.commissionRate);
  if (!partial || body.paymentTerms !== undefined) values.payment_terms = typeof body.paymentTerms === "string" ? body.paymentTerms : "Monthly";
  if (!partial || body.status !== undefined) values.status = body.status === "Inactive" ? "Inactive" : "Active";
  if (!partial || body.since !== undefined) values.since = typeof body.since === "string" && body.since ? body.since : new Date().toISOString().slice(0, 10);
  if (!partial || body.notes !== undefined) values.notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (typeof values.name !== "string" || !values.name) return { error: "Partner name is required." } as const;
  if (typeof values.email !== "string" || !values.email) return { error: "Email is required." } as const;
  if (typeof values.commission_rate !== "number" || !Number.isFinite(values.commission_rate) || values.commission_rate < 0 || values.commission_rate > 100) return { error: "Commission rate must be between 0 and 100." } as const;
  return values;
}

export async function GET() {
  try {
    const [{ data: partners, error: partnerError }, { data: clients, error: clientError }] = await Promise.all([
      supabase.from("license_partners").select("*").order("created_at", { ascending: false }),
      supabase.from("license_clients").select("company_name, partner_name"),
    ]);
    if (partnerError) throw partnerError;
    if (clientError) throw clientError;
    return NextResponse.json((partners as DbPartner[] ?? []).map((partner) => toPartner(partner, clients as DbClient[] ?? [])));
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/partners][GET] Supabase error:", info);
    return NextResponse.json(info, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = parseBody(await req.json() as PartnerBody);
    if ("error" in parsed) return NextResponse.json(parsed, { status: 400 });
    const { data, error } = await supabase.from("license_partners").insert(parsed).select("*").single();
    if (error) throw error;
    return NextResponse.json(toPartner(data as DbPartner, []), { status: 201 });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/partners][POST] Supabase error:", info);
    return NextResponse.json(info, { status: info.code === "23505" ? 409 : 500 });
  }
}
