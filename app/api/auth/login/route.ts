import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    
    // 1. Supabase client banayein
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // 2. Auth check karein
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // 3. Check karein ke kya yeh user Platform Admin hai? (CEO Portal access)
    const { data: adminData, error: adminError } = await supabase
      .from("platform_admins")
      .select("role, is_active")
      .eq("user_id", authData.user.id)
      .eq("is_active", true)
      .single();

    if (adminError || !adminData) {
      return NextResponse.json(
        { error: "Access Denied. You are not a platform admin." },
        { status: 403 }
      );
    }

    // 4. Success response
    return NextResponse.json({
      success: true,
      user: { email: authData.user.email, role: adminData.role },
    });

  } catch (err) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}