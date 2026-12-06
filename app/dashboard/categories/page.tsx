"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Check,
  Cloud,
  CreditCard,
  Gift,
  LogOut,
  Megaphone,
  Menu,
  Pencil,
  Plus,
  Search,
  Server,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Trash2,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { CATEGORIES_STORAGE_KEY, SESSION_STORAGE_KEY } from "../../auth/session";
import { THEME } from "../../theme/theme";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import styles from "./categories.module.css";

type CategoryType = "Income" | "Expense";
type CategoryIcon = "server" | "megaphone" | "users" | "shield" | "cloud" | "briefcase" | "wallet" | "credit-card" | "gift" | "cart" | "settings" | "tags";
type CategoryColor = "deepForest" | "success" | "mutedOlive" | "warmBrass" | "danger" | "charcoal";

type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: CategoryIcon;
  color: CategoryColor;
  description: string;
};

type CategoryDraft = Omit<Category, "id">;

const iconComponents: Record<CategoryIcon, LucideIcon> = {
  server: Server,
  megaphone: Megaphone,
  users: Users,
  shield: ShieldCheck,
  cloud: Cloud,
  briefcase: Briefcase,
  wallet: Wallet,
  "credit-card": CreditCard,
  gift: Gift,
  cart: ShoppingCart,
  settings: Settings,
  tags: Tags,
};

const iconChoices: { key: CategoryIcon; label: string }[] = [
  { key: "server", label: "Server" },
  { key: "megaphone", label: "Marketing" },
  { key: "users", label: "Team" },
  { key: "shield", label: "Software" },
  { key: "cloud", label: "Cloud" },
  { key: "briefcase", label: "Business" },
  { key: "wallet", label: "Wallet" },
  { key: "credit-card", label: "Card" },
  { key: "gift", label: "Bonus" },
  { key: "cart", label: "Supplies" },
  { key: "settings", label: "Tools" },
  { key: "tags", label: "Other" },
];

const colorChoices: { key: CategoryColor; label: string }[] = [
  { key: "success", label: "Success" },
  { key: "deepForest", label: "Forest" },
  { key: "mutedOlive", label: "Olive" },
  { key: "warmBrass", label: "Brass" },
  { key: "danger", label: "Danger" },
  { key: "charcoal", label: "Charcoal" },
];

const initialCategories: Category[] = [
  { id: "category-server", name: "Server Cost", type: "Expense", icon: "server", color: "mutedOlive", description: "Monthly server expenses" },
  { id: "category-marketing", name: "Marketing", type: "Expense", icon: "megaphone", color: "warmBrass", description: "Marketing and advertising" },
  { id: "category-salaries", name: "Salaries", type: "Expense", icon: "users", color: "success", description: "Employee salaries" },
  { id: "category-software", name: "Software Tools", type: "Expense", icon: "shield", color: "deepForest", description: "Development tools and software" },
  { id: "category-office", name: "Office Supplies", type: "Expense", icon: "cart", color: "warmBrass", description: "Office supplies and equipment" },
  { id: "category-subscriptions", name: "Subscription Revenue", type: "Income", icon: "wallet", color: "success", description: "Monthly subscription income" },
  { id: "category-cloud", name: "Cloud Hosting", type: "Expense", icon: "cloud", color: "mutedOlive", description: "Hosting and infrastructure" },
  { id: "category-partnership", name: "Partnership", type: "Income", icon: "briefcase", color: "success", description: "Business partnerships" },
  { id: "category-licenses", name: "License Sales", type: "Income", icon: "credit-card", color: "deepForest", description: "Annual and lifetime licenses" },
  { id: "category-consulting", name: "Consulting Services", type: "Income", icon: "users", color: "warmBrass", description: "Professional consulting services" },
];

const emptyDraft = (): CategoryDraft => ({
  name: "",
  type: "Expense",
  icon: "server",
  color: "success",
  description: "",
});

const iconKeys: readonly string[] = iconChoices.map((choice) => choice.key);
const colorKeys: readonly string[] = colorChoices.map((choice) => choice.key);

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
  return typeof value === "object" && value !== null;
}

function isCategoryList(value: unknown): value is Category[] {
  return Array.isArray(value) && value.every((entry) =>
    isRecord(entry) &&
    typeof entry.id === "string" &&
    typeof entry.name === "string" &&
    (entry.type === "Income" || entry.type === "Expense") &&
    typeof entry.icon === "string" &&
    iconKeys.includes(entry.icon) &&
    typeof entry.color === "string" &&
    colorKeys.includes(entry.color) &&
    typeof entry.description === "string",
  );
}

export default function CategoriesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeType, setActiveType] = useState<CategoryType>("Expense");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CategoryDraft>(emptyDraft);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);
      const saved = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (!saved) {
        setCategories(initialCategories);
      } else {
        const parsed: unknown = JSON.parse(saved);
        if (!isCategoryList(parsed)) {
          throw new Error("Saved category records are invalid.");
        }
        setCategories(parsed);
      }
    } catch {
      setError("Could not load saved categories. The sample categories are shown instead.");
      setCategories(initialCategories);
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!authorized || !loaded) return;
    try {
      window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    } catch {
      setError("Category changes could not be saved. Check your browser storage settings.");
    }
  }, [authorized, categories, loaded]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const visibleCategories = useMemo(() => categories.filter((category) => {
    const text = query.trim().toLowerCase();
    return category.type === activeType &&
      (!text || `${category.name} ${category.description}`.toLowerCase().includes(text));
  }), [activeType, categories, query]);

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function openCreateDialog() {
    setEditingId(null);
    setDraft(emptyDraft());
    setError("");
    setDialogOpen(true);
  }

  function openEditDialog(category: Category) {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      type: category.type,
      icon: category.icon,
      color: category.color,
      description: category.description,
    });
    setError("");
    setDialogOpen(true);
  }

  function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setError("Enter a category name.");
      return;
    }
    const duplicate = categories.some((category) =>
      category.id !== editingId &&
      category.type === draft.type &&
      category.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      setError("A category with this name already exists for the selected type.");
      return;
    }

    const category: Category = {
      ...draft,
      id: editingId ?? crypto.randomUUID(),
      name,
      description: draft.description.trim(),
    };
    setCategories((current) => editingId
      ? current.map((entry) => entry.id === editingId ? category : entry)
      : [category, ...current]);
    setActiveType(category.type);
    setDialogOpen(false);
    setToast(editingId ? "Category updated." : "Category added.");
    setError("");
  }

  function confirmDelete() {
    if (!deleting) return;
    setCategories((current) => current.filter((category) => category.id !== deleting.id));
    setToast(`${deleting.name} deleted.`);
    setDeleting(null);
  }

  if (!authorized || !loaded) {
    return (
      <main
        className="dashboard-loading"
        style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}
      >
        Loading categories...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          <Check size={16} aria-hidden="true" />{toast}
        </div>
      )}
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}>
            <Menu size={19} />
          </button>
          <DashboardSearch />
          <div className="dashboard-header-actions">
            <button className="dashboard-header-logout" type="button" onClick={signOut}>
              <LogOut size={15} aria-hidden="true" /><span>Logout</span>
            </button>
            <DashboardProfileMenu />
          </div>
        </header>

        <div className={`dashboard-content ${styles.content}`}>
          <div className={styles.titleRow}>
            <div>
              <h1>Categories</h1>
              <p>Organize your income and expenses.</p>
            </div>
            <button className={styles.primaryButton} type="button" onClick={openCreateDialog}>
              <Plus size={16} aria-hidden="true" /> Add Category
            </button>
          </div>

          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          <div className={styles.toolbar}>
            <div className={styles.tabs} role="tablist" aria-label="Category type">
              <button
                className={activeType === "Expense" ? styles.activeTab : ""}
                type="button"
                role="tab"
                aria-selected={activeType === "Expense"}
                onClick={() => setActiveType("Expense")}
              >
                <ArrowDown size={15} aria-hidden="true" /> Expense Categories
              </button>
              <button
                className={activeType === "Income" ? styles.activeTab : ""}
                type="button"
                role="tab"
                aria-selected={activeType === "Income"}
                onClick={() => setActiveType("Income")}
              >
                <ArrowUp size={15} aria-hidden="true" /> Income Categories
              </button>
            </div>
            <label className={styles.categorySearch}>
              <Search size={15} aria-hidden="true" />
              <input
                aria-label="Filter categories"
                placeholder="Search categories..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <span className={styles.categoryCount}>{visibleCategories.length} categories</span>
          </div>

          {visibleCategories.length ? (
            <section className={styles.categoryGrid} aria-label={`${activeType} categories`}>
              {visibleCategories.map((category) => {
                const CategoryIcon = iconComponents[category.icon];
                const color = THEME.colors[category.color];
                const iconStyle = {
                  "--category-color": color,
                  "--category-tint": `color-mix(in srgb, ${color} 15%, ${THEME.colors.white})`,
                } as CSSProperties;
                return (
                  <article className={styles.categoryCard} key={category.id} style={iconStyle}>
                    <span className={styles.categoryIcon}><CategoryIcon size={22} strokeWidth={2.2} aria-hidden="true" /></span>
                    <div className={styles.categoryInfo}>
                      <div className={styles.categoryNameRow}>
                        <h2>{category.name}</h2>
                        <span className={`${styles.typeBadge} ${category.type === "Income" ? styles.incomeBadge : styles.expenseBadge}`}>{category.type}</span>
                      </div>
                      <p>{category.description || "No description added"}</p>
                    </div>
                    <div className={styles.categoryActions}>
                      <button type="button" title="Edit category" aria-label={`Edit ${category.name}`} onClick={() => openEditDialog(category)}>
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button className={styles.deleteAction} type="button" title="Delete category" aria-label={`Delete ${category.name}`} onClick={() => setDeleting(category)}>
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className={styles.emptyState}>
              <Tags size={24} aria-hidden="true" />
              <strong>No categories found</strong>
              <span>Try another search or add a new {activeType.toLowerCase()} category.</span>
            </div>
          )}

          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>

      {dialogOpen && (
        <div className={styles.overlay} role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDialogOpen(false);
        }}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="category-modal-title">
            <header className={styles.modalHeader}>
              <div className={styles.modalTitleGroup}>
                <span className={styles.modalIcon}><Tags size={18} aria-hidden="true" /></span>
                <div>
                  <h2 id="category-modal-title">{editingId ? "Edit Category" : "Add Category"}</h2>
                  <p>Set up a clear label for your transactions.</p>
                </div>
              </div>
              <button className={styles.closeButton} type="button" aria-label="Close dialog" onClick={() => setDialogOpen(false)}>
                <X size={17} aria-hidden="true" />
              </button>
            </header>

            <form className={styles.categoryForm} onSubmit={saveCategory}>
              <label className={styles.fieldLabel}>
                <span>Category Name <i>*</i></span>
                <input autoFocus value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Enter category name..." required />
              </label>
              <label className={styles.fieldLabel}>
                Description
                <input value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder="Briefly describe this category..." />
              </label>

              <fieldset className={styles.typeField}>
                <legend>Type</legend>
                <div className={styles.typeChoices}>
                  <button className={draft.type === "Income" ? styles.incomeChoiceActive : ""} type="button" aria-pressed={draft.type === "Income"} onClick={() => setDraft((current) => ({ ...current, type: "Income" }))}>
                    <ArrowUp size={15} aria-hidden="true" /> Income
                  </button>
                  <button className={draft.type === "Expense" ? styles.expenseChoiceActive : ""} type="button" aria-pressed={draft.type === "Expense"} onClick={() => setDraft((current) => ({ ...current, type: "Expense" }))}>
                    <ArrowDown size={15} aria-hidden="true" /> Expense
                  </button>
                </div>
              </fieldset>

              <fieldset className={styles.iconField}>
                <legend>Icon</legend>
                <div className={styles.iconChoices}>
                  {iconChoices.map(({ key, label }) => {
                    const ChoiceIcon = iconComponents[key];
                    return (
                      <button
                        className={draft.icon === key ? styles.selectedIcon : ""}
                        key={key}
                        type="button"
                        aria-label={label}
                        aria-pressed={draft.icon === key}
                        onClick={() => setDraft((current) => ({ ...current, icon: key }))}
                      >
                        <ChoiceIcon size={18} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={styles.colorField}>
                <legend>Color</legend>
                <div className={styles.colorChoices}>
                  {colorChoices.map(({ key, label }) => (
                    <button
                      className={draft.color === key ? styles.selectedColor : ""}
                      key={key}
                      type="button"
                      aria-label={label}
                      aria-pressed={draft.color === key}
                      style={{ backgroundColor: THEME.colors[key] }}
                      onClick={() => setDraft((current) => ({ ...current, color: key }))}
                    >
                      {draft.color === key && <Check size={13} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </fieldset>

              {error && <p className={styles.formError} role="alert">{error}</p>}
              <div className={styles.modalActions}>
                <button className={styles.cancelButton} type="button" onClick={() => setDialogOpen(false)}>Cancel</button>
                <button className={styles.primaryButton} type="submit">
                  <Check size={14} aria-hidden="true" /> {editingId ? "Save Changes" : "Save Category"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleting && (
        <div className={styles.overlay} role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDeleting(null);
        }}>
          <section className={`${styles.modal} ${styles.confirmModal}`} role="alertdialog" aria-modal="true" aria-labelledby="category-delete-title">
            <header className={styles.modalHeader}>
              <div>
                <h2 id="category-delete-title">Delete Category?</h2>
                <p>This category will be removed from your local records.</p>
              </div>
              <button className={styles.closeButton} type="button" aria-label="Close dialog" onClick={() => setDeleting(null)}>
                <X size={17} aria-hidden="true" />
              </button>
            </header>
            <p className={styles.deleteCopy}><strong>{deleting.name}</strong> · {deleting.type}</p>
            <div className={styles.modalActions}>
              <button className={styles.cancelButton} type="button" onClick={() => setDeleting(null)}>Cancel</button>
              <button className={styles.deleteConfirm} type="button" onClick={confirmDelete}><Trash2 size={14} aria-hidden="true" /> Delete</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
