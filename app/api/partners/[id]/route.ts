import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
type RouteContext = { params: Promise<{ id: string }> };
type PartnerBody = { name?: unknown; type?: unknown; contact?: unknown; email?: unknown; phone?: unknown; company?: unknown; commissionRate?: unknown; paymentTerms?: unknown; status?: unknown; since?: unknown; notes?: unknown };
type DbPartner = { id: string; name: string; type: string; contact: string; email: string; phone: string; company: string; commission_rate: number; payment_terms: string; revenue: number; commission_earned: number; commission_pending: number; status: string; since: string; notes: string };

function errorInfo(error: unknown) {
  const value = typeof error === "object" && error !== null ? error as Record<string, unknown> : {};
  return { message: typeof value.message === "string" ? value.message : error instanceof Error ? error.message : "Unexpected server error.", details: typeof value.details === "string" ? value.details : null, hint: typeof value.hint === "string" ? value.hint : null, code: typeof value.code === "string" ? value.code : null };
}
function toPartner(value: DbPartner) {
  return { id: value.id, name: value.name, type: value.type, contact: value.contact, email: value.email, phone: value.phone, company: value.company, commissionRate: Number(value.commission_rate), paymentTerms: value.payment_terms, revenue: Number(value.revenue), commissionEarned: Number(value.commission_earned), commissionPending: Number(value.commission_pending), status: value.status, since: value.since, notes: value.notes, clients: [] };
}

export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json() as PartnerBody;
    const updates: Record<string, string | number> = {};
    if (body.name !== undefined) updates.name = typeof body.name === "string" ? body.name.trim() : "";
    if (body.type !== undefined) updates.type = body.type === "Sales Partner" ? "Sales Partner" : "Business Partner";
    if (body.contact !== undefined) updates.contact = typeof body.contact === "string" ? body.contact.trim() : "";
    if (body.email !== undefined) updates.email = typeof body.email === "string" ? body.email.trim() : "";
    if (body.phone !== undefined) updates.phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (body.company !== undefined) updates.company = typeof body.company === "string" ? body.company.trim() : "";
    if (body.commissionRate !== undefined) updates.commission_rate = Number(body.commissionRate);
    if (body.paymentTerms !== undefined) updates.payment_terms = typeof body.paymentTerms === "string" ? body.paymentTerms : "Monthly";
    if (body.status !== undefined) updates.status = body.status === "Inactive" ? "Inactive" : "Active";
    if (body.since !== undefined) updates.since = typeof body.since === "string" ? body.since : new Date().toISOString().slice(0, 10);
    if (body.notes !== undefined) updates.notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (typeof updates.name === "string" && !updates.name) return NextResponse.json({ error: "Partner name is required." }, { status: 400 });
    if (typeof updates.email === "string" && !updates.email) return NextResponse.json({ error: "Email is required." }, { status: 400 });
    if (typeof updates.commission_rate === "number" && (!Number.isFinite(updates.commission_rate) || updates.commission_rate < 0 || updates.commission_rate > 100)) return NextResponse.json({ error: "Commission rate must be between 0 and 100." }, { status: 400 });
    const { data, error } = await supabase.from("license_partners").update(updates).eq("id", id).select("*").single();
    if (error) throw error;
    return NextResponse.json(toPartner(data as DbPartner));
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/partners][PUT] Supabase error:", info);
    return NextResponse.json(info, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { error } = await supabase.from("license_partners").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true, message: "Partner deleted." });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/partners][DELETE] Supabase error:", info);
    return NextResponse.json(info, { status: 500 });
  }
}
