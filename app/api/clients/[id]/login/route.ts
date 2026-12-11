import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = serviceRoleKey
  ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey)
  : null;

type RouteContext = { params: Promise<{ id: string }> };
type LoginBody = {
  email?: unknown;
  password?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for client login management." },
        { status: 500 },
      );
    }

    const { id } = await params;
    const body = await request.json() as LoginBody;
    const email = text(body.email).toLowerCase();
    const password = text(body.password);

    if (!id) return NextResponse.json({ error: "Client id is required." }, { status: 400 });
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must contain at least 8 characters." }, { status: 400 });
    }

    const { data: client, error: clientError } = await supabaseAdmin
      .from("license_clients")
      .select("id, email, auth_user_id")
      .eq("id", id)
      .single();
    if (clientError || !client) {
      return NextResponse.json({ error: "Client could not be found." }, { status: 404 });
    }

    let authUserId = client.auth_user_id;
    if (authUserId) {
      const { data, error } = await supabaseAdmin.auth.admin.updateUserById(authUserId, {
        email,
        password,
        email_confirm: true,
      });
      if (error) throw error;
      authUserId = data.user.id;
    } else {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { client_id: id, role: "client" },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not return the created user.");
      authUserId = data.user.id;
    }

    const { data: updatedClient, error: updateError } = await supabaseAdmin
      .from("license_clients")
      .update({
        email,
        auth_user_id: authUserId,
        login_created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, email, auth_user_id, login_created_at")
      .single();
    if (updateError) throw updateError;

    return NextResponse.json({ ok: true, client: updatedClient });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create client login.";
    console.error("[api/clients/[id]/login][POST] Supabase error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
