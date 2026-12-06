"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import {
  BUDGETS_STORAGE_KEY,
  CATEGORIES_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import styles from "./budgets.module.css";

type Budget = {
  id: string;
  month: string;
  category: string;
  amount: number;
};

type Transaction = {
  date: string;
  category: string;
  type: "Income" | "Expense";
  amount: number;
};

type BudgetRow = {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  status: "Healthy" | "Near Limit" | "Over Budget";
};

const defaultExpenseCategories = [
  "Server Cost",
  "Marketing",
  "Salaries",
  "Office Supplies",
  "Software Tools",
  "Cloud Hosting",
];

const defaultBudgetAmounts: Record<string, number> = {
  "Server Cost": 8000,
  Marketing: 10000,
  Salaries: 20000,
  "Office Supplies": 7000,
  "Software Tools": 5000,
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
  "--primary": THEME.colors.deepForest,
  "--primary-light": THEME.colors.warmIvory,
  "--primary-hover": THEME.colors.deepForest,
  "--secondary": THEME.colors.mutedOlive,
  "--accent": THEME.colors.warmBrass,
  "--background": THEME.gradients.page,
  "--card": THEME.components.card.background,
  "--surface": THEME.colors.white,
  "--surface-hover": THEME.colors.warmIvory,
  "--border": THEME.colors.border,
  "--text-primary": THEME.colors.charcoal,
  "--text-secondary": THEME.colors.mutedOlive,
  "--text-muted": THEME.colors.mutedOlive,
  "--success": THEME.colors.success,
  "--warning": THEME.colors.warning,
  "--danger": THEME.colors.danger,
  "--shadow-sm": THEME.shadows.card,
  "--shadow-md": THEME.shadows.cardHover,
} as CSSProperties;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function isMonth(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return false;
  }
  return true;
}

function getUniqueCategories(categories: string[]) {
  return Array.from(new Set(categories.map((category) => category.trim()).filter(Boolean)));
}

function readExpenseCategories(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;

  const categories: string[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      typeof item.type !== "string"
    ) {
      return null;
    }

    if (item.type === "Expense") categories.push(item.name);
  }

  return getUniqueCategories(categories);
}

function readTransactions(value: unknown): Transaction[] | null {
  if (!Array.isArray(value)) return null;

  const transactions: Transaction[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}/.test(item.date) ||
      typeof item.category !== "string" ||
      (item.type !== "Income" && item.type !== "Expense") ||
      typeof item.amount !== "number" ||
      !Number.isFinite(item.amount) ||
      item.amount < 0
    ) {
      return null;
    }

    transactions.push({
      date: item.date,
      category: item.category,
      type: item.type,
      amount: item.amount,
    });
  }

  return transactions;
}

function readBudgets(value: unknown): Budget[] | null {
  if (!Array.isArray(value)) return null;

  const budgets: Budget[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      !isMonth(item.month) ||
      typeof item.category !== "string" ||
      !item.category.trim() ||
      typeof item.amount !== "number" ||
      !Number.isFinite(item.amount) ||
      item.amount < 0
    ) {
      return null;
    }

    budgets.push({
      id: item.id,
      month: item.month,
      category: item.category,
      amount: item.amount,
    });
  }

  return budgets;
}

function createInitialBudgets(categories: string[], month: string): Budget[] {
  return categories.flatMap((category) => {
    const amount = defaultBudgetAmounts[category];
    if (!amount) return [];

    return [{
      id: `budget-${month}-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      month,
      category,
      amount,
    }];
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function createBudgetId() {
  return `budget-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function BudgetsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [budgetSearch, setBudgetSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCategory, setDraftCategory] = useState("");
  const [draftAmount, setDraftAmount] = useState("");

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

    try {
      const month = getCurrentMonth();
      setSelectedMonth(month);
      const storedCategories = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      const storedTransactions = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
      const storedBudgets = localStorage.getItem(BUDGETS_STORAGE_KEY);

      const categories = storedCategories === null
        ? defaultExpenseCategories
        : readExpenseCategories(JSON.parse(storedCategories));
      const parsedTransactions = storedTransactions === null
        ? []
        : readTransactions(JSON.parse(storedTransactions));

      if (categories === null || parsedTransactions === null) {
        throw new Error("Saved categories or transactions have an invalid format.");
      }

      const categoriesWithTransactions = getUniqueCategories([
        ...categories,
        ...parsedTransactions
          .filter((transaction) => transaction.type === "Expense")
          .map((transaction) => transaction.category),
      ]);

      let parsedBudgets: Budget[] | null;
      if (storedBudgets === null) {
        parsedBudgets = createInitialBudgets(categoriesWithTransactions, month);
        localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(parsedBudgets));
      } else {
        parsedBudgets = readBudgets(JSON.parse(storedBudgets));
      }

      if (parsedBudgets === null) {
        throw new Error("Saved budgets have an invalid format.");
      }

      setExpenseCategories(categoriesWithTransactions);
      setTransactions(parsedTransactions);
      setBudgets(parsedBudgets);
      setStorageReady(true);
    } catch {
      setError(
        "Saved budget data could not be read. Changes are disabled to protect your existing records.",
      );
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const expensesForMonth = useMemo(
    () => transactions.filter(
      (transaction) =>
        transaction.type === "Expense" &&
        transaction.date.slice(0, 7) === selectedMonth,
    ),
    [transactions, selectedMonth],
  );

  const spentByCategory = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of expensesForMonth) {
      totals.set(
        transaction.category,
        (totals.get(transaction.category) ?? 0) + transaction.amount,
      );
    }
    return totals;
  }, [expensesForMonth]);

  const monthBudgets = useMemo(
    () => budgets.filter((budget) => budget.month === selectedMonth),
    [budgets, selectedMonth],
  );

  const budgetRows = useMemo<BudgetRow[]>(() => {
    return monthBudgets
      .map((budget) => {
        const spent = spentByCategory.get(budget.category) ?? 0;
        const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
        const status: BudgetRow["status"] = percentage >= 100
          ? "Over Budget"
          : percentage >= 80
            ? "Near Limit"
            : "Healthy";

        return {
          budget,
          spent,
          remaining: budget.amount - spent,
          percentage,
          status,
        };
      })
      .filter((row) => row.budget.category.toLowerCase().includes(budgetSearch.trim().toLowerCase()))
      .filter((row) => statusFilter === "All statuses" || row.status === statusFilter)
      .sort((left, right) => left.budget.category.localeCompare(right.budget.category));
  }, [monthBudgets, budgetSearch, spentByCategory, statusFilter]);

  const totalBudget = monthBudgets.reduce((total, budget) => total + budget.amount, 0);
  const totalSpent = expensesForMonth.reduce((total, transaction) => total + transaction.amount, 0);
  const remaining = totalBudget - totalSpent;
  const usage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  function persistBudgets(nextBudgets: Budget[]) {
    if (!storageReady) {
      setError("Budget changes are disabled because saved data could not be loaded.");
      return false;
    }

    try {
      localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(nextBudgets));
      setBudgets(nextBudgets);
      setError("");
      return true;
    } catch {
      setError("Budget changes could not be saved to local storage. Please try again.");
      return false;
    }
  }

  function openCreateDialog() {
    if (!storageReady) return;
    if (expenseCategories.length === 0) {
      setError("Add an expense category before creating a budget.");
      return;
    }
    setEditingId(null);
    setDraftCategory(expenseCategories[0]);
    setDraftAmount("");
    setFormError("");
    setError("");
    setDialogOpen(true);
  }

  function openEditDialog(row: BudgetRow) {
    setEditingId(row.budget.id);
    setDraftCategory(row.budget.category);
    setDraftAmount(String(row.budget.amount));
    setFormError("");
    setError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setFormError("");
  }

  function handleSaveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(draftAmount);

    if (!draftCategory.trim()) {
      setFormError("Choose an expense category.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a monthly budget greater than zero.");
      return;
    }

    const duplicate = budgets.find(
      (budget) =>
        budget.month === selectedMonth &&
        budget.category === draftCategory &&
        budget.id !== editingId,
    );
    if (duplicate) {
      setFormError("A budget already exists for this category and month.");
      return;
    }

    const nextBudgets = editingId
      ? budgets.map((budget) =>
          budget.id === editingId
            ? { ...budget, category: draftCategory, amount }
            : budget,
        )
      : [
          ...budgets,
          {
            id: createBudgetId(),
            month: selectedMonth,
            category: draftCategory,
            amount,
          },
        ];

    if (persistBudgets(nextBudgets)) {
      setDialogOpen(false);
      setToast(editingId ? "Budget updated." : "Budget created.");
    }
  }

  function handleDeleteBudget(id: string) {
    if (!window.confirm("Delete this budget?")) return;
    const nextBudgets = budgets.filter((budget) => budget.id !== id);
    if (persistBudgets(nextBudgets)) setToast("Budget deleted.");
  }

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  if (!authorized || !loaded) {
    return <div className={styles.loading}>Loading budgets...</div>;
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
              <h1>Budgets</h1>
              <p className={styles.subtitle}>
                Track your monthly spending against your category budgets.
              </p>
            </div>
            <div className={styles.headingActions}>
              <label className={styles.monthPicker}>
                <span className={styles.srOnly}>Select budget month</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(event) => {
                    if (isMonth(event.target.value)) setSelectedMonth(event.target.value);
                  }}
                />
              </label>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={openCreateDialog}
                disabled={!storageReady}
              >
                <Plus size={16} aria-hidden="true" />
                Set Budget
              </button>
            </div>
          </section>

          {error && <div className={styles.errorMessage} role="alert">{error}</div>}

          <section className={`metric-grid ${styles.overviewStats}`} aria-label={`${formatMonth(selectedMonth)} budget summary`}>
            <article className={`metric-card ${styles.overviewMetric}`}>
              <span className="metric-icon forest"><Wallet size={19} aria-hidden="true" /></span>
              <div className={styles.statCopy}>
                <p>Total Expense Budget</p>
                <strong>{formatCurrency(totalBudget)}</strong>
                <em>{monthBudgets.length} budget categories</em>
              </div>
            </article>
            <article className={`metric-card ${styles.overviewMetric}`}>
              <span className="metric-icon warning"><Receipt size={19} aria-hidden="true" /></span>
              <div className={styles.statCopy}>
                <p>Total Spent</p>
                <strong>{formatCurrency(totalSpent)}</strong>
                <em>{usage.toFixed(1)}% of total budget used</em>
              </div>
            </article>
            <article className={`metric-card ${styles.overviewMetric}`}>
              <span className={`metric-icon ${remaining < 0 ? "warning" : "success"}`}>
                {remaining < 0
                  ? <AlertTriangle size={19} aria-hidden="true" />
                  : <CheckCircle2 size={19} aria-hidden="true" />}
              </span>
              <div className={styles.statCopy}>
                <p>Remaining</p>
                <strong className={remaining < 0 ? styles.negativeValue : ""}>{formatCurrency(remaining)}</strong>
                <em>{formatMonth(selectedMonth)}</em>
              </div>
            </article>
          </section>

          <section className={styles.budgetsSection}>
            <article className={`clients-card ${styles.budgetCard}`}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>Expense Budget Categories</h2>
                  <p>Monthly allocation and spend by category</p>
                </div>
                <span className={styles.categoryCount}>
                  {monthBudgets.length} {monthBudgets.length === 1 ? "category" : "categories"}
                </span>
              </div>

              {monthBudgets.length > 0 && (
                <div className={`clients-filters ${styles.tableFilters}`}>
                  <label className="clients-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      aria-label="Filter budget categories"
                      placeholder="Search budget categories..."
                      value={budgetSearch}
                      onChange={(event) => setBudgetSearch(event.target.value)}
                    />
                  </label>
                  <label className="clients-select">
                    <Filter size={15} aria-hidden="true" />
                    <span>Status:</span>
                    <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                      <option>All statuses</option>
                      <option>Healthy</option>
                      <option>Near Limit</option>
                      <option>Over Budget</option>
                    </select>
                  </label>
                </div>
              )}

              {monthBudgets.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}><Wallet size={23} aria-hidden="true" /></span>
                  <h3>No budgets for {formatMonth(selectedMonth)}</h3>
                  <p>Create a category budget to start tracking your expenses.</p>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={openCreateDialog}
                    disabled={!storageReady}
                  >
                    <Plus size={17} aria-hidden="true" />
                    Create a budget
                  </button>
                </div>
              ) : budgetRows.length === 0 ? (
                <div className={styles.emptySearch}>
                  No budget categories match "{budgetSearch}".
                </div>
              ) : (
                <>
                  <div className={`clients-table-scroll ${styles.tableScroller}`}>
                    <table className={`clients-table ${styles.budgetTable}`}>
                      <thead>
                        <tr>
                          <th>Expense Category</th>
                          <th>Monthly Budget</th>
                          <th>Spent</th>
                          <th>Remaining</th>
                          <th>Budget Used</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {budgetRows.map((row, index) => (
                          <tr key={row.budget.id}>
                            <td>
                              <div className="client-company">
                                <span className={`client-avatar tone-${index % 4}`}><Wallet size={13} aria-hidden="true" /></span>
                                <span><strong>{row.budget.category}</strong><small>Expense category</small></span>
                              </div>
                            </td>
                            <td>{formatCurrency(row.budget.amount)}</td>
                            <td>{formatCurrency(row.spent)}</td>
                            <td className={row.remaining < 0 ? styles.negativeValue : ""}>{formatCurrency(row.remaining)}</td>
                            <td>
                              <div className={styles.progressCell}>
                                <div className={styles.progressTrack}>
                                  <span
                                    className={
                                      row.status === "Over Budget"
                                        ? styles.progressOver
                                        : row.status === "Near Limit"
                                          ? styles.progressNear
                                          : styles.progressHealthy
                                    }
                                    style={{ width: `${Math.min(row.percentage, 100)}%` }}
                                  />
                                </div>
                                <strong>{row.percentage.toFixed(1)}%</strong>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`${styles.statusBadge} ${
                                  row.status === "Over Budget"
                                    ? styles.statusOver
                                    : row.status === "Near Limit"
                                      ? styles.statusNear
                                      : styles.statusHealthy
                                }`}
                              >
                                {row.status === "Over Budget"
                                  ? <AlertTriangle size={13} aria-hidden="true" />
                                  : <CheckCircle2 size={13} aria-hidden="true" />}
                                {row.status}
                              </span>
                            </td>
                            <td>
                              <span className="client-actions">
                                <button
                                  type="button"
                                  title="Edit budget"
                                  aria-label={`Edit ${row.budget.category} budget`}
                                  onClick={() => openEditDialog(row)}
                                  disabled={!storageReady}
                                >
                                  <Pencil size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete budget"
                                  aria-label={`Delete ${row.budget.category} budget`}
                                  onClick={() => handleDeleteBudget(row.budget.id)}
                                  disabled={!storageReady}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="clients-table-footer">
                    <span>Showing {budgetRows.length} of {monthBudgets.length} categories</span>
                  </div>
                </>
              )}
            </article>
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-dialog-title"
          >
            <header className={styles.modalHeader}>
              <div>
                <h2 id="budget-dialog-title">{editingId ? "Edit Budget" : "Set a Budget"}</h2>
                <p>Set an expense limit for {formatMonth(selectedMonth)}.</p>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={closeDialog}
                aria-label="Close dialog"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <form className={styles.budgetForm} onSubmit={handleSaveBudget}>
              <label>
                <span>Expense Category</span>
                <select
                  value={draftCategory}
                  onChange={(event) => setDraftCategory(event.target.value)}
                  required
                >
                  {!expenseCategories.includes(draftCategory) && draftCategory && (
                    <option value={draftCategory}>{draftCategory}</option>
                  )}
                  {expenseCategories.map((category) => (
                    <option value={category} key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Monthly Budget Amount</span>
                <div className={styles.amountInput}>
                  <span>$</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={draftAmount}
                    onChange={(event) => setDraftAmount(event.target.value)}
                    required
                  />
                </div>
              </label>
              {formError && <p className={styles.formError} role="alert">{formError}</p>}
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelButton} onClick={closeDialog}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryButton} disabled={!storageReady}>
                  {editingId ? "Save Changes" : "Create Budget"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
