import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

type PlanBody = {
  name?: unknown;
  monthlyPrice?: unknown;
  yearlyPrice?: unknown;
  features?: unknown;
  popular?: unknown;
};

type DatabasePlan = {
  id: string;
  name: string;
  monthly_price: number;
  yearly_price: number;
  features: unknown;
  popular: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

function errorInfo(error: unknown) {
  if (typeof error === "object" && error !== null) {
    const value = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    return {
      message: typeof value.message === "string" ? value.message : "Unexpected server error.",
      details: typeof value.details === "string" ? value.details : null,
      hint: typeof value.hint === "string" ? value.hint : null,
      code: typeof value.code === "string" ? value.code : null,
    };
  }
  return { message: error instanceof Error ? error.message : "Unexpected server error.", details: null, hint: null, code: null };
}

function toPlan(plan: DatabasePlan) {
  return {
    id: plan.id,
    name: plan.name,
    monthlyPrice: Number(plan.monthly_price),
    yearlyPrice: Number(plan.yearly_price),
    features: Array.isArray(plan.features)
      ? plan.features.filter((feature): feature is string => typeof feature === "string")
      : [],
    popular: plan.popular,
    isActive: plan.is_active,
    createdAt: plan.created_at,
    updatedAt: plan.updated_at,
  };
}

function validateBody(body: PlanBody) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const monthlyPrice = Number(body.monthlyPrice);
  const yearlyPrice = Number(body.yearlyPrice);
  const features = Array.isArray(body.features)
    ? body.features.filter((feature): feature is string => typeof feature === "string").map((feature) => feature.trim()).filter(Boolean)
    : [];
  const popular = body.popular === true;

  if (!name) return { error: "Plan name is required." } as const;
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) return { error: "Monthly price must be a non-negative number." } as const;
  if (!Number.isFinite(yearlyPrice) || yearlyPrice < 0) return { error: "Yearly price must be a non-negative number." } as const;
  if (features.length === 0) return { error: "Add at least one plan feature." } as const;

  return { name, monthlyPrice, yearlyPrice, features, popular } as const;
}

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("license_plans")
      .select("id, name, monthly_price, yearly_price, features, popular, is_active, created_at, updated_at")
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json((data as DatabasePlan[] | null ?? []).map(toPlan));
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][GET] Supabase error:", info);
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as PlanBody;
    const parsed = validateBody(body);
    if ("error" in parsed) return NextResponse.json(parsed, { status: 400 });

    if (parsed.popular) {
      const { error: clearPopularError } = await supabase
        .from("license_plans")
        .update({ popular: false })
        .eq("is_active", true);
      if (clearPopularError) throw clearPopularError;
    }

    const { data, error } = await supabase
      .from("license_plans")
      .insert({
        name: parsed.name,
        monthly_price: parsed.monthlyPrice,
        yearly_price: parsed.yearlyPrice,
        features: parsed.features,
        popular: parsed.popular,
        is_active: true,
      })
      .select("id, name, monthly_price, yearly_price, features, popular, is_active, created_at, updated_at")
      .single();

    if (error) throw error;
    return NextResponse.json(toPlan(data as DatabasePlan), { status: 201 });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][POST] Supabase error:", info);
    const status = info.message.toLowerCase().includes("duplicate") ? 409 : 500;
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status });
  }
}
