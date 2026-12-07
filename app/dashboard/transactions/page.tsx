"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CATEGORIES_STORAGE_KEY,
  CLIENTS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import Sidebar, { Icon } from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";

type TransactionType = "Income" | "Expense";

type Transaction = {
  id: string;
  date: string;
  description: string;
  category: string;
  client: string;
  type: TransactionType;
  paymentMethod: string;
  amount: number;
};

type TransactionDraft = Omit<Transaction, "id" | "amount"> & { amount: string };

type Customer = {
  company: string;
};

type TransactionCategory = {
  name: string;
  type: TransactionType;
};

const pageSize = 8;
const defaultCategories: TransactionCategory[] = [
  { name: "Subscription", type: "Income" },
  { name: "Server", type: "Expense" },
  { name: "Marketing", type: "Expense" },
  { name: "Salaries", type: "Expense" },
  { name: "Services", type: "Income" },
];
const paymentMethods = ["Credit Card", "Bank Transfer", "UPI", "Stripe", "PayPal", "Cash"] as const;

const transactionTheme = {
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

const initialTransactions: Transaction[] = [
  { id: "transaction-1", date: "2026-01-15", description: "Monthly Subscription (Pro Plan)", category: "Subscription", client: "TechNova Solutions", type: "Income", paymentMethod: "Credit Card", amount: 4999 },
  { id: "transaction-2", date: "2026-01-14", description: "Server Hosting Cost", category: "Server", client: "", type: "Expense", paymentMethod: "Bank Transfer", amount: 2000 },
  { id: "transaction-3", date: "2026-01-12", description: "Marketing Campaign", category: "Marketing", client: "", type: "Expense", paymentMethod: "UPI", amount: 1500 },
  { id: "transaction-4", date: "2026-01-10", description: "Annual License Sale", category: "Subscription", client: "Digital Solutions", type: "Income", paymentMethod: "Stripe", amount: 12000 },
  { id: "transaction-5", date: "2026-01-08", description: "Team Salary", category: "Salaries", client: "", type: "Expense", paymentMethod: "Bank Transfer", amount: 8000 },
  { id: "transaction-6", date: "2026-01-05", description: "Premium Plan Renewal", category: "Subscription", client: "Alpha Corp", type: "Income", paymentMethod: "PayPal", amount: 7499 },
  { id: "transaction-7", date: "2026-01-03", description: "Database Upgrade", category: "Server", client: "", type: "Expense", paymentMethod: "Credit Card", amount: 3200 },
  { id: "transaction-8", date: "2026-01-01", description: "Consulting Services", category: "Services", client: "NextGen Ltd", type: "Income", paymentMethod: "Bank Transfer", amount: 6000 },
];

const emptyDraft = (): TransactionDraft => ({
  date: "",
  description: "",
  category: "Subscription",
  client: "",
  type: "Income",
  paymentMethod: "Credit Card",
  amount: "",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readTransactionCategories(value: unknown): TransactionCategory[] | null {
  if (!Array.isArray(value)) return null;

  const parsed: TransactionCategory[] = [];
  for (const entry of value) {
    if (
      !isRecord(entry) ||
      typeof entry.name !== "string" ||
      !entry.name.trim() ||
      (entry.type !== "Income" && entry.type !== "Expense")
    ) {
      return null;
    }

    parsed.push({ name: entry.name.trim(), type: entry.type });
  }

  return parsed;
}

function isTransactionList(value: unknown): value is Transaction[] {
  return Array.isArray(value) && value.every((entry) =>
    isRecord(entry) &&
    typeof entry.id === "string" &&
    typeof entry.date === "string" &&
    typeof entry.description === "string" &&
    typeof entry.category === "string" &&
    typeof entry.client === "string" &&
    (entry.type === "Income" || entry.type === "Expense") &&
    typeof entry.paymentMethod === "string" &&
    typeof entry.amount === "number" &&
    Number.isFinite(entry.amount) &&
    entry.amount >= 0,
  );
}

function readCustomers(value: unknown): Customer[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) =>
    isRecord(entry) && typeof entry.company === "string" ? [{ company: entry.company }] : [],
  );
}

function getToday() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function TransactionsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categoryRecords, setCategoryRecords] = useState<TransactionCategory[]>(defaultCategories);
  const [customerRecords, setCustomerRecords] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TransactionDraft>(emptyDraft);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);
      setCurrentYear(new Date().getFullYear());

      const saved = window.localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
      if (!saved) {
        setTransactions(initialTransactions);
      } else {
        const parsed: unknown = JSON.parse(saved);
        if (!isTransactionList(parsed)) {
          throw new Error("Saved transactions are invalid.");
        }
        setTransactions(parsed);
      }

      try {
        const savedCategories = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
        if (savedCategories === null) {
          setCategoryRecords(defaultCategories);
        } else {
          const parsedCategories: unknown = JSON.parse(savedCategories);
          const records = readTransactionCategories(parsedCategories);
          if (records === null) {
            throw new Error("Saved categories are invalid.");
          }
          setCategoryRecords(records);
        }
      } catch {
        setCategoryRecords(defaultCategories);
        setError("Could not load saved categories. Default transaction categories are shown.");
      }

      try {
        const savedCustomers = window.localStorage.getItem(CLIENTS_STORAGE_KEY);
        if (savedCustomers) setCustomerRecords(readCustomers(JSON.parse(savedCustomers)));
      } catch {
        setError("Could not load saved client names. You can still add transactions without a client.");
      }
    } catch {
      setError("Could not load saved transactions. The sample transactions are shown instead.");
      setTransactions(initialTransactions);
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!authorized || !loaded) return;
    try {
      window.localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      setError("Transaction changes could not be saved. Check your browser storage settings.");
    }
  }, [authorized, loaded, transactions]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const clients = useMemo(() => {
    const names = new Set(customerRecords.map((customer) => customer.company));
    transactions.forEach((transaction) => {
      if (transaction.client) names.add(transaction.client);
    });
    return Array.from(names).sort((first, second) => first.localeCompare(second));
  }, [customerRecords, transactions]);

  const categoryOptions = useMemo(() => {
    const options = [...categoryRecords];
    for (const transaction of transactions) {
      if (!options.some((category) =>
        category.name === transaction.category && category.type === transaction.type
      )) {
        options.push({ name: transaction.category, type: transaction.type });
      }
    }
    return options;
  }, [categoryRecords, transactions]);
  const filterCategories = Array.from(new Set(categoryOptions.map((category) => category.name)))
    .sort((first, second) => first.localeCompare(second));
  const draftCategories = categoryOptions.filter((category) => category.type === draft.type);

  const filteredTransactions = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const searchable = `${transaction.description} ${transaction.category} ${transaction.client} ${transaction.paymentMethod}`.toLowerCase();
      const matchesSearch = !searchTerm || searchable.includes(searchTerm);
      const matchesType = typeFilter === "All" || transaction.type === typeFilter;
      const matchesCategory = categoryFilter === "All" || transaction.category === categoryFilter;
      const matchesClient = clientFilter === "All" || transaction.client === clientFilter;
      const matchesFrom = !fromDate || transaction.date >= fromDate;
      const matchesTo = !toDate || transaction.date <= toDate;
      return matchesSearch && matchesType && matchesCategory && matchesClient && matchesFrom && matchesTo;
    }).sort((first, second) => second.date.localeCompare(first.date));
  }, [categoryFilter, clientFilter, fromDate, query, toDate, transactions, typeFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const visibleTransactions = filteredTransactions.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function openCreateDialog() {
    setEditingId(null);
    setDraft({
      ...emptyDraft(),
      date: getToday(),
      category: categoryOptions.find((category) => category.type === "Income")?.name ?? "",
    });
    setError("");
    setDialogOpen(true);
  }

  function openEditDialog(transaction: Transaction) {
    setEditingId(transaction.id);
    setDraft({
      date: transaction.date,
      description: transaction.description,
      category: transaction.category,
      client: transaction.client,
      type: transaction.type,
      paymentMethod: transaction.paymentMethod,
      amount: String(transaction.amount),
    });
    setError("");
    setDialogOpen(true);
  }

  function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(draft.amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    const transaction: Transaction = {
      ...draft,
      id: editingId ?? crypto.randomUUID(),
      description: draft.description.trim(),
      amount: value,
    };
    setTransactions((current) => editingId
      ? current.map((entry) => entry.id === editingId ? transaction : entry)
      : [transaction, ...current]);
    setDialogOpen(false);
    setPage(1);
    setToast(editingId ? "Transaction updated." : "Transaction added.");
    setError("");
  }

  function confirmDelete() {
    if (!deleting) return;
    setTransactions((current) => current.filter((entry) => entry.id !== deleting.id));
    setToast("Transaction deleted.");
    setDeleting(null);
  }

  if (!authorized || !loaded) {
    return (
      <main
        className="dashboard-loading"
        style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}
      >
        Loading transactions...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={transactionTheme}>
      {toast && (
        <div className="clients-toast client-toast-success" role="status" aria-live="polite">
          <Icon name="check" size={16} />{toast}
        </div>
      )}
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}>
            <Icon name="menu" />
          </button>
          <DashboardSearch />
          <div className="dashboard-header-actions">
            <button className="dashboard-header-logout" type="button" onClick={signOut}>
              <Icon name="logout" size={16} /><span>Logout</span>
            </button>
            <DashboardProfileMenu />
          </div>
        </header>

        <div className="dashboard-content transactions-content">
          <div className="dashboard-title-row transactions-title-row">
            <div className="transactions-heading">
              <span><h1>Transactions</h1><p>Track all company income and expenses.</p></span>
            </div>
            <button className="clients-add-button" type="button" onClick={openCreateDialog}>
              <Icon name="plus" size={16} /> Add Transaction
            </button>
          </div>

          {error && <p className="clients-message error" role="alert">{error}</p>}

          <section className="transactions-card">
            <div className="transactions-filters">
              <label className="transactions-search">
                <Icon name="search" size={16} />
                <input
                  aria-label="Search transactions"
                  placeholder="Search transactions..."
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <label className="transactions-select">
                <Icon name="transfer" size={15} />
                <select aria-label="Filter by transaction type" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}>
                  <option value="All">Type: All</option>
                  <option value="Income">Income</option>
                  <option value="Expense">Expense</option>
                </select>
              </label>
              <label className="transactions-select">
                <Icon name="categories" size={15} />
                <select aria-label="Filter by category" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}>
                  <option value="All">Category: All</option>
                  {filterCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label className="transactions-select">
                <Icon name="users" size={15} />
                <select aria-label="Filter by client" value={clientFilter} onChange={(event) => { setClientFilter(event.target.value); setPage(1); }}>
                  <option value="All">Client: All</option>
                  <option value="">No client</option>
                  {clients.map((client) => <option key={client} value={client}>{client}</option>)}
                </select>
              </label>
              <label className="transactions-date-filter">
                <Icon name="calendar" size={15} />
                <span>Date Range</span>
                <input aria-label="Start date" type="date" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} />
                <span>to</span>
                <input aria-label="End date" type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} />
              </label>
            </div>

            <div className="transactions-table-scroll">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Client</th>
                    <th>Type</th>
                    <th>Payment Method</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTransactions.map((transaction, index) => (
                    <tr key={transaction.id}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>{formatDate(transaction.date)}</td>
                      <td><strong>{transaction.description}</strong></td>
                      <td><span className={`transaction-category category-${transaction.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{transaction.category}</span></td>
                      <td>{transaction.client || "—"}</td>
                      <td>
                        <span className={`transaction-type ${transaction.type.toLowerCase()}`}>
                          <Icon name="trend" size={14} />{transaction.type}
                        </span>
                      </td>
                      <td>{transaction.paymentMethod}</td>
                      <td><strong className={`transaction-amount ${transaction.type.toLowerCase()}`}>{transaction.type === "Income" ? "+" : "-"}{formatCurrency(transaction.amount)}</strong></td>
                      <td>
                        <div className="transaction-actions">
                          <button type="button" title="Edit transaction" aria-label={`Edit ${transaction.description}`} onClick={() => openEditDialog(transaction)}><Icon name="edit" size={15} /></button>
                          <button className="delete" type="button" title="Delete transaction" aria-label={`Delete ${transaction.description}`} onClick={() => setDeleting(transaction)}><Icon name="trash" size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleTransactions.length === 0 && <p className="clients-empty">No transactions match these filters.</p>}
            </div>

            <div className="clients-table-footer">
              <span>Showing {filteredTransactions.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredTransactions.length)} of {filteredTransactions.length}</span>
              <nav className="clients-pagination" aria-label="Transaction pages">
                <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><Icon name="chevronLeft" size={15} /></button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    className={page === pageNumber ? "active" : ""}
                    key={pageNumber}
                    type="button"
                    aria-current={page === pageNumber ? "page" : undefined}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><Icon name="chevronRight" size={15} /></button>
              </nav>
            </div>
          </section>
          <footer className="dashboard-footer">© {currentYear ?? ""} Zakhira Business Management System</footer>
        </div>
      </section>

      {dialogOpen && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDialogOpen(false);
        }}>
          <section className="client-modal transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
            <header className="client-modal-heading">
              <div>
                <h2 id="transaction-modal-title">{editingId ? "Edit Transaction" : "Add Transaction"}</h2>
                <p>Enter the transaction details below.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setDialogOpen(false)}><Icon name="close" size={18} /></button>
            </header>
            <form className="transaction-form" onSubmit={saveTransaction}>
              <label className="wide">Description
                <input autoFocus value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder="e.g. Monthly subscription" required />
              </label>
              <label>Date
                <input type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} required />
              </label>
              <label>Amount
                <input type="number" min="0.01" step="0.01" value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))} placeholder="0.00" required />
              </label>
              <label>Type
                <select value={draft.type} onChange={(event) => {
                  const type = event.target.value as TransactionType;
                  setDraft((current) => ({
                    ...current,
                    type,
                    category: categoryOptions.find((category) => category.type === type && category.name === current.category)?.name
                      ?? categoryOptions.find((category) => category.type === type)?.name
                      ?? "",
                  }));
                }}>
                  <option value="Income">Income</option>
                  <option value="Expense">Expense</option>
                </select>
              </label>
              <label>Category
                <select value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} required>
                  {draftCategories.length === 0
                    ? <option value="" disabled>No {draft.type.toLowerCase()} categories available</option>
                    : draftCategories.map((category) => <option key={category.name} value={category.name}>{category.name}</option>)}
                </select>
              </label>
              <label>Client (Optional)
                <select value={draft.client} onChange={(event) => setDraft((current) => ({ ...current, client: event.target.value }))}>
                  <option value="">No client</option>
                  {clients.map((client) => <option key={client} value={client}>{client}</option>)}
                </select>
              </label>
              <label>Payment Method
                <select value={draft.paymentMethod} onChange={(event) => setDraft((current) => ({ ...current, paymentMethod: event.target.value }))}>
                  {paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}
                </select>
              </label>
              {error && <p className="client-form-error">{error}</p>}
              <div className="client-modal-actions">
                <button className="client-cancel-button" type="button" onClick={() => setDialogOpen(false)}>Cancel</button>
                <button className="clients-add-button" type="submit"><Icon name="check" size={14} />{editingId ? "Save Changes" : "Add Transaction"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleting && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDeleting(null);
        }}>
          <section className="client-modal transaction-confirm-modal client-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-transaction-title">
            <header className="client-modal-heading">
              <div>
                <span className="client-delete-icon"><Icon name="trash" size={19} /></span>
                <h2 id="delete-transaction-title">Delete Transaction?</h2>
                <p>This action will remove the transaction from your local records.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setDeleting(null)}><Icon name="close" size={18} /></button>
            </header>
            <p className="transaction-delete-copy"><strong>{deleting.description}</strong> — {formatCurrency(deleting.amount)}</p>
            <div className="client-modal-actions">
              <button className="client-cancel-button" type="button" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="transaction-delete-confirm" type="button" onClick={confirmDelete}><Icon name="trash" size={14} /> Delete</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
