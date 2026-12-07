"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { Icon, type IconName } from "../_components/Sidebar";
import {
  CLIENTS_STORAGE_KEY,
  PARTNERS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  SUBSCRIPTION_PLANS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";

const plans = ["Basic", "Pro", "Enterprise"] as const;
const paymentStatuses = ["Paid", "Unpaid", "Overdue"] as const;
const pageSize = 10;

type Plan = string;
type PaymentStatus = (typeof paymentStatuses)[number];

type Client = {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  plan: Plan;
  licenseKey: string;
  startDate: string;
  expiryDate: string;
  paymentStatus: PaymentStatus;
  partnerId?: string;
};

type PartnerOption = {
  id: string;
  name: string;
};

type DialogState =
  | { mode: "add" }
  | { mode: "edit" | "view"; client: Client }
  | null;

const initialClients: Client[] = [
  { id: "client-1", company: "TechNova Solutions", contact: "Ahmed Raza", email: "ahmed@technova.com", phone: "+92 300 1234567", plan: "Basic", licenseKey: "ZK-8F3K-29A1", startDate: "2025-01-15", expiryDate: "2026-01-15", paymentStatus: "Paid" },
  { id: "client-2", company: "Digital Mind", contact: "Usman Ali", email: "usman@digitalmind.pk", phone: "+92 301 7654321", plan: "Pro", licenseKey: "ZK-9K7L-42B8", startDate: "2025-02-01", expiryDate: "2026-02-01", paymentStatus: "Paid" },
  { id: "client-3", company: "Alpha Corp", contact: "Sara Khan", email: "sara@alphacorp.com", phone: "+92 302 1112222", plan: "Enterprise", licenseKey: "ZK-T6P9-81C3", startDate: "2025-03-01", expiryDate: "2026-03-01", paymentStatus: "Overdue" },
  { id: "client-4", company: "NextGen Ltd", contact: "Bilal Ahmed", email: "bilal@nextgen.com", phone: "+92 303 3334444", plan: "Pro", licenseKey: "ZK-QM2H-93D6", startDate: "2025-03-20", expiryDate: "2026-03-20", paymentStatus: "Paid" },
  { id: "client-5", company: "Creative Studio", contact: "Ayesha Sheikh", email: "ayesha@creativestudio.pk", phone: "+92 304 5556666", plan: "Basic", licenseKey: "ZK-KH1T-77E2", startDate: "2025-04-05", expiryDate: "2026-04-05", paymentStatus: "Paid" },
  { id: "client-6", company: "BizBoard", contact: "Kamran Khan", email: "kamran@bizboard.com", phone: "+92 305 7778888", plan: "Pro", licenseKey: "ZK-V9D3-50F4", startDate: "2025-04-18", expiryDate: "2026-04-18", paymentStatus: "Unpaid" },
  { id: "client-7", company: "DataSphere", contact: "Fatima Noor", email: "fatima@datasphere.com", phone: "+92 306 9990000", plan: "Enterprise", licenseKey: "ZK-L5Q1-66G9", startDate: "2025-05-01", expiryDate: "2026-05-01", paymentStatus: "Paid" },
  { id: "client-8", company: "InfoMatrix", contact: "Daniyal Ahmed", email: "daniyal@infomatrix.pk", phone: "+92 307 2223333", plan: "Basic", licenseKey: "ZK-N4K2-18H5", startDate: "2025-05-12", expiryDate: "2026-05-12", paymentStatus: "Paid" },
  { id: "client-9", company: "Global Reach", contact: "Hira Malik", email: "hira@globalreach.com", phone: "+92 308 4445555", plan: "Pro", licenseKey: "ZK-N4K2-07J2", startDate: "2025-05-20", expiryDate: "2026-05-20", paymentStatus: "Paid" },
  { id: "client-10", company: "SoftFlow", contact: "Tayyab Mehmood", email: "tayyab@softflow.com", phone: "+92 309 6667777", plan: "Basic", licenseKey: "ZK-D7J5-44K1", startDate: "2025-05-25", expiryDate: "2026-05-25", paymentStatus: "Overdue" },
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

function isClientList(value: unknown): value is Client[] {
  return Array.isArray(value) && value.every((client) =>
    typeof client === "object" &&
    client !== null &&
    "id" in client &&
    "company" in client &&
    "contact" in client &&
    "email" in client &&
    "phone" in client &&
    "plan" in client &&
    "licenseKey" in client &&
    "startDate" in client &&
    "expiryDate" in client &&
    "paymentStatus" in client &&
    typeof client.id === "string" &&
    typeof client.company === "string" &&
    typeof client.contact === "string" &&
    typeof client.email === "string" &&
    typeof client.phone === "string" &&
    typeof client.plan === "string" &&
    client.plan.trim().length > 0 &&
    typeof client.licenseKey === "string" &&
    typeof client.startDate === "string" &&
    typeof client.expiryDate === "string" &&
    (!("partnerId" in client) || typeof client.partnerId === "string") &&
    paymentStatuses.includes(client.paymentStatus as PaymentStatus),
  );
}

function isPartnerOptionList(value: unknown): value is PartnerOption[] {
  return Array.isArray(value) && value.every((partner) =>
    typeof partner === "object" &&
    partner !== null &&
    "id" in partner &&
    typeof partner.id === "string" &&
    "name" in partner &&
    typeof partner.name === "string",
  );
}

function readSubscriptionPlanNames(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const names: string[] = [];

  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("name" in item) ||
      typeof item.name !== "string" ||
      !item.name.trim()
    ) {
      return null;
    }
    names.push(item.name.trim());
  }

  return Array.from(new Set(names));
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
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

export default function ClientsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [partnerOptions, setPartnerOptions] = useState<PartnerOption[]>([]);
  const [planOptions, setPlanOptions] = useState<string[]>([...plans]);
  const [query, setQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [partnerFilter, setPartnerFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);

      const savedPartners = window.localStorage.getItem(PARTNERS_STORAGE_KEY);
      if (savedPartners) {
        try {
          const parsedPartners: unknown = JSON.parse(savedPartners);
          if (!isPartnerOptionList(parsedPartners)) {
            throw new Error("Saved partner records are invalid.");
          }
          setPartnerOptions(parsedPartners);
        } catch {
          setError("Could not read saved partners. Partner referral options are unavailable.");
        }
      }

      const savedPlans = window.localStorage.getItem(SUBSCRIPTION_PLANS_STORAGE_KEY);
      if (savedPlans === null) {
        setPlanOptions([...plans]);
      } else {
        const parsedPlans: unknown = JSON.parse(savedPlans);
        const names = readSubscriptionPlanNames(parsedPlans);
        if (names === null) {
          setError("Could not read subscription plan options. Existing client records are unchanged.");
        } else {
          setPlanOptions(names);
        }
      }

      const savedClients = window.localStorage.getItem(CLIENTS_STORAGE_KEY);
      if (!savedClients) {
        setClients(initialClients);
      } else {
        const parsed: unknown = JSON.parse(savedClients);
        if (!isClientList(parsed)) {
          throw new Error("Saved client records are invalid.");
        }
        setClients(parsed);
      }
    } catch {
      setError("Could not load saved clients. The sample list is shown instead.");
      setClients(initialClients);
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!loaded || !authorized) return;
    try {
      window.localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients));
    } catch {
      setError("Changes could not be saved to local storage. Check your browser storage settings.");
    }
  }, [authorized, clients, loaded]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const partnerNames = useMemo(
    () => new Map(partnerOptions.map((partner) => [partner.id, partner.name])),
    [partnerOptions],
  );

  const filteredClients = useMemo(() => {
    const text = query.trim().toLowerCase();
    const cutoff = dateFilter === "all" ? null : new Date();
    if (cutoff && dateFilter !== "all") {
      const days = Number(dateFilter);
      cutoff.setDate(cutoff.getDate() - days);
    }

    return clients.filter((client) => {
      const matchesText = !text || [
        client.company,
        client.contact,
        client.email,
        client.phone,
        client.licenseKey,
        partnerNames.get(client.partnerId ?? "") ?? "",
      ].some((value) => value.toLowerCase().includes(text));
      const matchesPlan = planFilter === "All" || client.plan === planFilter;
      const matchesStatus = statusFilter === "All" || client.paymentStatus === statusFilter;
      const matchesPartner = partnerFilter === "All" ||
        (partnerFilter === "Direct" ? !client.partnerId : client.partnerId === partnerFilter);
      const started = new Date(`${client.startDate}T00:00:00`);
      const matchesDate = !cutoff || (started >= cutoff && started <= new Date());
      return matchesText && matchesPlan && matchesStatus && matchesPartner && matchesDate;
    });
  }, [clients, dateFilter, partnerFilter, partnerNames, planFilter, query, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredClients.length / pageSize));
  const visibleClients = filteredClients.slice((page - 1) * pageSize, page * pageSize);
  const clientPlanOptions = Array.from(
    new Set([...planOptions, ...clients.map((client) => client.plan)]),
  ).sort((first, second) => first.localeCompare(second));

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || dialog.mode === "view") return;

    const formData = new FormData(event.currentTarget);
    const record: Client = {
      id: dialog.mode === "edit" ? dialog.client.id : crypto.randomUUID(),
      company: String(formData.get("company") ?? "").trim(),
      contact: String(formData.get("contact") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      plan: String(formData.get("plan") ?? planOptions[0] ?? "Basic"),
      licenseKey: String(formData.get("licenseKey") ?? "").trim(),
      startDate: String(formData.get("startDate") ?? ""),
      expiryDate: String(formData.get("expiryDate") ?? ""),
      paymentStatus: String(formData.get("paymentStatus") ?? "Paid") as PaymentStatus,
      partnerId: String(formData.get("partnerId") ?? "") || undefined,
    };

    if (record.expiryDate < record.startDate) {
      setError("Expiry date must be on or after the start date.");
      return;
    }

    setClients((current) =>
      dialog.mode === "edit"
        ? current.map((client) => client.id === record.id ? record : client)
        : [record, ...current],
    );
    setDialog(null);
    setError("");
    setToast(dialog.mode === "edit" ? "Client details updated" : "Client added successfully");
    setPage(1);
  }

  function deleteClient(client: Client) {
    setDeleteTarget(client);
  }

  function confirmDeleteClient() {
    if (!deleteTarget) return;
    setClients((current) => current.filter((entry) => entry.id !== deleteTarget.id));
    setToast(`${deleteTarget.company} deleted`);
    setDeleteTarget(null);
  }

  async function copyLicenseKey(client: Client) {
    try {
      await navigator.clipboard.writeText(client.licenseKey);
      setToast("License key copied");
    } catch {
      setError("Could not copy the license key. Your browser may block clipboard access.");
    }
  }

  if (!authorized || !loaded) {
    return (
      <main className="dashboard-loading" style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}>
        Loading clients...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && (
        <div className={`clients-toast${toast.startsWith("License") ? "" : " client-toast-success"}`} role="status" aria-live="polite">
          <Icon name={toast.startsWith("License") ? "copy" : "check"} size={16} />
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

        <div className="dashboard-content clients-content">
          <div className="clients-title-row">
            <div className="clients-heading">
              <span><h1>Clients</h1><p>Manage all Zakhira subscribers</p></span>
            </div>
            <button
              className="clients-add-button"
              type="button"
              onClick={() => {
                setError("");
                setDialog({ mode: "add" });
              }}
            >
              <Icon name="plus" size={16} /> Add Client
            </button>
          </div>

          {error && <p className="clients-message error" role="alert">{error}</p>}

          <section className="clients-card">
            <div className="clients-filters">
              <label className="clients-search">
                <Icon name="search" size={16} />
                <input
                  aria-label="Search by company, contact, or partner"
                  placeholder="Search by company, contact, or partner..."
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
              </label>

              <label className="clients-select">
                <Icon name="categories" size={15} />
                <span>Plan:</span>
                <select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1); }}>
                  <option value="All">All</option>
                  {clientPlanOptions.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
                </select>
              </label>

              <label className="clients-select">
                <Icon name="trend" size={15} />
                <span>Status:</span>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
                  <option value="All">All</option>
                  {paymentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>

              <label className="clients-select">
                <Icon name="users" size={15} />
                <span>Partner:</span>
                <select aria-label="Filter clients by partner" value={partnerFilter} onChange={(event) => { setPartnerFilter(event.target.value); setPage(1); }}>
                  <option value="All">All partners</option>
                  <option value="Direct">Direct</option>
                  {partnerOptions.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
                </select>
              </label>

              <label className="clients-select date-range-select">
                <Icon name="calendar" size={15} />
                <span>Date Range</span>
                <select aria-label="Filter by client start date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }}>
                  <option value="all">All dates</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="365">Last year</option>
                </select>
              </label>
            </div>

            <div className="clients-table-scroll">
              <table className="clients-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Company Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Partner</th>
                    <th>Subscription Plan</th>
                    <th>License Key</th>
                    <th>Start Date</th>
                    <th>Expiry Date</th>
                    <th>Payment Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleClients.map((client, index) => (
                    <tr key={client.id}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>
                        <div className="client-company">
                          <span className={`client-avatar tone-${index % 4}`}>{initials(client.contact || client.company)}</span>
                          <span><strong>{client.company}</strong><small>{client.contact}</small></span>
                        </div>
                      </td>
                      <td>{client.email}</td>
                      <td>{client.phone}</td>
                      <td>{client.partnerId ? partnerNames.get(client.partnerId) ?? "Partner unavailable" : "Direct"}</td>
                      <td><span className={`plan-badge plan-${client.plan.toLowerCase()}`}>{client.plan}</span></td>
                      <td>
                        <span className="license-cell">
                          {client.licenseKey}
                          <button type="button" aria-label={`Copy ${client.company} license key`} title="Copy license key" onClick={() => void copyLicenseKey(client)}>
                            <Icon name="copy" size={13} />
                          </button>
                        </span>
                      </td>
                      <td>{formatDate(client.startDate)}</td>
                      <td>{formatDate(client.expiryDate)}</td>
                      <td><span className={`payment-badge status-${client.paymentStatus.toLowerCase()}`}><i />{client.paymentStatus}</span></td>
                      <td>
                        <div className="client-actions">
                          <button type="button" title="View client" aria-label={`View ${client.company}`} onClick={() => setDialog({ mode: "view", client })}><Icon name="eye" size={15} /></button>
                          <button type="button" title="Edit client" aria-label={`Edit ${client.company}`} onClick={() => { setError(""); setDialog({ mode: "edit", client }); }}><Icon name="edit" size={15} /></button>
                          <button type="button" title="Delete client" aria-label={`Delete ${client.company}`} onClick={() => deleteClient(client)}><Icon name="trash" size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleClients.length === 0 && <p className="clients-empty">No clients match these filters.</p>}
            </div>

            <div className="clients-table-footer">
              <span>Showing {filteredClients.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredClients.length)} of {filteredClients.length}</span>
              <nav className="clients-pagination" aria-label="Client pages">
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

      {deleteTarget && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDeleteTarget(null);
        }}>
          <section className="client-modal client-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-client-title" aria-describedby="delete-client-description">
            <header className="client-modal-heading">
              <div>
                <span className="client-delete-icon"><Icon name="trash" size={19} /></span>
                <h2 id="delete-client-title">Delete client?</h2>
                <p id="delete-client-description">This will remove <strong>{deleteTarget.company}</strong> from your client list. This action cannot be undone.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setDeleteTarget(null)}><Icon name="close" size={18} /></button>
            </header>
            <div className="client-modal-actions">
              <button type="button" className="client-cancel-button" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="client-delete-confirm" onClick={confirmDeleteClient}><Icon name="trash" size={15} /> Delete Client</button>
            </div>
          </section>
        </div>
      )}

      {dialog && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDialog(null);
        }}>
          <section className="client-modal" role="dialog" aria-modal="true" aria-labelledby="client-modal-title">
            <header className="client-modal-heading">
              <div>
                <h2 id="client-modal-title">
                  {dialog.mode === "add" ? "Add Client" : dialog.mode === "edit" ? "Edit Client" : "Client Details"}
                </h2>
                <p>{dialog.mode === "view" ? "Subscriber information" : "Enter the client subscription details"}</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setDialog(null)}><Icon name="close" size={18} /></button>
            </header>

            {dialog.mode === "view" ? (
              <div className="client-detail-grid">
                <div><small>Company</small><strong>{dialog.client.company}</strong></div>
                <div><small>Contact</small><strong>{dialog.client.contact}</strong></div>
                <div><small>Email</small><strong>{dialog.client.email}</strong></div>
                <div><small>Phone</small><strong>{dialog.client.phone}</strong></div>
                <div><small>Referred by</small><strong>{dialog.client.partnerId ? partnerNames.get(dialog.client.partnerId) ?? "Partner unavailable" : "Direct"}</strong></div>
                <div><small>Subscription plan</small><strong>{dialog.client.plan}</strong></div>
                <div><small>License key</small><strong>{dialog.client.licenseKey}</strong></div>
                <div><small>Start date</small><strong>{formatDate(dialog.client.startDate)}</strong></div>
                <div><small>Expiry date</small><strong>{formatDate(dialog.client.expiryDate)}</strong></div>
                <div><small>Payment status</small><strong>{dialog.client.paymentStatus}</strong></div>
              </div>
            ) : (
              <form className="client-form" onSubmit={saveClient}>
                <label>Company name<input name="company" required defaultValue={dialog.mode === "edit" ? dialog.client.company : ""} /></label>
                <label>Contact person<input name="contact" required defaultValue={dialog.mode === "edit" ? dialog.client.contact : ""} /></label>
                <label>Email address<input name="email" type="email" required defaultValue={dialog.mode === "edit" ? dialog.client.email : ""} /></label>
                <label>Phone<input name="phone" type="tel" required defaultValue={dialog.mode === "edit" ? dialog.client.phone : ""} /></label>
                <label>
                  Referred By Partner
                  <select name="partnerId" defaultValue={dialog.mode === "edit" ? (dialog.client.partnerId ?? "") : ""}>
                    <option value="">Direct / No partner</option>
                    {partnerOptions.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
                  </select>
                  <small className="client-form-help">Select partner if this client was referred by someone</small>
                </label>
                <label>
                  Subscription plan
                  <select
                    name="plan"
                    defaultValue={dialog.mode === "edit" ? dialog.client.plan : clientPlanOptions[0] ?? ""}
                    required
                  >
                    {clientPlanOptions.length === 0 && <option value="" disabled>Select a plan</option>}
                    {clientPlanOptions.map((plan) => <option key={plan}>{plan}</option>)}
                  </select>
                </label>
                <label>License key<input name="licenseKey" required defaultValue={dialog.mode === "edit" ? dialog.client.licenseKey : ""} /></label>
                <label>Start date<input name="startDate" type="date" required defaultValue={dialog.mode === "edit" ? dialog.client.startDate : ""} /></label>
                <label>Expiry date<input name="expiryDate" type="date" required defaultValue={dialog.mode === "edit" ? dialog.client.expiryDate : ""} /></label>
                <label>Payment status<select name="paymentStatus" defaultValue={dialog.mode === "edit" ? dialog.client.paymentStatus : "Paid"}>{paymentStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
                {error && <p className="client-form-error" role="alert">{error}</p>}
                <div className="client-modal-actions">
                  <button type="button" className="client-cancel-button" onClick={() => setDialog(null)}>Cancel</button>
                  <button type="submit" className="clients-add-button">{dialog.mode === "edit" ? "Save Changes" : "Add Client"}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
