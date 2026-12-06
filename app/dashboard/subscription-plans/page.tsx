"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import type { CSSProperties, FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  Crown,
  Gem,
  LogOut,
  Menu,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
  Pencil,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  CLIENTS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  SUBSCRIPTION_PLANS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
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
};

type ClientRecord = {
  company: string;
  plan: string;
  expiryDate: string;
};

type PlanDraft = {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  features: string[];
  popular: boolean;
};

const defaultPlans: SubscriptionPlan[] = [
  {
    id: "plan-basic",
    name: "Basic",
    monthlyPrice: 99,
    yearlyPrice: 990,
    features: ["Up to 5 users", "Basic reports", "Email support", "Standard features"],
    popular: false,
  },
  {
    id: "plan-pro",
    name: "Pro",
    monthlyPrice: 199,
    yearlyPrice: 1990,
    features: ["Up to 20 users", "Advanced reports", "Priority support", "Advanced features"],
    popular: true,
  },
  {
    id: "plan-enterprise",
    name: "Enterprise",
    monthlyPrice: 999,
    yearlyPrice: 9990,
    features: ["Unlimited users", "Custom reports", "24/7 support", "All features included"],
    popular: false,
  },
];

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPlans(value: unknown): SubscriptionPlan[] | null {
  if (!Array.isArray(value)) return null;

  const parsed: SubscriptionPlan[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      typeof item.monthlyPrice !== "number" ||
      !Number.isFinite(item.monthlyPrice) ||
      item.monthlyPrice < 0 ||
      typeof item.yearlyPrice !== "number" ||
      !Number.isFinite(item.yearlyPrice) ||
      item.yearlyPrice < 0 ||
      !Array.isArray(item.features) ||
      !item.features.every((feature) => typeof feature === "string") ||
      typeof item.popular !== "boolean"
    ) {
      return null;
    }

    parsed.push({
      id: item.id,
      name: item.name.trim(),
      monthlyPrice: item.monthlyPrice,
      yearlyPrice: item.yearlyPrice,
      features: item.features.map((feature) => feature.trim()).filter(Boolean),
      popular: item.popular,
    });
  }

  return parsed;
}

function readClientPlans(value: unknown): ClientRecord[] | null {
  if (!Array.isArray(value)) return null;
  const clients: ClientRecord[] = [];

  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.company !== "string" ||
      typeof item.plan !== "string" ||
      typeof item.expiryDate !== "string"
    ) {
      return null;
    }
    clients.push({
      company: item.company,
      plan: item.plan,
      expiryDate: item.expiryDate,
    });
  }
  return clients;
}

function createPlanId() {
  return `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyDraft(): PlanDraft {
  return {
    name: "",
    monthlyPrice: "",
    yearlyPrice: "",
    features: [""],
    popular: false,
  };
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(price);
}

function getPlanColor(name: string): PlanColor {
  const normalizedName = name.trim().toLowerCase();
  if (normalizedName === "basic") return "blue";
  if (normalizedName === "pro") return "green";
  if (normalizedName === "enterprise") return "purple";
  return "orange";
}

function getPlanIcon(color: PlanColor) {
  if (color === "blue") return <Send size={20} aria-hidden="true" />;
  if (color === "purple") return <Gem size={20} aria-hidden="true" />;
  if (color === "orange") return <BadgeCheck size={20} aria-hidden="true" />;
  return <Crown size={20} aria-hidden="true" />;
}

function getPlanClass(color: PlanColor) {
  switch (color) {
    case "blue":
      return styles.planBlue;
    case "green":
      return styles.planGreen;
    case "purple":
      return styles.planPurple;
    case "orange":
      return styles.planOrange;
  }
}

function getPlanIconClass(color: PlanColor) {
  switch (color) {
    case "blue":
      return styles.iconBlue;
    case "green":
      return styles.iconGreen;
    case "purple":
      return styles.iconPurple;
    case "orange":
      return styles.iconOrange;
  }
}

export default function SubscriptionPlansPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [today, setToday] = useState("");
  const [intervals, setIntervals] = useState<Record<string, BillingInterval>>({});
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanDraft>(createEmptyDraft);
  const [formError, setFormError] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    try {
      if (localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
    } catch {
      router.replace("/auth/login");
      return;
    }

    setAuthorized(true);
    const now = new Date();
    setToday(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);

    try {
      const savedPlans = localStorage.getItem(SUBSCRIPTION_PLANS_STORAGE_KEY);
      let loadedPlans: SubscriptionPlan[];
      if (savedPlans === null) {
        loadedPlans = defaultPlans;
        localStorage.setItem(SUBSCRIPTION_PLANS_STORAGE_KEY, JSON.stringify(loadedPlans));
      } else {
        const parsed: unknown = JSON.parse(savedPlans);
        const validPlans = readPlans(parsed);
        if (validPlans === null) throw new Error("Saved subscription plans are invalid.");
        loadedPlans = validPlans;
      }

      setPlans(loadedPlans);
      setStorageReady(true);

      try {
        const savedClients = localStorage.getItem(CLIENTS_STORAGE_KEY);
        if (savedClients !== null) {
          const parsedClients: unknown = JSON.parse(savedClients);
          const validClients = readClientPlans(parsedClients);
          if (validClients === null) {
            setError("Plans loaded, but active client counts could not be read.");
          } else {
            setClients(validClients);
          }
        }
      } catch {
        setError("Plans loaded, but active client counts could not be read.");
      }
    } catch {
      setError("Saved subscription plans could not be read. Editing is disabled to protect your data.");
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visiblePlans = useMemo(
    () => plans.filter((plan) => plan.name.toLowerCase().includes(search.trim().toLowerCase())),
    [plans, search],
  );

  const activeClientsByPlan = useMemo(() => {
    const activeClients = new Map<string, ClientRecord[]>();
    for (const client of clients) {
      if (today && client.expiryDate >= today) {
        const planClients = activeClients.get(client.plan) ?? [];
        planClients.push(client);
        activeClients.set(client.plan, planClients);
      }
    }
    return activeClients;
  }, [clients, today]);

  function persistPlans(nextPlans: SubscriptionPlan[]) {
    if (!storageReady) {
      setError("Plan changes are disabled because saved data could not be loaded.");
      return false;
    }
    try {
      localStorage.setItem(SUBSCRIPTION_PLANS_STORAGE_KEY, JSON.stringify(nextPlans));
      setPlans(nextPlans);
      setError("");
      return true;
    } catch {
      setError("Plan changes could not be saved to local storage. Please try again.");
      return false;
    }
  }

  function openCreateDialog() {
    if (!storageReady) return;
    setEditingId(null);
    setDraft(createEmptyDraft());
    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(plan: SubscriptionPlan) {
    setEditingId(plan.id);
    setDraft({
      name: plan.name,
      monthlyPrice: String(plan.monthlyPrice),
      yearlyPrice: String(plan.yearlyPrice),
      features: plan.features.length > 0 ? [...plan.features] : [""],
      popular: plan.popular,
    });
    setFormError("");
    setDialogOpen(true);
  }

  function updateFeature(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      features: current.features.map((feature, featureIndex) =>
        featureIndex === index ? value : feature,
      ),
    }));
  }

  function handleSavePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const monthlyPrice = Number(draft.monthlyPrice);
    const yearlyPrice = Number(draft.yearlyPrice);
    const features = draft.features.map((feature) => feature.trim()).filter(Boolean);

    if (!name) {
      setFormError("Enter a plan name.");
      return;
    }
    if (
      !draft.monthlyPrice.trim() ||
      !draft.yearlyPrice.trim() ||
      !Number.isFinite(monthlyPrice) ||
      monthlyPrice < 0 ||
      !Number.isFinite(yearlyPrice) ||
      yearlyPrice < 0
    ) {
      setFormError("Enter valid monthly and yearly prices.");
      return;
    }
    if (features.length === 0) {
      setFormError("Add at least one plan feature.");
      return;
    }
    if (
      plans.some(
        (plan) =>
          plan.name.toLowerCase() === name.toLowerCase() &&
          plan.id !== editingId,
      )
    ) {
      setFormError("A plan with this name already exists.");
      return;
    }

    const nextPlan: SubscriptionPlan = {
      id: editingId ?? createPlanId(),
      name,
      monthlyPrice,
      yearlyPrice,
      features,
      popular: draft.popular,
    };
    const nextPlans = [
      ...plans
        .filter((plan) => plan.id !== editingId)
        .map((plan) => (nextPlan.popular ? { ...plan, popular: false } : plan)),
      nextPlan,
    ];

    if (persistPlans(nextPlans)) {
      setDialogOpen(false);
      setToast(editingId ? "Plan updated." : "Plan added.");
    }
  }

  function handleDeletePlan(plan: SubscriptionPlan) {
    const planClients = activeClientsByPlan.get(plan.name) ?? [];
    const clientCount = planClients.length;
    const prompt = clientCount > 0
      ? `Delete ${plan.name}? ${clientCount} active ${clientCount === 1 ? "client uses" : "clients use"} this plan.`
      : `Delete ${plan.name} plan?`;
    if (!window.confirm(prompt)) return;

    if (persistPlans(plans.filter((item) => item.id !== plan.id))) {
      setToast("Plan deleted.");
    }
  }

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  if (!authorized || !loaded) {
    return <main className="dashboard-loading" style={themeStyle}>Loading subscription plans...</main>;
  }

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && <div className={styles.toast} role="status">{toast}</div>}
      {sidebarOpen && (
        <button
          className="dashboard-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button
            className="dashboard-header-menu"
            type="button"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={19} />
          </button>
          <DashboardSearch />
          <div className="dashboard-header-actions">
            <button className="dashboard-header-logout" type="button" onClick={signOut}>
              <LogOut size={15} aria-hidden="true" />
              <span>Logout</span>
            </button>
            <DashboardProfileMenu />
          </div>
        </header>

        <div className={`dashboard-content ${styles.content}`}>
          <section className={styles.pageHeading}>
            <div>
              <h1>Subscription Plans</h1>
              <p>Manage Zakhira pricing tiers</p>
            </div>
            <button
              className={styles.addButton}
              type="button"
              onClick={openCreateDialog}
              disabled={!storageReady}
            >
              <Plus size={16} aria-hidden="true" />
              Add Plan
            </button>
          </section>

          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          {plans.length > 0 && (
            <label className={styles.planSearch}>
              <Search size={15} aria-hidden="true" />
              <input
                aria-label="Filter subscription plans"
                placeholder="Search plans..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          )}

          {plans.length === 0 ? (
            <div className={styles.emptyState}>
              <span><Crown size={23} aria-hidden="true" /></span>
              <h2>No subscription plans yet</h2>
              <p>Add a plan to define pricing and included features.</p>
              <button
                type="button"
                className={styles.addButton}
                onClick={openCreateDialog}
                disabled={!storageReady}
              >
                <Plus size={16} aria-hidden="true" /> Add Plan
              </button>
            </div>
          ) : visiblePlans.length === 0 ? (
            <div className={styles.emptySearch}>No plans match {search}.</div>
          ) : (
            <section className={styles.planGrid} aria-label="Subscription plan pricing">
              {visiblePlans.map((plan) => {
                const planInterval = intervals[plan.id] ?? "monthly";
                const price = planInterval === "monthly"
                  ? plan.monthlyPrice
                  : planInterval === "quarterly"
                    ? plan.monthlyPrice * 3
                    : plan.yearlyPrice;
                const periodLabel = planInterval === "quarterly"
                  ? "3 months"
                  : planInterval === "monthly"
                    ? "month"
                    : "year";
                const planColor = getPlanColor(plan.name);
                const planClients = activeClientsByPlan.get(plan.name) ?? [];
                const clientCount = planClients.length;

                return (
                  <article
                    className={`${styles.planCard} ${getPlanClass(planColor)} ${plan.popular ? styles.popularCard : ""}`}
                    key={plan.id}
                  >
                    {plan.popular && (
                      <span className={styles.popularBadge}>
                        <Crown size={12} aria-hidden="true" /> Most Popular
                      </span>
                    )}
                    <div className={styles.cardHeading}>
                      <span className={`${styles.planIcon} ${getPlanIconClass(planColor)}`}>
                        {getPlanIcon(planColor)}
                      </span>
                      <h2>{plan.name}</h2>
                    </div>

                    <div className={styles.priceLine}>
                      <strong>${formatPrice(price)}</strong>
                      <span>/{periodLabel}</span>
                    </div>
                    <div className={styles.cardBillingSwitch} role="group" aria-label={`${plan.name} billing period`}>
                      <button
                        type="button"
                        className={planInterval === "monthly" ? styles.selectedInterval : ""}
                        aria-pressed={planInterval === "monthly"}
                        onClick={() => setIntervals((current) => ({ ...current, [plan.id]: "monthly" }))}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        className={planInterval === "quarterly" ? styles.selectedInterval : ""}
                        aria-pressed={planInterval === "quarterly"}
                        onClick={() => setIntervals((current) => ({ ...current, [plan.id]: "quarterly" }))}
                      >
                        Quarterly
                      </button>
                      <button
                        type="button"
                        className={planInterval === "yearly" ? styles.selectedInterval : ""}
                        aria-pressed={planInterval === "yearly"}
                        onClick={() => setIntervals((current) => ({ ...current, [plan.id]: "yearly" }))}
                      >
                        Yearly
                      </button>
                    </div>

                    <ul className={styles.featureList}>
                      {plan.features.map((feature, index) => (
                        <li key={`${feature}-${index}`}>
                          <span><Check size={11} aria-hidden="true" /></span>
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <footer className={styles.planFooter}>
                      <div className={styles.clientCount}>
                        <span className={styles.clientAvatars} aria-hidden="true">
                          {planClients.slice(0, 3).map((client) => (
                            <span key={client.company}>{client.company.trim().slice(0, 1).toUpperCase()}</span>
                          ))}
                          {clientCount === 0 && <span><Users size={11} /></span>}
                        </span>
                        <span>{clientCount} active {clientCount === 1 ? "client" : "clients"}</span>
                      </div>
                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          aria-label={`Edit ${plan.name} plan`}
                          onClick={() => openEditDialog(plan)}
                          disabled={!storageReady}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${plan.name} plan`}
                          onClick={() => handleDeletePlan(plan)}
                          disabled={!storageReady}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </footer>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </section>

      {dialogOpen && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialogOpen(false);
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-dialog-title"
          >
            <header className={styles.modalHeader}>
              <div>
                <h2 id="plan-dialog-title">{editingId ? "Edit Plan" : "Add Plan"}</h2>
                <p>Set the pricing and features for this subscription tier.</p>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setDialogOpen(false)}
                aria-label="Close dialog"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </header>

            <form className={styles.planForm} onSubmit={handleSavePlan}>
              <div className={styles.formMain}>
                <label>
                  <span>Plan Name</span>
                  <input
                    autoFocus
                    value={draft.name}
                    onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                    placeholder="e.g. Pro"
                    maxLength={40}
                    required
                  />
                </label>
                <div className={styles.priceFields}>
                  <label>
                    <span>Monthly Price</span>
                    <div className={styles.priceInput}><span>$</span><input type="number" min="0" step="0.01" value={draft.monthlyPrice} onChange={(event) => setDraft((current) => ({ ...current, monthlyPrice: event.target.value }))} required /></div>
                  </label>
                  <label>
                    <span>Yearly Price</span>
                    <div className={styles.priceInput}><span>$</span><input type="number" min="0" step="0.01" value={draft.yearlyPrice} onChange={(event) => setDraft((current) => ({ ...current, yearlyPrice: event.target.value }))} required /></div>
                  </label>
                </div>
                <label className={styles.popularToggle}>
                  <input
                    type="checkbox"
                    checked={draft.popular}
                    onChange={(event) => setDraft((current) => ({ ...current, popular: event.target.checked }))}
                  />
                  <span>Mark as most popular</span>
                </label>
              </div>

              <div className={styles.featureEditor}>
                <div className={styles.featureEditorHeading}>
                  <span>Features</span>
                  <button
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, features: [...current.features, ""] }))}
                  >
                    <Plus size={13} aria-hidden="true" /> Add Feature
                  </button>
                </div>
                <div className={styles.featureInputs}>
                  {draft.features.map((feature, index) => (
                    <div className={styles.featureInputRow} key={index}>
                      <input
                        value={feature}
                        onChange={(event) => updateFeature(index, event.target.value)}
                        placeholder="Plan feature"
                        maxLength={70}
                        aria-label={`Feature ${index + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() => setDraft((current) => ({
                          ...current,
                          features: current.features.filter((_, featureIndex) => featureIndex !== index),
                        }))}
                        disabled={draft.features.length === 1}
                        aria-label={`Remove feature ${index + 1}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {formError && <p className={styles.formError} role="alert">{formError}</p>}
              <footer className={styles.modalActions}>
                <button type="button" className={styles.cancelButton} onClick={() => setDialogOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.addButton} disabled={!storageReady}>
                  Save Plan
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
