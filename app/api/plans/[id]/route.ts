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
  isActive?: unknown;
};

type RouteContext = { params: Promise<{ id: string }> };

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

export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = (await req.json()) as PlanBody;
    const updates: Record<string, string | number | boolean | string[]> = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json({ error: "Plan name must be a non-empty string." }, { status: 400 });
      }
      updates.name = body.name.trim();
    }

    if (body.monthlyPrice !== undefined) {
      const value = Number(body.monthlyPrice);
      if (!Number.isFinite(value) || value < 0) return NextResponse.json({ error: "Monthly price must be a non-negative number." }, { status: 400 });
      updates.monthly_price = value;
    }

    if (body.yearlyPrice !== undefined) {
      const value = Number(body.yearlyPrice);
      if (!Number.isFinite(value) || value < 0) return NextResponse.json({ error: "Yearly price must be a non-negative number." }, { status: 400 });
      updates.yearly_price = value;
    }

    if (body.features !== undefined) {
      if (!Array.isArray(body.features)) return NextResponse.json({ error: "Features must be an array." }, { status: 400 });
      const features = body.features.filter((feature): feature is string => typeof feature === "string").map((feature) => feature.trim()).filter(Boolean);
      if (features.length === 0) return NextResponse.json({ error: "Add at least one plan feature." }, { status: 400 });
      updates.features = features;
    }

    if (body.popular !== undefined) {
      if (typeof body.popular !== "boolean") return NextResponse.json({ error: "popular must be a boolean." }, { status: 400 });
      updates.popular = body.popular;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "isActive must be a boolean." }, { status: 400 });
      updates.is_active = body.isActive;
    }

    if (Object.keys(updates).length === 0) return NextResponse.json({ error: "At least one plan field is required." }, { status: 400 });

    if (updates.popular === true) {
      const { error: clearPopularError } = await supabase
        .from("license_plans")
        .update({ popular: false })
        .eq("is_active", true)
        .neq("id", id);
      if (clearPopularError) throw clearPopularError;
    }

    const { data, error } = await supabase
      .from("license_plans")
      .update(updates)
      .eq("id", id)
      .select("id, name, monthly_price, yearly_price, features, popular, is_active, created_at, updated_at")
      .single();

    if (error) throw error;
    return NextResponse.json(toPlan(data as DatabasePlan));
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][PUT] Supabase error:", info);
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { error } = await supabase
      .from("license_plans")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true, message: "Plan deleted." });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][DELETE] Supabase error:", info);
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status: 500 });
  }
}
