"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { Icon } from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import {
  CLIENTS_STORAGE_KEY,
  LICENSE_KEYS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  SUBSCRIPTION_PLANS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import styles from "./license-keys.module.css";

const defaultPlans = ["Basic", "Pro", "Enterprise"];
const demoClients = ["TechNova Solutions", "Digital Mind", "Alpha Corp", "NextGen Ltd", "Creative Studio"];
const pageSize = 10;
const maxBatchSize = 500;

type LicenseRecord = {
  id: string;
  code: string;
  client: string;
  plan: string;
  issuedAt: string;
  expiresAt: string | null;
  activatedAt: string | null;
  revokedAt: string | null;
};

type LicenseStatus = "Active" | "Unused" | "Expired" | "Revoked";
type Duration = "1" | "3" | "6" | "12" | "24" | "lifetime";
type Modal = "generate" | "assign" | null;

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

function isLicenseRecord(value: unknown): value is LicenseRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const isDate = (date: unknown) =>
    date === null ||
    (typeof date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      toDateOnly(new Date(`${date}T00:00:00`)) === date);
  return (
    typeof record.id === "string" && record.id.length > 0 &&
    typeof record.code === "string" && record.code.length > 0 &&
    typeof record.client === "string" &&
    typeof record.plan === "string" && record.plan.trim().length > 0 &&
    typeof record.issuedAt === "string" && isDate(record.issuedAt) &&
    isDate(record.expiresAt) &&
    isDate(record.activatedAt) &&
    isDate(record.revokedAt)
  );
}

function isLicenseList(value: unknown): value is LicenseRecord[] {
  if (!Array.isArray(value) || !value.every(isLicenseRecord)) return false;
  const ids = new Set(value.map((record) => record.id));
  const codes = new Set(value.map((record) => record.code));
  return ids.size === value.length && codes.size === value.length;
}

function toDateOnly(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  const originalDay = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(originalDay, lastDay));
  return result;
}

function makeDemoRecords(plans: string[]): LicenseRecord[] {
  const today = new Date();
  const year = today.getFullYear();
  const planAt = (index: number) => plans[index % plans.length] ?? "Basic";
  const license = (
    id: string,
    code: string,
    client: string,
    plan: string,
    issuedOffset: number,
    expiryOffset: number,
    activated: boolean,
    revoked = false,
  ): LicenseRecord => {
    const issued = new Date(today);
    issued.setDate(issued.getDate() - issuedOffset);
    const expires = new Date(today);
    expires.setDate(expires.getDate() + expiryOffset);
    return {
      id,
      code,
      client,
      plan,
      issuedAt: toDateOnly(issued),
      expiresAt: toDateOnly(expires),
      activatedAt: activated ? toDateOnly(issued) : null,
      revokedAt: revoked ? toDateOnly(today) : null,
    };
  };

  return [
    license("demo-license-1", `ZKH-PRO-${year}-7K4M-2P9Q`, demoClients[0], planAt(1), 56, 120, true),
    license("demo-license-2", `ZKH-ENT-${year}-4D8A-6N3R`, demoClients[1], planAt(2), 340, 9, true),
    license("demo-license-3", `ZKH-BAS-${year}-9J2C-5W1L`, "Unassigned", planAt(0), 15, 365, false),
    license("demo-license-4", `ZKH-PRO-${year}-3F7H-8B2T`, demoClients[2], planAt(1), 180, 90, false, true),
    license("demo-license-5", `ZKH-ENT-${year}-6M1P-4X8K`, demoClients[4], planAt(2), 400, -15, true),
  ];
}

function statusOf(record: LicenseRecord): LicenseStatus {
  if (record.revokedAt) return "Revoked";
  if (record.expiresAt && record.expiresAt < toDateOnly(new Date())) return "Expired";
  return record.activatedAt ? "Active" : "Unused";
}

function isExpiringSoon(record: LicenseRecord) {
  if (!record.expiresAt || statusOf(record) !== "Active") return false;
  const today = new Date(`${toDateOnly(new Date())}T00:00:00`);
  const expiry = new Date(`${record.expiresAt}T00:00:00`);
  const days = Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
  return days >= 0 && days <= 30;
}

function formatDate(value: string | null) {
  if (!value) return "Lifetime";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function readPlanNames(value: unknown) {
  if (!Array.isArray(value)) return null;
  const names = value.flatMap((item) => {
    if (typeof item !== "object" || item === null || !("name" in item)) return [];
    return typeof item.name === "string" && item.name.trim() ? [item.name.trim()] : [];
  });
  return names.length ? [...new Set(names)] : null;
}

function generateCode(plan: string) {
  const prefix = plan.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "KEY";
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => (byte % 36).toString(36).toUpperCase()).join("");
  return `ZKH-${prefix}-${new Date().getFullYear()}-${token.slice(0, 4)}-${token.slice(4, 8)}`;
}

function createId() {
  return window.crypto.randomUUID();
}

export default function LicenseKeysPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [records, setRecords] = useState<LicenseRecord[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [clients, setClients] = useState<string[]>([]);
  const [plans, setPlans] = useState(defaultPlans);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [planFilter, setPlanFilter] = useState("All plans");
  const [expiryFilter, setExpiryFilter] = useState("Any expiry");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Modal>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [quantity, setQuantity] = useState("1");
  const [duration, setDuration] = useState<Duration>("12");
  const [selectedPlan, setSelectedPlan] = useState(defaultPlans[0]);
  const [selectedClient, setSelectedClient] = useState("");
  const [assigningId, setAssigningId] = useState("");
  const [assignClient, setAssignClient] = useState("");
  const [modalError, setModalError] = useState("");
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<LicenseRecord | null>(null);

  useEffect(() => {
    let availablePlans = defaultPlans;
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);
    } catch {
      router.replace("/auth/login");
      return;
    }

    try {
      const savedClients = window.localStorage.getItem(CLIENTS_STORAGE_KEY);
      if (savedClients) {
        const parsed: unknown = JSON.parse(savedClients);
        if (!Array.isArray(parsed) || !parsed.every((client) =>
          typeof client === "object" && client !== null && "company" in client && typeof client.company === "string",
        )) {
          throw new Error("Saved client data is invalid.");
        }
        setClients([...new Set(parsed.map((client: { company: string }) => client.company))]);
      } else {
        setClients(demoClients);
      }
      const savedPlans = window.localStorage.getItem(SUBSCRIPTION_PLANS_STORAGE_KEY);
      if (savedPlans) {
        const names = readPlanNames(JSON.parse(savedPlans));
        if (names) {
          availablePlans = names;
          setPlans(names);
        }
      }
    } catch {
      setNotice({ tone: "error", text: "Client or plan data could not be read. You can still manage existing license keys." });
    }

    try {
      const saved = window.localStorage.getItem(LICENSE_KEYS_STORAGE_KEY);
      if (saved === null) {
        const initial = makeDemoRecords(availablePlans);
        window.localStorage.setItem(LICENSE_KEYS_STORAGE_KEY, JSON.stringify(initial));
        setRecords(initial);
      } else {
        const parsed: unknown = JSON.parse(saved);
        if (!isLicenseList(parsed)) {
          throw new Error("Saved license key data is invalid.");
        }
        setRecords(parsed);
      }
      setStorageReady(true);
    } catch {
      setNotice({ tone: "error", text: "License key data could not be loaded or saved. Existing data was left unchanged." });
    }
  }, [router]);

  useEffect(() => {
    if (notice?.tone !== "success") return;
    const timeout = window.setTimeout(() => setNotice(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesSearch = !query || record.code.toLowerCase().includes(query) || record.client.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "All statuses" || statusOf(record) === statusFilter;
      const matchesPlan = planFilter === "All plans" || record.plan === planFilter;
      const matchesExpiry = expiryFilter !== "Expiring soon" || isExpiringSoon(record);
      return matchesSearch && matchesStatus && matchesPlan && matchesExpiry;
    });
  }, [records, search, statusFilter, planFilter, expiryFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleRecords.length / pageSize));
  const pageRecords = visibleRecords.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = records.filter((record) => statusOf(record) === "Active").length;
  const expiringCount = records.filter(isExpiringSoon).length;
  const revokedCount = records.filter((record) => statusOf(record) === "Revoked").length;

  function signOut() {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } finally {
      router.replace("/auth/login");
    }
  }

  function saveRecords(next: LicenseRecord[]) {
    try {
      window.localStorage.setItem(LICENSE_KEYS_STORAGE_KEY, JSON.stringify(next));
      setRecords(next);
      setNotice(null);
      return true;
    } catch {
      setNotice({ tone: "error", text: "Could not save license keys to this browser. Your current data was not changed." });
      return false;
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setNotice({ tone: "success", text: "License key copied to clipboard." });
    } catch {
      setNotice({ tone: "error", text: "Could not copy the license key. Check your browser clipboard permissions." });
    }
  }

  function openGenerate(bulk: boolean) {
    setBulkMode(bulk);
    setQuantity(bulk ? "5" : "1");
    setSelectedPlan(plans[0] ?? "Basic");
    setSelectedClient("");
    setDuration("12");
    setModalError("");
    setModal("generate");
  }

  function generateLicenses(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const count = Number(quantity);
    if (!Number.isInteger(count) || count < 1 || count > maxBatchSize) {
      setModalError(`Choose a whole number between 1 and ${maxBatchSize}.`);
      return;
    }
    if (!selectedPlan.trim()) {
      setModalError("Choose a plan before generating keys.");
      return;
    }

    try {
      const existingCodes = new Set(records.map((record) => record.code));
      const issued = new Date();
      const expiry = duration === "lifetime" ? null : toDateOnly(addMonths(issued, Number(duration)));
      const additions: LicenseRecord[] = [];

      while (additions.length < count) {
        const code = generateCode(selectedPlan);
        if (!existingCodes.has(code)) {
          existingCodes.add(code);
          additions.push({
            id: createId(),
            code,
            client: selectedClient || "Unassigned",
            plan: selectedPlan,
            issuedAt: toDateOnly(issued),
            expiresAt: expiry,
            activatedAt: null,
            revokedAt: null,
          });
        }
      }

      if (saveRecords([...additions, ...records])) {
        setPage(1);
        setModal(null);
        setNotice({ tone: "success", text: `${count} license key${count === 1 ? "" : "s"} generated successfully.` });
      } else {
        setModalError("Could not save the generated keys. Check browser storage availability and try again.");
      }
    } catch {
      setModalError("Could not securely generate keys in this browser. Check browser security settings and try again.");
    }
  }

  function activateRecord(record: LicenseRecord) {
    if (record.client === "Unassigned") {
      setNotice({ tone: "error", text: "Assign this key to a client before activating it." });
      return;
    }
    const next = records.map((item) => item.id === record.id ? { ...item, activatedAt: toDateOnly(new Date()) } : item);
    if (saveRecords(next)) {
      setNotice({ tone: "success", text: "License key activated." });
    }
  }

  function revokeRecord(record: LicenseRecord) {
    setRevokeTarget(record);
  }

  function confirmRevoke() {
    if (!revokeTarget) return;
    const next = records.map((item) => item.id === revokeTarget.id
      ? { ...item, revokedAt: toDateOnly(new Date()) }
      : item,
    );
    if (saveRecords(next)) {
      setNotice({ tone: "success", text: "License key revoked." });
      setRevokeTarget(null);
    }
  }

  function openAssign(record: LicenseRecord) {
    setAssigningId(record.id);
    setAssignClient(record.client === "Unassigned" ? "" : record.client);
    setModalError("");
    setModal("assign");
  }

  function assignRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = records.map((record) => record.id === assigningId
      ? { ...record, client: assignClient || "Unassigned" }
      : record,
    );
    if (saveRecords(next)) {
      setModal(null);
      setNotice({ tone: "success", text: "License assignment updated." });
    } else {
      setModalError("Could not save the assignment. Check browser storage availability and try again.");
    }
  }

  if (!authorized) {
    return (
      <main className="dashboard-loading" style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}>
        Loading dashboard...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={themeStyle}>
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

        <div className={`dashboard-content ${styles.content}`}>
          <div className={`clients-title-row ${styles.titleRow}`}>
            <div className="clients-heading">
              <h1>License Keys</h1>
              <p>Generate, assign, and manage your product licenses.</p>
            </div>
            <div className={styles.titleActions}>
              <button className={styles.secondaryButton} type="button" onClick={() => openGenerate(true)}>
                <Icon name="copy" size={15} /> Bulk Generate
              </button>
              <button className="clients-add-button" type="button" onClick={() => openGenerate(false)}>
                <Icon name="plus" size={16} /> Generate Keys
              </button>
            </div>
          </div>

          {notice?.tone === "error" && !revokeTarget && <p className="clients-message error" role="alert">{notice.text}</p>}

          <section className={`metric-grid ${styles.statGrid}`} aria-label="License key summary">
            <article className="metric-card">
              <span className="metric-icon forest"><Icon name="key" size={19} /></span>
              <div><p>Total Keys</p><strong>{records.length.toLocaleString()}</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon success"><Icon name="check" size={19} /></span>
              <div><p>Active</p><strong>{activeCount.toLocaleString()}</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon warning"><Icon name="clock" size={19} /></span>
              <div><p>Expiring Soon</p><strong>{expiringCount.toLocaleString()}</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon olive"><Icon name="close" size={19} /></span>
              <div><p>Revoked</p><strong>{revokedCount.toLocaleString()}</strong></div>
            </article>
          </section>

          <section className={`clients-card ${styles.tableCard}`} aria-label="License key list">
            <div className={`clients-filters ${styles.filters}`}>
              <label className="clients-search">
                <Icon name="search" size={15} />
                <input
                  aria-label="Search by key or client"
                  placeholder="Search by key or client..."
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                />
              </label>
              <label className="clients-select">
                <span>Status</span>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
                  {["All statuses", "Active", "Unused", "Expired", "Revoked"].map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <label className="clients-select">
                <span>Plan</span>
                <select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1); }}>
                  <option>All plans</option>
                  {plans.map((plan) => <option key={plan}>{plan}</option>)}
                </select>
              </label>
              <label className="clients-select">
                <span>Expiry</span>
                <select value={expiryFilter} onChange={(event) => { setExpiryFilter(event.target.value); setPage(1); }}>
                  <option>Any expiry</option>
                  <option>Expiring soon</option>
                </select>
              </label>
            </div>

            <div className={`clients-table-scroll ${styles.tableScroll}`}>
              <table className={`clients-table ${styles.table}`}>
                <thead>
                  <tr>
                    <th>License Key</th>
                    <th>Client</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Issued Date</th>
                    <th>Expiry Date</th>
                    <th>Activated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRecords.map((record) => {
                    const status = statusOf(record);
                    return (
                      <tr key={record.id}>
                        <td>
                          <span className={styles.keyCell}>
                            <code>{record.code}</code>
                            <button type="button" title="Copy license key" aria-label={`Copy ${record.code}`} onClick={() => void copyCode(record.code)}>
                              <Icon name="copy" size={13} />
                            </button>
                          </span>
                        </td>
                        <td><span className={styles.clientName}>{record.client}</span></td>
                        <td><span className={`plan-badge ${styles.planBadge}`}>{record.plan}</span></td>
                        <td><span className={`${styles.statusBadge} ${styles[`status${status}`]}`}><i />{status}</span></td>
                        <td>{formatDate(record.issuedAt)}</td>
                        <td>{formatDate(record.expiresAt)}</td>
                        <td>
                          <span className={`${styles.activation} ${record.activatedAt ? styles.activated : ""}`}>
                            <Icon name={record.activatedAt ? "check" : "close"} size={13} />
                            {record.activatedAt ? "Yes" : "No"}
                          </span>
                        </td>
                        <td>
                          <span className="client-actions">
                            <button type="button" title="Assign to client" aria-label={`Assign ${record.code}`} onClick={() => openAssign(record)} disabled={status === "Revoked"}>
                              <Icon name="user" size={13} />
                            </button>
                            {status === "Unused" && (
                              <button type="button" title="Activate key" aria-label={`Activate ${record.code}`} onClick={() => activateRecord(record)}>
                                <Icon name="check" size={14} />
                              </button>
                            )}
                            {status !== "Revoked" && (
                              <button type="button" title="Revoke key" aria-label={`Revoke ${record.code}`} onClick={() => revokeRecord(record)}>
                                <Icon name="close" size={14} />
                              </button>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {pageRecords.length === 0 && (
                <p className="clients-empty">{storageReady ? "No license keys match these filters." : "License keys are unavailable until storage can be read."}</p>
              )}
            </div>

            <div className="clients-table-footer">
              <span>Showing {visibleRecords.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, visibleRecords.length)} of {visibleRecords.length} keys</span>
              <div className="clients-pagination" aria-label="License key pages">
                <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><Icon name="chevronLeft" size={14} /></button>
                <span className={styles.pageNumber}>{page} / {totalPages}</span>
                <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}><Icon name="chevronRight" size={14} /></button>
              </div>
            </div>
          </section>
          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>

      {modal === "generate" && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className={`client-modal ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="generate-title">
            <div className="client-modal-heading">
              <div>
                <h2 id="generate-title">{bulkMode ? "Bulk Generate License Keys" : "Generate License Key"}</h2>
                <p>Create secure keys for a plan and set their validity period.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setModal(null)}><Icon name="close" size={16} /></button>
            </div>
            <form className={`client-form ${styles.form}`} onSubmit={generateLicenses}>
              <label>
                Plan
                <select value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)} required>
                  {plans.map((plan) => <option key={plan}>{plan}</option>)}
                </select>
              </label>
              <label>
                Quantity
                <input type="number" min="1" max={maxBatchSize} step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
              </label>
              <label>
                Duration
                <select value={duration} onChange={(event) => setDuration(event.target.value as Duration)}>
                  <option value="1">1 Month</option>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                  <option value="12">1 Year</option>
                  <option value="24">2 Years</option>
                  <option value="lifetime">Lifetime</option>
                </select>
              </label>
              <label>
                Assign to client
                <select value={selectedClient} onChange={(event) => setSelectedClient(event.target.value)}>
                  <option value="">Unassigned</option>
                  {clients.map((client) => <option key={client} value={client}>{client}</option>)}
                </select>
              </label>
              <div className={styles.preview}>
                <span>Key format preview</span>
                <code>ZKH-{selectedPlan.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "KEY"}-{new Date().getFullYear()}-XXXX-XXXX</code>
              </div>
              {modalError && <p className={`client-form-error ${styles.formError}`} role="alert">{modalError}</p>}
              <div className="client-modal-actions">
                <button className="client-cancel-button" type="button" onClick={() => setModal(null)}>Cancel</button>
                <button className="clients-add-button" type="submit"><Icon name="key" size={14} /> Generate {quantity === "1" ? "Key" : "Keys"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {modal === "assign" && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className={`client-modal ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="assign-title">
            <div className="client-modal-heading">
              <div><h2 id="assign-title">Assign License Key</h2><p>Select a client or leave the key unassigned.</p></div>
              <button type="button" aria-label="Close dialog" onClick={() => setModal(null)}><Icon name="close" size={16} /></button>
            </div>
            <form className={`client-form ${styles.form}`} onSubmit={assignRecord}>
              <label className={styles.fullWidth}>
                Client
                <select value={assignClient} onChange={(event) => setAssignClient(event.target.value)}>
                  <option value="">Unassigned</option>
                  {clients.map((client) => <option key={client} value={client}>{client}</option>)}
                </select>
              </label>
              {modalError && <p className={`client-form-error ${styles.formError}`} role="alert">{modalError}</p>}
              <div className="client-modal-actions">
                <button className="client-cancel-button" type="button" onClick={() => setModal(null)}>Cancel</button>
                <button className="clients-add-button" type="submit">Save Assignment</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {notice?.tone === "success" && (
        <div className="clients-toast client-toast-success" role="status" aria-live="polite">
          <Icon name="check" size={16} />{notice.text}
        </div>
      )}
      {revokeTarget && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setRevokeTarget(null);
        }}>
          <section className="client-modal client-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="revoke-license-title" aria-describedby="revoke-license-description">
            <header className="client-modal-heading">
              <div>
                <span className="client-delete-icon"><Icon name="close" size={19} /></span>
                <h2 id="revoke-license-title">Revoke license key?</h2>
                <p id="revoke-license-description">This will revoke the key assigned to <strong>{revokeTarget.client}</strong>.</p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setRevokeTarget(null)}><Icon name="close" size={18} /></button>
            </header>
            {notice?.tone === "error" && <p className="clients-message error" role="alert">{notice.text}</p>}
            <div className="client-modal-actions">
              <button type="button" className="client-cancel-button" onClick={() => setRevokeTarget(null)}>Cancel</button>
              <button type="button" className="client-delete-confirm" onClick={confirmRevoke}><Icon name="close" size={15} /> Revoke Key</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
