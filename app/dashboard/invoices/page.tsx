"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CLIENTS_STORAGE_KEY, INVOICES_STORAGE_KEY, SESSION_STORAGE_KEY } from "../../auth/session";
import { THEME } from "../../theme/theme";
import Sidebar, { Icon } from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";

type InvoiceStatus = "Paid" | "Unpaid" | "Overdue";

type Invoice = {
  id: string;
  number: string;
  client: string;
  clientEmail: string;
  plan: string;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  amountPaid: number;
  status: InvoiceStatus;
  notes: string;
};

type Customer = {
  company: string;
  email: string;
  plan: string;
};

const invoiceStatuses: readonly string[] = ["Paid", "Unpaid", "Overdue"];
const pageSize = 5;

const invoiceTheme = {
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

function makeSeedInvoice(
  number: string,
  client: string,
  plan: string,
  invoiceDate: string,
  dueDate: string,
  amount: number,
  status: InvoiceStatus,
): Invoice {
  return {
    id: number,
    number,
    client,
    clientEmail: "",
    plan,
    invoiceDate,
    dueDate,
    amount,
    amountPaid: status === "Paid" ? amount : 0,
    status,
    notes: "",
  };
}

const initialInvoices: Invoice[] = [
  makeSeedInvoice("INV-2026-001", "ABC Corp", "Business Pro", "2026-11-02", "2026-11-30", 499, "Paid"),
  makeSeedInvoice("INV-2026-002", "John Doe Ltd", "Basic", "2026-11-06", "2026-12-06", 299, "Unpaid"),
  makeSeedInvoice("INV-2026-003", "MS Solutions", "Enterprise", "2026-10-15", "2026-11-14", 799, "Overdue"),
  makeSeedInvoice("INV-2026-004", "KT Traders", "Business Pro", "2026-11-20", "2026-12-20", 499, "Paid"),
  makeSeedInvoice("INV-2026-005", "Delta Partners", "Basic", "2026-11-22", "2026-12-22", 299, "Paid"),
  makeSeedInvoice("INV-2026-006", "TechNova Solutions", "Business Plus", "2026-10-08", "2026-11-07", 1499, "Paid"),
  makeSeedInvoice("INV-2026-007", "Digital Mind", "Business Pro", "2026-10-10", "2026-11-09", 1499, "Paid"),
  makeSeedInvoice("INV-2026-008", "Alpha Corp", "Enterprise", "2026-09-11", "2026-10-11", 1799, "Paid"),
  makeSeedInvoice("INV-2026-009", "NextGen Ltd", "Business Plus", "2026-09-14", "2026-10-14", 1799, "Paid"),
  makeSeedInvoice("INV-2026-010", "Creative Studio", "Enterprise", "2026-08-16", "2026-09-15", 1927, "Paid"),
  makeSeedInvoice("INV-2026-011", "BizBoard", "Business Pro", "2026-08-20", "2026-09-19", 831, "Overdue"),
  makeSeedInvoice("INV-2026-012", "DataSphere", "Basic", "2026-07-22", "2026-08-21", 701, "Unpaid"),
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readInvoiceList(value: unknown): Invoice[] | null {
  if (!Array.isArray(value)) return null;

  const parsed: Invoice[] = [];
  for (const entry of value) {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.number !== "string" ||
      typeof entry.client !== "string" ||
      typeof entry.plan !== "string" ||
      typeof entry.invoiceDate !== "string" ||
      typeof entry.dueDate !== "string" ||
      typeof entry.amount !== "number" ||
      !Number.isFinite(entry.amount) ||
      typeof entry.status !== "string" ||
      !invoiceStatuses.includes(entry.status)
    ) {
      return null;
    }

    const amountPaid = typeof entry.amountPaid === "number" && Number.isFinite(entry.amountPaid)
      ? Math.min(Math.max(entry.amountPaid, 0), entry.amount)
      : entry.status === "Paid" ? entry.amount : 0;
    parsed.push({
      id: entry.id,
      number: entry.number,
      client: entry.client,
      clientEmail: typeof entry.clientEmail === "string" ? entry.clientEmail : "",
      plan: entry.plan,
      invoiceDate: entry.invoiceDate,
      dueDate: entry.dueDate,
      amount: entry.amount,
      amountPaid,
      status: entry.status as InvoiceStatus,
      notes: typeof entry.notes === "string" ? entry.notes : "",
    });
  }
  return parsed;
}

function readCustomers(value: unknown): Customer[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!isRecord(entry) || typeof entry.company !== "string" || typeof entry.email !== "string") {
      return [];
    }
    return [{
      company: entry.company,
      email: entry.email,
      plan: typeof entry.plan === "string" ? entry.plan : "Business Pro",
    }];
  });
}

function getToday() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function addDays(dateValue: string, days: number) {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + days);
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

export default function InvoicesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [customerRecords, setCustomerRecords] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedEmail, setSelectedEmail] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("Business Pro");
  const [amount, setAmount] = useState("499");
  const [amountPaid, setAmountPaid] = useState("0");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [openActions, setOpenActions] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);

      const saved = window.localStorage.getItem(INVOICES_STORAGE_KEY);
      if (!saved) {
        setInvoices(initialInvoices);
      } else {
        const parsed = readInvoiceList(JSON.parse(saved));
        if (!parsed) {
          throw new Error("Saved invoice records are invalid.");
        }
        setInvoices(parsed);
      }
      const savedCustomers = window.localStorage.getItem(CLIENTS_STORAGE_KEY);
      if (savedCustomers) {
        try {
          setCustomerRecords(readCustomers(JSON.parse(savedCustomers)));
        } catch {
          setError("Could not read saved client contact details. Sample invoices remain available.");
        }
      }
    } catch {
      setError("Could not load saved invoices. The sample invoices are shown instead.");
      setInvoices(initialInvoices);
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!authorized || !loaded) return;
    try {
      window.localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
    } catch {
      setError("Invoice changes could not be saved. Check your browser storage settings.");
    }
  }, [authorized, invoices, loaded]);

  const clients = useMemo(
    () => {
      const options = new Map<string, Customer>();
      customerRecords.forEach((customer) => options.set(customer.company, customer));
      invoices.forEach((invoice) => {
        if (!options.has(invoice.client)) {
          options.set(invoice.client, { company: invoice.client, email: invoice.clientEmail, plan: invoice.plan });
        }
      });
      if (options.size === 0) {
        initialInvoices.forEach((invoice) => {
          options.set(invoice.client, { company: invoice.client, email: invoice.clientEmail, plan: invoice.plan });
        });
      }
      return Array.from(options.values()).sort((first, second) => first.company.localeCompare(second.company));
    },
    [customerRecords, invoices],
  );
  const plans = useMemo(
    () => Array.from(new Set([
      ...invoices.map((invoice) => invoice.plan),
      ...clients.map((client) => client.plan),
    ])).sort(),
    [clients, invoices],
  );
  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const text = query.trim().toLowerCase();
      const matchesText = !text ||
        invoice.number.toLowerCase().includes(text) ||
        invoice.client.toLowerCase().includes(text);
      const matchesStatus = statusFilter === "All" || invoice.status === statusFilter;
      const matchesPlan = planFilter === "All" || invoice.plan === planFilter;
      const matchesFrom = !fromDate || invoice.invoiceDate >= fromDate;
      const matchesTo = !toDate || invoice.invoiceDate <= toDate;
      return matchesText && matchesStatus && matchesPlan && matchesFrom && matchesTo;
    });
  }, [fromDate, invoices, planFilter, query, statusFilter, toDate]);

  const pageCount = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const visibleInvoices = filteredInvoices.slice((page - 1) * pageSize, page * pageSize);
  const totalInvoiced = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const totalPaid = invoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0);
  const totalOverdue = invoices.reduce(
    (sum, invoice) => sum + (invoice.status === "Overdue" ? invoice.amount - invoice.amountPaid : 0),
    0,
  );
  const remainingBalance = Math.max(0, Number(amount) - Number(amountPaid));

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function openCreateInvoice() {
    const today = getToday();
    const firstClient = clients[0];
    const initialPlan = firstClient?.plan || "Business Pro";
    setInvoiceDate(today);
    setDueDate(addDays(today, 30));
    setSelectedClient(firstClient?.company ?? "");
    setSelectedEmail(firstClient?.email ?? "");
    setSelectedPlan(initialPlan);
    setAmount(String(invoices.find((invoice) => invoice.plan === initialPlan)?.amount ?? 499));
    setAmountPaid("0");
    setError("");
    setToast("");
    setCreating(true);
  }

  function chooseClient(company: string) {
    setSelectedClient(company);
    const customer = clients.find((entry) => entry.company === company);
    setSelectedEmail(customer?.email ?? "");
    const nextPlan = customer?.plan || "Business Pro";
    setSelectedPlan(nextPlan);
    setAmount(String(invoices.find((invoice) => invoice.plan === nextPlan)?.amount ?? 499));
  }

  function saveInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const selectedInvoiceDate = String(formData.get("invoiceDate") ?? "");
    const selectedDueDate = String(formData.get("dueDate") ?? "");
    const enteredAmount = Number(formData.get("amount"));
    const enteredAmountPaid = Number(formData.get("amountPaid"));
    const enteredEmail = String(formData.get("clientEmail") ?? "").trim();
    if (selectedDueDate < selectedInvoiceDate) {
      setError("Due date must be on or after the invoice date.");
      return;
    }
    if (
      !Number.isFinite(enteredAmount) ||
      enteredAmount <= 0 ||
      !Number.isFinite(enteredAmountPaid) ||
      enteredAmountPaid < 0 ||
      enteredAmountPaid > enteredAmount
    ) {
      setError("Enter a valid plan amount and a paid amount between zero and the plan total.");
      return;
    }

    const company = String(formData.get("client") ?? "");
    const customer = clients.find((entry) => entry.company === company);
    const status: InvoiceStatus = enteredAmountPaid >= enteredAmount
      ? "Paid"
      : selectedDueDate < getToday() ? "Overdue" : "Unpaid";
    const nextSequence = invoices.reduce((highest, invoice) => {
      const sequence = Number(invoice.number.split("-").pop());
      return Number.isFinite(sequence) ? Math.max(highest, sequence) : highest;
    }, 0) + 1;
    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      number: `INV-${new Date().getFullYear()}-${String(nextSequence).padStart(3, "0")}`,
      client: company,
      clientEmail: enteredEmail || customer?.email || "",
      plan: String(formData.get("plan") ?? ""),
      invoiceDate: selectedInvoiceDate,
      dueDate: selectedDueDate,
      amount: enteredAmount,
      amountPaid: enteredAmountPaid,
      status,
      notes: String(formData.get("notes") ?? "").trim(),
    };

    setInvoices((current) => [newInvoice, ...current]);
    setCreating(false);
    setPage(1);
    setToast(newInvoice.clientEmail
      ? `${newInvoice.number} created. An email draft is opening for ${newInvoice.client}.`
      : `${newInvoice.number} created and saved.`);
    setError("");
    if (newInvoice.clientEmail) emailInvoice(newInvoice);
  }

  function updateStatus(invoice: Invoice, status: InvoiceStatus) {
    setInvoices((current) => current.map((entry) => entry.id === invoice.id
      ? { ...entry, status, amountPaid: status === "Paid" ? entry.amount : entry.amountPaid }
      : entry));
    setOpenActions(null);
    setToast(`${invoice.number} marked ${status.toLowerCase()}.`);
  }

  function deleteInvoice(invoice: Invoice) {
    setOpenActions(null);
    setDeletingInvoice(invoice);
  }

  function confirmDeleteInvoice() {
    if (!deletingInvoice) return;
    setInvoices((current) => current.filter((entry) => entry.id !== deletingInvoice.id));
    setToast(`${deletingInvoice.number} deleted.`);
    setDeletingInvoice(null);
  }

  function downloadInvoice(invoice: Invoice) {
    const content = [
      `Invoice: ${invoice.number}`,
      `Client: ${invoice.client}`,
      `Email: ${invoice.clientEmail}`,
      `Plan: ${invoice.plan}`,
      `Invoice date: ${formatDate(invoice.invoiceDate)}`,
      `Due date: ${formatDate(invoice.dueDate)}`,
      `Status: ${invoice.status}`,
      `Plan amount: ${formatCurrency(invoice.amount)}`,
      `Paid so far: ${formatCurrency(invoice.amountPaid)}`,
      `Remaining balance: ${formatCurrency(Math.max(0, invoice.amount - invoice.amountPaid))}`,
      invoice.notes ? `Notes: ${invoice.notes}` : "",
    ].filter(Boolean).join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.number}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast(`${invoice.number} downloaded.`);
  }

  function emailInvoice(invoice: Invoice) {
    const recipient = invoice.clientEmail || clients.find((customer) => customer.company === invoice.client)?.email || "";
    if (!recipient) {
      setError(`No email address is saved for ${invoice.client}. Add one in Clients before sending.`);
      return;
    }
    setToast(`Email draft prepared for ${invoice.client}.`);
    const subject = encodeURIComponent(`Invoice ${invoice.number}`);
    const body = encodeURIComponent(
      `Hello ${invoice.client},\n\nYour ${invoice.plan} subscription invoice is ready.\n\nPlan amount: ${formatCurrency(invoice.amount)}\nPaid so far: ${formatCurrency(invoice.amountPaid)}\nRemaining balance: ${formatCurrency(Math.max(0, invoice.amount - invoice.amountPaid))}\nDue date: ${formatDate(invoice.dueDate)}\n\nInvoice number: ${invoice.number}`,
    );
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  }

  if (!authorized || !loaded) {
    return (
      <main
        className="dashboard-loading"
        style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}
      >
        Loading invoices...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={invoiceTheme}>
      {toast && (
        <div className="clients-toast" role="status" aria-live="polite">
          <Icon name="check" size={16} />
          {toast}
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

        <div className="dashboard-content invoice-content">
          <div className="dashboard-title-row invoice-title-row">
            <div>
              <h1>Invoices</h1>
              <p>Subscription billing for Zakhira clients.</p>
            </div>
            <button className="clients-add-button" type="button" onClick={openCreateInvoice}>
              <Icon name="plus" size={16} /> Create Invoice
            </button>
          </div>

          {error && <p className="clients-message error" role="alert">{error}</p>}

          <section className="invoice-metrics" aria-label="Invoice totals">
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon invoiced"><Icon name="receipt" size={20} /></span>
              <span><small>Total Invoiced</small><strong>{formatCurrency(totalInvoiced)}</strong><em>Across all invoices</em></span>
            </article>
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon paid"><Icon name="wallet" size={20} /></span>
              <span><small>Total Paid</small><strong>{formatCurrency(totalPaid)}</strong><em>Paid invoices</em></span>
            </article>
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon overdue"><Icon name="clock" size={20} /></span>
              <span><small>Total Overdue</small><strong>{formatCurrency(totalOverdue)}</strong><em>Payment outstanding</em></span>
            </article>
          </section>

          <section className="invoice-card">
            <div className="invoice-filters">
              <label className="invoice-search">
                <Icon name="search" size={16} />
                <input
                  aria-label="Search by invoice number or client"
                  placeholder="Search by invoice # or client..."
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <label className="invoice-select">
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
                  <option value="All">All Status</option>
                  {invoiceStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label className="invoice-select">
                <select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1); }}>
                  <option value="All">All Plans</option>
                  {plans.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
                </select>
              </label>
              <label className="invoice-date-filter">
                <Icon name="calendar" size={15} />
                <span>Date range</span>
                <input aria-label="Start date" type="date" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} />
                <span>to</span>
                <input aria-label="End date" type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} />
              </label>
            </div>

            <div className="invoice-table-scroll">
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Client</th>
                    <th>Invoice Date</th>
                    <th>Due Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleInvoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td><strong>{invoice.number}</strong></td>
                      <td>{invoice.client}</td>
                      <td>{formatDate(invoice.invoiceDate)}</td>
                      <td>{formatDate(invoice.dueDate)}</td>
                      <td><strong>{formatCurrency(invoice.amount)}</strong></td>
                      <td><span className={`invoice-status ${invoice.status.toLowerCase()}`}><i />{invoice.status}</span></td>
                      <td>
                        <div className="invoice-actions">
                          <button type="button" title="View invoice" aria-label={`View ${invoice.number}`} onClick={() => setViewing(invoice)}><Icon name="eye" size={15} /></button>
                          <button type="button" title="Download invoice" aria-label={`Download ${invoice.number}`} onClick={() => downloadInvoice(invoice)}><Icon name="download" size={15} /></button>
                          <button type="button" title="Email invoice" aria-label={`Email ${invoice.number}`} onClick={() => emailInvoice(invoice)}><Icon name="mail" size={15} /></button>
                          <button type="button" title="Delete invoice" aria-label={`Delete ${invoice.number}`} onClick={() => deleteInvoice(invoice)}>
                            <Icon name="trash" size={15} />
                          </button>
                          {invoice.status !== "Paid" && (
                            <div className="invoice-more-wrap">
                              <button type="button" title="More actions" aria-label={`More actions for ${invoice.number}`} aria-expanded={openActions === invoice.id} onClick={() => setOpenActions((current) => current === invoice.id ? null : invoice.id)}>
                                <Icon name="more" size={16} />
                              </button>
                              {openActions === invoice.id && (
                                <div className="invoice-action-menu">
                                  <button type="button" onClick={() => updateStatus(invoice, "Paid")}>Mark as paid</button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleInvoices.length === 0 && <p className="clients-empty">No invoices match these filters.</p>}
            </div>

            <div className="clients-table-footer">
              <span>Showing {filteredInvoices.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredInvoices.length)} of {filteredInvoices.length} invoices</span>
              <nav className="clients-pagination" aria-label="Invoice pages">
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
          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>

      {creating && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCreating(false);
        }}>
          <section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-modal-title">
            <header className="client-modal-heading">
              <div>
                <h2 id="invoice-modal-title"><Icon name="receipt" size={17} /> Create Invoice</h2>
                <p>Prepare a subscription invoice for a client.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setCreating(false)}><Icon name="close" size={18} /></button>
            </header>
            <form className="invoice-form" onSubmit={saveInvoice}>
              <div className="invoice-form-fields">
                <label><span className="invoice-field-label">Client <i>*</i></span>
                  <select name="client" value={selectedClient} onChange={(event) => chooseClient(event.target.value)} required>
                    {clients.map((client) => <option key={client.company} value={client.company}>{client.company}</option>)}
                  </select>
                </label>
                <label><span className="invoice-field-label">Customer Email <i>*</i></span>
                  <input name="clientEmail" type="email" value={selectedEmail} onChange={(event) => setSelectedEmail(event.target.value)} required />
                </label>
                <label><span className="invoice-field-label">Subscription Plan <i>*</i></span>
                  <select
                    name="plan"
                    value={selectedPlan}
                    onChange={(event) => {
                      const plan = event.target.value;
                      setSelectedPlan(plan);
                      setAmount(String(invoices.find((invoice) => invoice.plan === plan)?.amount ?? 499));
                    }}
                    required
                  >
                    {plans.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
                    {!plans.includes("Business Pro") && <option value="Business Pro">Business Pro</option>}
                  </select>
                </label>
                <label><span className="invoice-field-label">Invoice Date <i>*</i></span>
                  <input name="invoiceDate" type="date" value={invoiceDate} max={dueDate || undefined} onChange={(event) => setInvoiceDate(event.target.value)} required />
                </label>
                <label><span className="invoice-field-label">Due Date <i>*</i></span>
                  <input name="dueDate" type="date" value={dueDate} min={invoiceDate || undefined} onChange={(event) => setDueDate(event.target.value)} required />
                </label>
                <label><span className="invoice-field-label">Plan Amount <i>*</i></span>
                  <input name="amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
                </label>
                <label><span className="invoice-field-label">Paid So Far</span>
                  <input name="amountPaid" type="number" min="0" step="0.01" max={amount || undefined} value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} />
                </label>
              </div>

              <div className="invoice-balance-summary">
                <div><span>Plan amount</span><strong>{formatCurrency(Number(amount) || 0)}</strong></div>
                <div><span>Paid so far</span><strong>{formatCurrency(Number(amountPaid) || 0)}</strong></div>
                <div className="invoice-balance-due"><span>Remaining balance</span><strong>{formatCurrency(remainingBalance)}</strong></div>
              </div>

              <label className="invoice-notes">Notes (Optional)
                <textarea name="notes" placeholder="Add a note for the customer..." rows={2} />
              </label>
              {error && <p className="client-form-error">{error}</p>}
              <div className="client-modal-actions">
                <button className="client-cancel-button" type="button" onClick={() => setCreating(false)}>Cancel</button>
                <button className="clients-add-button" type="submit"><Icon name="mail" size={14} /> Create &amp; Send</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {viewing && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewing(null);
        }}>
          <section className="invoice-modal invoice-view-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-view-title">
            <header className="client-modal-heading">
              <div>
                <h2 id="invoice-view-title">{viewing.number}</h2>
                <p>Invoice details</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setViewing(null)}><Icon name="close" size={18} /></button>
            </header>
            <div className="invoice-detail-grid">
              <div><small>Client</small><strong>{viewing.client}</strong></div>
              <div><small>Plan</small><strong>{viewing.plan}</strong></div>
              <div><small>Invoice date</small><strong>{formatDate(viewing.invoiceDate)}</strong></div>
              <div><small>Due date</small><strong>{formatDate(viewing.dueDate)}</strong></div>
              <div><small>Status</small><strong>{viewing.status}</strong></div>
              <div><small>Plan amount</small><strong>{formatCurrency(viewing.amount)}</strong></div>
              <div><small>Paid so far</small><strong>{formatCurrency(viewing.amountPaid)}</strong></div>
              <div><small>Remaining balance</small><strong>{formatCurrency(Math.max(0, viewing.amount - viewing.amountPaid))}</strong></div>
              <div><small>Customer email</small><strong>{viewing.clientEmail || clients.find((customer) => customer.company === viewing.client)?.email || "Not provided"}</strong></div>
            </div>
            <div className="invoice-view-notes">
              {viewing.notes && <p>{viewing.notes}</p>}
            </div>
            <div className="client-modal-actions">
              <button className="client-cancel-button" type="button" onClick={() => setViewing(null)}>Close</button>
              <button className="clients-add-button" type="button" onClick={() => downloadInvoice(viewing)}><Icon name="download" size={14} /> Download</button>
            </div>
          </section>
        </div>
      )}
      {deletingInvoice && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDeletingInvoice(null);
        }}>
          <section className="client-modal client-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-invoice-title" aria-describedby="delete-invoice-description">
            <header className="client-modal-heading">
              <div>
                <span className="client-delete-icon"><Icon name="trash" size={19} /></span>
                <h2 id="delete-invoice-title">Delete invoice?</h2>
                <p id="delete-invoice-description">This will remove <strong>{deletingInvoice.number}</strong> from your invoices. This action cannot be undone.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setDeletingInvoice(null)}><Icon name="close" size={18} /></button>
            </header>
            <div className="client-modal-actions">
              <button type="button" className="client-cancel-button" onClick={() => setDeletingInvoice(null)}>Cancel</button>
              <button type="button" className="client-delete-confirm" onClick={confirmDeleteInvoice}><Icon name="trash" size={15} /> Delete Invoice</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
