import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type RouteContext = { params: Promise<{ id: string }> };
type Body = Record<string, unknown>;

const value = (body: Body, key: string) =>
  typeof body[key] === "string" ? String(body[key]).trim() : "";

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await request.json() as Body;
    const company_name = value(body, "company_name");
    const email = value(body, "email");
    if (!id) return NextResponse.json({ error: "Client id is required." }, { status: 400 });
    if (!company_name || !email) {
      return NextResponse.json({ error: "Company name and email are required." }, { status: 400 });
    }

    // Deliberately exclude license_key, start_date, and expiry_date. These
    // values are preserved here and can only be changed through License Keys.
    const updates = {
      company_name,
      contact_name: value(body, "contact_name"),
      email,
      phone: value(body, "phone"),
      partner_name: value(body, "partner_name") || null,
      payment_status: ["Paid", "Unpaid", "Overdue"].includes(value(body, "payment_status"))
        ? value(body, "payment_status")
        : "Unpaid",
      plan: value(body, "plan") || "Basic",
    };
    const { data, error } = await supabase
      .from("license_clients")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update client.";
    console.error("[api/clients/[id]][PUT] Supabase error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!id) return NextResponse.json({ error: "Client id is required." }, { status: 400 });
    const { error } = await supabase.from("license_clients").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true, message: "Client deleted." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the client.";
    console.error("[api/clients/[id]][DELETE] Supabase error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
