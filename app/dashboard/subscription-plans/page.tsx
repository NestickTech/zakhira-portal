/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Check, Crown, Gem, LogOut, Menu, Plus, Search, Send, Trash2, X, Pencil } from "lucide-react";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import { THEME } from "../../theme/theme";
import styles from "./subscription-plans.module.css";

type PlanColor = "blue" | "green" | "purple" | "orange";
type BillingInterval = "monthly" | "quarterly" | "yearly";

type SubscriptionPlan = {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
  popular: boolean;
  isActive: boolean;
};

type PlanDraft = {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  features: string[];
  popular: boolean;
};

const themeStyle = {
  background: THEME.gradients.page,
  color: THEME.colors.charcoal,
  fontFamily: THEME.typography.fontFamily,
  "--dash-page": THEME.gradients.page,
  "--dash-sidebar": THEME.gradients.primary,
  "--dash-card": THEME.components.card.background,
  "--dash-card-border": THEME.components.card.border,
  "--dash-card-shadow": THEME.components.card.boxShadow,
  "--dash-card-shadow-hover": THEME.shadows.cardHover,
  "--dash-heading-weight": THEME.typography.headingWeight,
  "--dash-button": THEME.components.button.background,
  "--dash-button-radius": THEME.components.button.borderRadius,
  "--dash-button-shadow": THEME.shadows.button,
  "--dash-forest": THEME.colors.deepForest,
  "--dash-olive": THEME.colors.mutedOlive,
  "--dash-ivory": THEME.colors.warmIvory,
  "--dash-charcoal": THEME.colors.charcoal,
  "--dash-brass": THEME.colors.warmBrass,
  "--dash-white": THEME.colors.white,
  "--dash-border": THEME.colors.border,
  "--dash-success": THEME.colors.success,
  "--dash-warning": THEME.colors.warning,
  "--dash-danger": THEME.colors.danger,
  "--dash-radius": THEME.components.card.borderRadius,
  "--dash-radius-small": THEME.radius.small,
  "--dash-radius-medium": THEME.radius.medium,
  "--dash-radius-full": THEME.radius.full,
} as CSSProperties;

function createEmptyDraft(): PlanDraft {
  return { name: "", monthlyPrice: "", yearlyPrice: "", features: [""], popular: false };
}

function getPlanColor(name: string): PlanColor {
  const value = name.trim().toLowerCase();
  if (value === "basic") return "blue";
  if (value === "pro") return "green";
  if (value === "enterprise") return "purple";
  return "orange";
}

function getPlanIcon(color: PlanColor) {
  if (color === "blue") return <Send size={20} aria-hidden="true" />;
  if (color === "purple") return <Gem size={20} aria-hidden="true" />;
  if (color === "orange") return <BadgeCheck size={20} aria-hidden="true" />;
  return <Crown size={20} aria-hidden="true" />;
}

function getPlanClass(color: PlanColor) {
  return { blue: styles.planBlue, green: styles.planGreen, purple: styles.planPurple, orange: styles.planOrange }[color];
}

function getPlanIconClass(color: PlanColor) {
  return { blue: styles.iconBlue, green: styles.iconGreen, purple: styles.iconPurple, orange: styles.iconOrange }[color];
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(price);
}

async function apiError(response: Response) {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // The API did not return JSON.
  }
  return `Request failed with status ${response.status}.`;
}

function isPlan(value: unknown): value is SubscriptionPlan {
  if (typeof value !== "object" || value === null) return false;
  const plan = value as Record<string, unknown>;
  return typeof plan.id === "string" && typeof plan.name === "string" && typeof plan.monthlyPrice === "number" && typeof plan.yearlyPrice === "number" && Array.isArray(plan.features) && plan.features.every((feature) => typeof feature === "string") && typeof plan.popular === "boolean";
}

export default function SubscriptionPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [intervals, setIntervals] = useState<Record<string, BillingInterval>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanDraft>(createEmptyDraft);
  const [formError, setFormError] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function fetchPlans() {
    setLoading(true);
    try {
      const response = await fetch("/api/plans", { cache: "no-store" });
      if (!response.ok) throw new Error(await apiError(response));
      const body: unknown = await response.json();
      if (!Array.isArray(body) || !body.every(isPlan)) throw new Error("The plans API returned an invalid response.");
      setPlans(body);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load subscription plans.");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }

  useEffect(() => { void fetchPlans(); }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visiblePlans = useMemo(() => plans.filter((plan) => plan.name.toLowerCase().includes(search.trim().toLowerCase())), [plans, search]);

  function openCreateDialog() {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(plan: SubscriptionPlan) {
    setEditingId(plan.id);
    setDraft({ name: plan.name, monthlyPrice: String(plan.monthlyPrice), yearlyPrice: String(plan.yearlyPrice), features: plan.features.length ? [...plan.features] : [""], popular: plan.popular });
    setFormError("");
    setDialogOpen(true);
  }

  function updateFeature(index: number, value: string) {
    setDraft((current) => ({ ...current, features: current.features.map((feature, featureIndex) => featureIndex === index ? value : feature) }));
  }

  async function handleSavePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const monthlyPrice = Number(draft.monthlyPrice);
    const yearlyPrice = Number(draft.yearlyPrice);
    const features = draft.features.map((feature) => feature.trim()).filter(Boolean);

    if (!name) return setFormError("Enter a plan name.");
    if (!draft.monthlyPrice.trim() || !draft.yearlyPrice.trim() || !Number.isFinite(monthlyPrice) || monthlyPrice < 0 || !Number.isFinite(yearlyPrice) || yearlyPrice < 0) return setFormError("Enter valid monthly and yearly prices.");
    if (!features.length) return setFormError("Add at least one plan feature.");
    if (plans.some((plan) => plan.name.toLowerCase() === name.toLowerCase() && plan.id !== editingId)) return setFormError("A plan with this name already exists.");

    setSaving(true);
    setFormError("");
    try {
      const response = await fetch(editingId ? `/api/plans/${encodeURIComponent(editingId)}` : "/api/plans", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, monthlyPrice, yearlyPrice, features, popular: draft.popular }),
      });
      if (!response.ok) throw new Error(await apiError(response));
      await fetchPlans();
      setDialogOpen(false);
      setToast(editingId ? "Plan updated." : "Plan added.");
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not save the plan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePlan(plan: SubscriptionPlan) {
    if (!window.confirm(`Delete ${plan.name} plan?`)) return;
    setDeletingId(plan.id);
    try {
      const response = await fetch(`/api/plans/${encodeURIComponent(plan.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await apiError(response));
      await fetchPlans();
      setToast("Plan deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the plan.");
    } finally {
      setDeletingId(null);
    }
  }

  function signOut() { router.replace("/auth/login"); }

  if (!loaded) return <main className="dashboard-loading" style={themeStyle}>Loading subscription plans...</main>;

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && <div className={styles.toast} role="status">{toast}</div>}
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={19} aria-hidden="true" /></button>
          <DashboardSearch />
          <div className="dashboard-header-actions"><button className="dashboard-header-logout" type="button" onClick={signOut}><LogOut size={15} aria-hidden="true" /><span>Logout</span></button><DashboardProfileMenu /></div>
        </header>
        <div className={`dashboard-content ${styles.content}`}>
          <section className={styles.pageHeading}><div><h1>Subscription Plans</h1><p>Manage Zakhira pricing tiers</p></div><button className={styles.addButton} type="button" onClick={openCreateDialog} disabled={loading}><Plus size={16} aria-hidden="true" /> Add Plan</button></section>
          {error && <p className={styles.errorMessage} role="alert">{error}</p>}
          {loading && <p className={styles.errorMessage}>Loading...</p>}
          {plans.length > 0 && <label className={styles.planSearch}><Search size={15} aria-hidden="true" /><input aria-label="Filter subscription plans" placeholder="Search plans..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>}
          {plans.length === 0 && !loading ? <div className={styles.emptyState}><span><Crown size={23} aria-hidden="true" /></span><h2>No subscription plans yet</h2><p>Add a plan to define pricing and included features.</p><button type="button" className={styles.addButton} onClick={openCreateDialog}><Plus size={16} aria-hidden="true" /> Add Plan</button></div> : visiblePlans.length === 0 && !loading ? <div className={styles.emptySearch}>No plans match {search}.</div> : <section className={styles.planGrid} aria-label="Subscription plan pricing">
            {visiblePlans.map((plan) => {
              const interval = intervals[plan.id] ?? "monthly";
              const price = interval === "monthly" ? plan.monthlyPrice : interval === "quarterly" ? plan.monthlyPrice * 3 : plan.yearlyPrice;
              const period = interval === "quarterly" ? "3 months" : interval === "monthly" ? "month" : "year";
              const color = getPlanColor(plan.name);
              return <article className={`${styles.planCard} ${getPlanClass(color)} ${plan.popular ? styles.popularCard : ""}`} key={plan.id}>
                {plan.popular && <span className={styles.popularBadge}><Crown size={12} aria-hidden="true" /> Most Popular</span>}
                <div className={styles.cardHeading}><span className={`${styles.planIcon} ${getPlanIconClass(color)}`}>{getPlanIcon(color)}</span><h2>{plan.name}</h2></div>
                <div className={styles.priceLine}><strong>${formatPrice(price)}</strong><span>/{period}</span></div>
                <div className={styles.cardBillingSwitch} role="group" aria-label={`${plan.name} billing period`}>
                  {(["monthly", "quarterly", "yearly"] as const).map((value) => <button key={value} type="button" className={interval === value ? styles.selectedInterval : ""} aria-pressed={interval === value} onClick={() => setIntervals((current) => ({ ...current, [plan.id]: value }))}>{value[0].toUpperCase() + value.slice(1)}</button>)}
                </div>
                <ul className={styles.featureList}>{plan.features.map((feature, index) => <li key={`${feature}-${index}`}><span><Check size={11} aria-hidden="true" /></span>{feature}</li>)}</ul>
                <footer className={styles.planFooter}><span>Active plan</span><div className={styles.cardActions}><button type="button" aria-label={`Edit ${plan.name} plan`} onClick={() => openEditDialog(plan)}><Pencil size={14} aria-hidden="true" /></button><button type="button" aria-label={`Delete ${plan.name} plan`} disabled={deletingId === plan.id} onClick={() => void handleDeletePlan(plan)}><Trash2 size={14} aria-hidden="true" /></button></div></footer>
              </article>;
            })}
          </section>}
        </div>
      </section>

      {dialogOpen && <div className={styles.modalBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialogOpen(false); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="plan-dialog-title"><header className={styles.modalHeader}><div><h2 id="plan-dialog-title">{editingId ? "Edit Plan" : "Add Plan"}</h2><p>Set the pricing and features for this subscription tier.</p></div><button type="button" className={styles.closeButton} disabled={saving} onClick={() => setDialogOpen(false)} aria-label="Close dialog"><X size={17} aria-hidden="true" /></button></header><form className={styles.planForm} onSubmit={(event) => void handleSavePlan(event)}><div className={styles.formMain}><label><span>Plan Name</span><input autoFocus value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Pro" maxLength={80} required /></label><div className={styles.priceFields}><label><span>Monthly Price</span><div className={styles.priceInput}><span>$</span><input type="number" min="0" step="0.01" value={draft.monthlyPrice} onChange={(event) => setDraft((current) => ({ ...current, monthlyPrice: event.target.value }))} required /></div></label><label><span>Yearly Price</span><div className={styles.priceInput}><span>$</span><input type="number" min="0" step="0.01" value={draft.yearlyPrice} onChange={(event) => setDraft((current) => ({ ...current, yearlyPrice: event.target.value }))} required /></div></label></div><label className={styles.popularToggle}><input type="checkbox" checked={draft.popular} onChange={(event) => setDraft((current) => ({ ...current, popular: event.target.checked }))} /><span>Mark as most popular</span></label></div><div className={styles.featureEditor}><div className={styles.featureEditorHeading}><span>Features</span><button type="button" onClick={() => setDraft((current) => ({ ...current, features: [...current.features, ""] }))}><Plus size={13} aria-hidden="true" /> Add Feature</button></div><div className={styles.featureInputs}>{draft.features.map((feature, index) => <div className={styles.featureInputRow} key={index}><input value={feature} onChange={(event) => updateFeature(index, event.target.value)} placeholder="Plan feature" maxLength={150} aria-label={`Feature ${index + 1}`} /><button type="button" onClick={() => setDraft((current) => ({ ...current, features: current.features.filter((_, featureIndex) => featureIndex !== index) }))} disabled={draft.features.length === 1} aria-label={`Remove feature ${index + 1}`}><Trash2 size={14} aria-hidden="true" /></button></div>)}</div></div>{formError && <p className={styles.formError} role="alert">{formError}</p>}<footer className={styles.modalActions}><button type="button" className={styles.cancelButton} disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</button><button type="submit" className={styles.addButton} disabled={saving}>{saving ? "Saving..." : "Save Plan"}</button></footer></form></section></div>}
    </main>
  );
}
