import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type PatchBody = {
  action?: unknown;
  client_name?: unknown;
  issued_at?: unknown;
  expires_at?: unknown;
  revoke_start_at?: unknown;
  revoke_end_at?: unknown;
};

function isoOrNull(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as PatchBody;
    const action = typeof body.action === "string" ? body.action : "";

    if (!id) return NextResponse.json({ error: "License id is required." }, { status: 400 });

    if (action === "assign") {
      const clientName = typeof body.client_name === "string" ? body.client_name.trim() : "";
      let clientId: string | null = null;

      if (clientName) {
        const { data: client, error: clientError } = await supabase
          .from("license_clients")
          .select("id")
          .eq("company_name", clientName)
          .single();
        if (clientError) {
          return NextResponse.json({ error: "Client could not be found." }, { status: 404 });
        }
        clientId = client.id;
      }

      const { data, error } = await supabase
        .from("licenses")
        .update({ client_id: clientId, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, license: data });
    }

    if (action === "activate") {
      const now = new Date().toISOString();
      const { data: current, error: readError } = await supabase
        .from("licenses")
        .select("id, expires_at, revoked_at")
        .eq("id", id)
        .single();
      if (readError) throw readError;
      if (current.revoked_at) {
        return NextResponse.json({ error: "A revoked license cannot be activated." }, { status: 409 });
      }
      if (current.expires_at && new Date(current.expires_at).getTime() <= Date.now()) {
        return NextResponse.json(
          { error: "This license has already expired and cannot be activated." },
          { status: 409 },
        );
      }
      const { data, error } = await supabase
        .from("licenses")
        .update({ activated_at: now, updated_at: now })
        .eq("id", id)
        .is("revoked_at", null)
        .select("id, activated_at, expires_at")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, license: data });
    }

    if (action === "deactivate") {
      const now = new Date().toISOString();
      const { data: current, error: readError } = await supabase
        .from("licenses")
        .select("id, expires_at, revoked_at, activated_at")
        .eq("id", id)
        .single();
      if (readError) throw readError;
      if (current.revoked_at) {
        return NextResponse.json({ error: "A revoked license cannot be deactivated." }, { status: 409 });
      }
      if (!current.activated_at) {
        return NextResponse.json({ error: "This license is already inactive." }, { status: 409 });
      }
      if (current.expires_at && new Date(current.expires_at).getTime() <= Date.now()) {
        return NextResponse.json({ error: "An expired license cannot be deactivated." }, { status: 409 });
      }
      const { data, error } = await supabase
        .from("licenses")
        .update({ activated_at: null, updated_at: now })
        .eq("id", id)
        .is("revoked_at", null)
        .select("id, activated_at, expires_at")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, license: data });
    }

    if (action === "update-validity") {
      const issuedAt = isoOrNull(body.issued_at);
      const expiresAt = isoOrNull(body.expires_at);
      if (!issuedAt) return NextResponse.json({ error: "A valid start date/time is required." }, { status: 400 });
      if (body.expires_at !== null && body.expires_at !== "" && expiresAt === undefined) {
        return NextResponse.json({ error: "Expiry date/time is invalid." }, { status: 400 });
      }
      if (expiresAt && new Date(expiresAt) <= new Date(issuedAt)) {
        return NextResponse.json({ error: "Expiry must be after the start date." }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("licenses")
        .update({ issued_at: issuedAt, expires_at: expiresAt, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, license: data });
    }

    if (action === "revoke") {
      const { data: current, error: readError } = await supabase
        .from("licenses")
        .select("id, expires_at, revoked_at")
        .eq("id", id)
        .single();
      if (readError) throw readError;
      if (current.revoked_at) {
        return NextResponse.json({ error: "This license is already revoked." }, { status: 409 });
      }
      if (!current.expires_at || new Date(current.expires_at).getTime() > Date.now()) {
        return NextResponse.json({ error: "Only expired licenses can be revoked." }, { status: 409 });
      }

      const start = isoOrNull(body.revoke_start_at);
      const end = isoOrNull(body.revoke_end_at);
      if (!start || !end) return NextResponse.json({ error: "Revoke start and end date/time are required." }, { status: 400 });
      if (new Date(end) <= new Date(start)) {
        return NextResponse.json({ error: "Revoke end must be after revoke start." }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("licenses")
        .update({ revoked_at: new Date().toISOString(), revoke_start_at: start, revoke_end_at: end, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, license: data });
    }

    return NextResponse.json({ error: "Unsupported license action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update license.";
    console.error("[api/licenses/:id][PATCH]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
