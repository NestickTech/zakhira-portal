"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { Icon } from "../_components/Sidebar";
import { THEME } from "../../theme/theme";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";

const defaultPlans = ["Basic", "Pro", "Enterprise"] as const;
const paymentStatuses = ["Paid", "Unpaid", "Overdue"] as const;
const pageSize = 10;
type PaymentStatus = (typeof paymentStatuses)[number];

type Client = {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  partnerName?: string;
  paymentStatus: PaymentStatus;
  plan: string;
  licenseKey: string;
  startDate: string;
  expiryDate: string;
  partnerId?: string;
  createdAt: string;
  authUserId?: string | null;
};

type ApiClient = {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  partner_name?: string | null;
  payment_status: string;
  plan?: string | null;
  license_key?: string | null;
  start_date?: string | null;
  expiry_date?: string | null;
  partner_id?: string | null;
  created_at: string;
  auth_user_id?: string | null;
};

type ApiPartner = {
  id: string;
  name: string;
  status?: string;
};

type ClientPayload = {
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  partner_name: string;
  payment_status: PaymentStatus;
  plan: string;
  license_key: string;
  start_date: string;
  expiry_date: string;
};

type DialogState =
  | { mode: "add" }
  | { mode: "edit" | "view"; client: Client }
  | null;

const demoClients: Client[] = [
  {
    id: "demo-client-1",
    company: "Demo Technologies",
    contact: "Ahmed Raza",
    email: "ahmed@example.com",
    phone: "+92 300 1234567",
    partnerName: "Demo Partner",
    paymentStatus: "Paid",
    plan: "Basic",
    licenseKey: "",
    startDate: "2026-01-15",
    expiryDate: "",
    createdAt: "2026-01-15T00:00:00.000Z",
  },
  {
    id: "demo-client-2",
    company: "Sample Solutions",
    contact: "Sara Khan",
    email: "sara@example.com",
    phone: "+92 301 7654321",
    paymentStatus: "Unpaid",
    plan: "Pro",
    licenseKey: "",
    startDate: "2026-02-01",
    expiryDate: "",
    createdAt: "2026-02-01T00:00:00.000Z",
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

function isPaymentStatus(value: string): value is PaymentStatus {
  return paymentStatuses.includes(value as PaymentStatus);
}

function toClient(value: ApiClient): Client {
  return {
    id: value.id,
    company: value.company_name,
    contact: value.contact_name,
    email: value.email,
    phone: value.phone,
    partnerName: value.partner_name ?? undefined,
    paymentStatus: isPaymentStatus(value.payment_status) ? value.payment_status : "Unpaid",
    plan: value.plan ?? "Basic",
    licenseKey: value.license_key ?? "",
    startDate: value.start_date ?? value.created_at.slice(0, 10),
    expiryDate: value.expiry_date ?? "",
    partnerId: value.partner_id ?? undefined,
    createdAt: value.created_at,
    authUserId: value.auth_user_id ?? null,
  };
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

async function getApiError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null) {
      if ("error" in body && typeof body.error === "string") return body.error;
      if ("message" in body && typeof body.message === "string") return body.message;
    }
  } catch {
    // The API did not return JSON.
  }
  return `Request failed with status ${response.status}.`;
}

export default function ClientsPage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [partnerOptions, setPartnerOptions] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("All");
  const [planOptions, setPlanOptions] = useState<string[]>([...defaultPlans]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [partnerFilter, setPartnerFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [loginTarget, setLoginTarget] = useState<Client | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoginSubmitting, setIsLoginSubmitting] = useState(false);

  async function fetchClients() {
    setIsFetching(true);
    try {
      const response = await fetch("/api/clients", { method: "GET", cache: "no-store" });
      if (!response.ok) throw new Error(await getApiError(response));
      const body: unknown = await response.json();
      const rows = Array.isArray(body)
        ? body
        : typeof body === "object" && body !== null && "data" in body && Array.isArray(body.data)
          ? body.data
          : null;
      if (!rows) throw new Error("The clients API returned an invalid response.");
      const apiClients = rows.map((row) => toClient(row as ApiClient));
      setClients(apiClients.length > 0 ? apiClients : demoClients);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load clients.");
    } finally {
      setIsFetching(false);
      setLoaded(true);
    }
  }

  async function fetchPartners() {
    try {
      const response = await fetch("/api/partners", { method: "GET", cache: "no-store" });
      if (!response.ok) throw new Error(await getApiError(response));
      const body: unknown = await response.json();
      if (!Array.isArray(body)) throw new Error("The partners API returned an invalid response.");
      const names = body
        .map((row) => row as ApiPartner)
        .filter((partner) => partner.status !== "Inactive" && typeof partner.name === "string" && partner.name.trim())
        .map((partner) => partner.name.trim());
      setPartnerOptions(Array.from(new Set(names)).sort((a, b) => a.localeCompare(b)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load partners.");
    }
  }

  async function fetchPlans() {
    try {
      const response = await fetch("/api/plans", { method: "GET", cache: "no-store" });
      if (!response.ok) return;
      const body: unknown = await response.json();
      if (!Array.isArray(body)) return;
      const names = body.map((row) => typeof row === "object" && row !== null && "name" in row && typeof row.name === "string" ? row.name.trim() : "").filter(Boolean);
      if (names.length) setPlanOptions(Array.from(new Set(names)));
    } catch {
      // Default plan names remain available if the plans endpoint is unavailable.
    }
  }

  useEffect(() => {
    void fetchClients();
    void fetchPartners();
    void fetchPlans();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredClients = useMemo(() => {
    const text = query.trim().toLowerCase();
    const cutoff = dateFilter === "all" ? null : new Date();
    if (cutoff) cutoff.setDate(cutoff.getDate() - Number(dateFilter));

    return clients.filter((client) => {
      const matchesText = !text || [client.company, client.contact, client.email, client.phone, client.licenseKey, client.partnerName ?? ""]
        .some((value) => value.toLowerCase().includes(text));
      const matchesPlan = planFilter === "All" || client.plan === planFilter;
      const matchesStatus = statusFilter === "All" || client.paymentStatus === statusFilter;
      const matchesPartner = partnerFilter === "All" ||
        (partnerFilter === "Direct" ? !client.partnerName : client.partnerName === partnerFilter);
      const created = new Date(client.createdAt);
      const matchesDate = !cutoff || (!Number.isNaN(created.getTime()) && created >= cutoff);
      return matchesText && matchesPlan && matchesStatus && matchesPartner && matchesDate;
    });
  }, [clients, dateFilter, partnerFilter, planFilter, query, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredClients.length / pageSize));
  const visibleClients = filteredClients.slice((page - 1) * pageSize, page * pageSize);

  function signOut() {
    router.replace("/auth/login");
  }

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || dialog.mode === "view" || isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const payload: ClientPayload = {
      company_name: String(formData.get("company_name") ?? "").trim(),
      contact_name: String(formData.get("contact_name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      partner_name: String(formData.get("partner_name") ?? "").trim(),
      payment_status: dialog.mode === "edit"
        ? String(formData.get("payment_status") ?? dialog.client.paymentStatus) as PaymentStatus
        : "Paid",
      plan: String(formData.get("plan") ?? planOptions[0] ?? "Basic").trim(),
      // License assignment and validity are managed from License Keys. Keep the
      // existing values when editing, but never create or overwrite them here.
      license_key: dialog.mode === "edit" ? dialog.client.licenseKey : "",
      start_date: dialog.mode === "edit" ? dialog.client.startDate : "",
      expiry_date: dialog.mode === "edit" ? dialog.client.expiryDate : "",
    };

    setIsSubmitting(true);
    setError("");
    try {
      const url = dialog.mode === "edit" ? `/api/clients/${encodeURIComponent(dialog.client.id)}` : "/api/clients";
      const response = await fetch(url, {
        method: dialog.mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await getApiError(response));
      await fetchClients();
      setDialog(null);
      setPage(1);
      setToast(dialog.mode === "edit" ? "Client details updated" : "Client added successfully");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the client.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function openClientLogin(client: Client) {
    setLoginTarget(client);
    setLoginEmail(client.email);
    setLoginPassword("");
    setShowLoginPassword(false);
    setLoginError("");
    setError("");
  }

  async function submitClientLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loginTarget || isLoginSubmitting) return;
    setIsLoginSubmitting(true);
    setLoginError("");
    try {
      const response = await fetch(`/api/clients/${encodeURIComponent(loginTarget.id)}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (!response.ok) throw new Error(await getApiError(response));
      await fetchClients();
      setToast(loginTarget.authUserId ? "Client password reset successfully" : "Client login created successfully");
      setLoginTarget(null);
      setLoginPassword("");
    } catch (cause) {
      setLoginError(cause instanceof Error ? cause.message : "Could not create client login.");
    } finally {
      setIsLoginSubmitting(false);
    }
  }

  function deleteClient(client: Client) {
    setError("");
    setDeleteTarget(client);
  }

  async function confirmDeleteClient() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/clients/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await getApiError(response));
      await fetchClients();
      setToast(`${deleteTarget.company} deleted`);
      setDeleteTarget(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the client.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (!loaded) {
    return (
      <main className="dashboard-app" style={themeStyle}>
        {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <section className="dashboard-workspace">
          <header className="dashboard-header">
            <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Icon name="menu" /></button>
            <DashboardSearch />
            <div className="dashboard-header-actions"><DashboardProfileMenu /></div>
          </header>
          <div className="dashboard-content clients-content"><p className="clients-message">Loading clients...</p></div>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && <div className="clients-toast client-toast-success" role="status" aria-live="polite"><Icon name="check" size={16} />{toast}</div>}
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Icon name="menu" /></button>
          <DashboardSearch />
          <div className="dashboard-header-actions">
            <button className="dashboard-header-logout" type="button" onClick={signOut}><Icon name="logout" size={16} /><span>Logout</span></button>
            <DashboardProfileMenu />
          </div>
        </header>

        <div className="dashboard-content clients-content">
          <div className="clients-title-row">
            <div className="clients-heading"><span><h1>Clients</h1><p>Manage all Zakhira subscribers</p></span></div>
            <button className="clients-add-button" type="button" disabled={isFetching} onClick={() => { setError(""); setDialog({ mode: "add" }); }}><Icon name="plus" size={16} /> Add Client</button>
          </div>

          {error && <p className="clients-message error" role="alert">{error}</p>}

          <section className="clients-card">
            <div className="clients-filters">
              <label className="clients-search"><Icon name="search" size={16} /><input aria-label="Search by company, contact, or partner" placeholder="Search by company, contact, or partner..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
              <label className="clients-select"><Icon name="categories" size={15} /><span>Plan:</span><select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1); }}><option value="All">All</option>{planOptions.map((plan) => <option key={plan}>{plan}</option>)}</select></label>
              <label className="clients-select"><Icon name="trend" size={15} /><span>Status:</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="All">All</option>{paymentStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
              <label className="clients-select"><Icon name="users" size={15} /><span>Partner:</span><select aria-label="Filter clients by partner" value={partnerFilter} onChange={(event) => { setPartnerFilter(event.target.value); setPage(1); }}><option value="All">All partners</option><option value="Direct">Direct</option>{partnerOptions.map((partner) => <option key={partner}>{partner}</option>)}</select></label>
              <label className="clients-select date-range-select"><Icon name="calendar" size={15} /><span>Date Range</span><select aria-label="Filter by client creation date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }}><option value="all">All dates</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select></label>
            </div>

            <div className="clients-table-scroll">
              {isFetching && <p className="clients-message">Loading...</p>}
              <table className="clients-table">
                <thead><tr><th>#</th><th>Company Name</th><th>Email</th><th>Phone</th><th>Partner</th><th>Subscription Plan</th><th>License Key</th><th>Payment Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {visibleClients.map((client, index) => (
                    <tr key={client.id}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td><div className="client-company"><span className={`client-avatar tone-${index % 4}`}>{initials(client.contact || client.company)}</span><span><strong>{client.company}</strong><small>{client.contact}</small></span></div></td>
                      <td>{client.email}</td><td>{client.phone}</td><td>{client.partnerName || "Direct"}</td>
                      <td><span className={`plan-badge plan-${client.plan.toLowerCase()}`}>{client.plan}</span></td>
                      <td><span className="license-cell">{client.licenseKey || <span className="text-muted">Not Assigned</span>}</span></td>
                      <td><span className={`payment-badge status-${client.paymentStatus.toLowerCase()}`}><i />{client.paymentStatus}</span></td>
                      <td><div className="client-actions"><button type="button" title={client.authUserId ? "Reset client password" : "Create client login"} aria-label={client.authUserId ? `Reset ${client.company} password` : `Create login for ${client.company}`} onClick={() => openClientLogin(client)}><Icon name="users" size={15} /></button><button type="button" title="View client" aria-label={`View ${client.company}`} onClick={() => setDialog({ mode: "view", client })}><Icon name="eye" size={15} /></button><button type="button" title="Edit client" aria-label={`Edit ${client.company}`} onClick={() => { setError(""); setDialog({ mode: "edit", client }); }}><Icon name="edit" size={15} /></button><button type="button" title="Delete client" aria-label={`Delete ${client.company}`} disabled={isDeleting} onClick={() => deleteClient(client)}><Icon name="trash" size={15} /></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleClients.length === 0 && !isFetching && <p className="clients-empty">No clients match these filters.</p>}
            </div>

            <div className="clients-table-footer"><span>Showing {filteredClients.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredClients.length)} of {filteredClients.length}</span><nav className="clients-pagination" aria-label="Client pages"><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><Icon name="chevronLeft" size={15} /></button>{Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => <button className={page === pageNumber ? "active" : ""} key={pageNumber} type="button" aria-current={page === pageNumber ? "page" : undefined} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}<button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><Icon name="chevronRight" size={15} /></button></nav></div>
          </section>
          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>

      {deleteTarget && <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}><section className="client-modal client-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-client-title"><header className="client-modal-heading"><div><span className="client-delete-icon"><Icon name="trash" size={19} /></span><h2 id="delete-client-title">Delete client?</h2><p>This will remove <strong>{deleteTarget.company}</strong> from your client list. This action cannot be undone.</p></div><button type="button" aria-label="Close dialog" disabled={isDeleting} onClick={() => setDeleteTarget(null)}><Icon name="close" size={18} /></button></header><div className="client-modal-actions"><button type="button" className="client-cancel-button" disabled={isDeleting} onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="client-delete-confirm" disabled={isDeleting} onClick={() => void confirmDeleteClient()}><Icon name="trash" size={15} />{isDeleting ? "Deleting..." : "Delete Client"}</button></div></section></div>}

      {dialog && <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSubmitting) setDialog(null); }}><section className="client-modal" role="dialog" aria-modal="true" aria-labelledby="client-modal-title"><header className="client-modal-heading"><div><h2 id="client-modal-title">{dialog.mode === "add" ? "Add Client" : dialog.mode === "edit" ? "Edit Client" : "Client Details"}</h2><p>{dialog.mode === "view" ? "Subscriber information" : "Enter the client details"}</p></div><button type="button" aria-label="Close dialog" disabled={isSubmitting} onClick={() => setDialog(null)}><Icon name="close" size={18} /></button></header>
        {dialog.mode === "view" ? <div className="client-detail-grid"><div><small>Company</small><strong>{dialog.client.company}</strong></div><div><small>Contact</small><strong>{dialog.client.contact}</strong></div><div><small>Email</small><strong>{dialog.client.email}</strong></div><div><small>Phone</small><strong>{dialog.client.phone}</strong></div><div><small>Referred by</small><strong>{dialog.client.partnerName || "Direct"}</strong></div><div><small>Subscription plan</small><strong>{dialog.client.plan}</strong></div><div><small>License key</small><strong className={dialog.client.licenseKey ? "" : "text-muted"}>{dialog.client.licenseKey || "Not Assigned"}</strong></div><div><small>Start date</small><strong>{dialog.client.startDate ? formatDate(dialog.client.startDate) : "—"}</strong></div><div><small>Expiry date</small><strong>{dialog.client.expiryDate ? formatDate(dialog.client.expiryDate) : "—"}</strong></div><div><small>Created</small><strong>{formatDate(dialog.client.createdAt)}</strong></div><div><small>Payment status</small><strong>{dialog.client.paymentStatus}</strong></div></div> : <form className="client-form" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }} onSubmit={(event) => void saveClient(event)}><label>Company name<input name="company_name" required defaultValue={dialog.mode === "edit" ? dialog.client.company : ""} /></label><label>Contact person<input name="contact_name" required defaultValue={dialog.mode === "edit" ? dialog.client.contact : ""} /></label><label>Email address<input name="email" type="email" required defaultValue={dialog.mode === "edit" ? dialog.client.email : ""} /></label><label>Phone<input name="phone" type="tel" required defaultValue={dialog.mode === "edit" ? dialog.client.phone : ""} /></label><label>Referred by partner<select name="partner_name" defaultValue={dialog.mode === "edit" ? dialog.client.partnerName ?? "" : ""}><option value="">Direct / No partner</option>{partnerOptions.map((partner) => <option key={partner} value={partner}>{partner}</option>)}</select><small className="client-form-help">Partners are loaded from the database.</small></label><label>Subscription plan<select name="plan" required defaultValue={dialog.mode === "edit" ? dialog.client.plan : planOptions[0] ?? "Basic"}>{planOptions.map((plan) => <option key={plan}>{plan}</option>)}</select></label>{dialog.mode === "edit" && <><label>License key<input value={dialog.client.licenseKey || "Not Assigned"} readOnly aria-readonly="true" /></label><label>Start date<input value={dialog.client.startDate ? formatDate(dialog.client.startDate) : "—"} readOnly aria-readonly="true" /></label><label>Expiry date<input value={dialog.client.expiryDate ? formatDate(dialog.client.expiryDate) : "Lifetime"} readOnly aria-readonly="true" /></label><label>Payment status<select name="payment_status" defaultValue={dialog.client.paymentStatus}>{paymentStatuses.map((status) => <option key={status}>{status}</option>)}</select></label></>}{error && <p className="client-form-error" role="alert">{error}</p>}<div className="client-modal-actions"><button type="button" className="client-cancel-button" disabled={isSubmitting} onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="clients-add-button" disabled={isSubmitting}>{isSubmitting ? "Saving..." : dialog.mode === "edit" ? "Save Changes" : "Add Client"}</button></div></form>}
      </section></div>}

      {loginTarget && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isLoginSubmitting) setLoginTarget(null); }}>
          <section className="client-modal" role="dialog" aria-modal="true" aria-labelledby="client-login-title">
            <header className="client-modal-heading">
              <div><h2 id="client-login-title">{loginTarget.authUserId ? "Reset Client Password" : "Create Client Login"}</h2><p>{loginTarget.company} — password is stored securely by Supabase Auth.</p></div>
              <button type="button" aria-label="Close dialog" disabled={isLoginSubmitting} onClick={() => setLoginTarget(null)}><Icon name="close" size={18} /></button>
            </header>
            <form className="client-form" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }} onSubmit={(event) => void submitClientLogin(event)}>
              <label>Client email<input type="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} required autoComplete="email" /></label>
              <label>New password<div className="client-password-field" style={{ position: "relative", display: "flex", alignItems: "center" }}><input type={showLoginPassword ? "text" : "password"} value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} minLength={8} required autoComplete="new-password" style={{ paddingRight: 42, width: "100%" }} /><button type="button" className="client-password-toggle" style={{ position: "absolute", right: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", border: 0, background: "transparent", color: "var(--dash-forest, #123C32)" }} aria-label={showLoginPassword ? "Hide password" : "Show password"} title={showLoginPassword ? "Hide password" : "Show password"} onClick={() => setShowLoginPassword((visible) => !visible)}><Icon name={showLoginPassword ? "close" : "eye"} size={16} /></button></div><small className="client-form-help">Minimum 8 characters. The password is not saved as plain text.</small></label>
              {loginError && <p className="client-form-error" role="alert">{loginError}</p>}
              <div className="client-modal-actions"><button type="button" className="client-cancel-button" disabled={isLoginSubmitting} onClick={() => setLoginTarget(null)}>Cancel</button><button type="submit" className="clients-add-button" disabled={isLoginSubmitting}>{isLoginSubmitting ? "Saving..." : loginTarget.authUserId ? "Reset Password" : "Create Login"}</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
