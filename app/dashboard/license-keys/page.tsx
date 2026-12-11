"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { Icon } from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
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
  revokeStartAt?: string | null;
  revokeEndAt?: string | null;
};

type LicenseStatus = "Active" | "Unused" | "Expired" | "Revoked";
type Duration = "minutes:5" | "minutes:30" | "hours:1" | "hours:6" | "days:1" | "days:7" | "days:30" | "months:1" | "months:3" | "months:6" | "months:12" | "lifetime";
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
      !Number.isNaN(new Date(date).getTime()));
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

function statusOf(record: LicenseRecord, _today: string): LicenseStatus {
  if (record.revokedAt) return "Revoked";
  if (record.expiresAt && new Date(record.expiresAt).getTime() <= Date.now()) return "Expired";
  return record.activatedAt ? "Active" : "Unused";
}

function isExpiringSoon(record: LicenseRecord, todayValue: string) {
  if (!record.expiresAt || statusOf(record, todayValue) !== "Active") return false;
  const today = new Date();
  const expiry = new Date(record.expiresAt);
  const days = Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
  return days >= 0 && days <= 30;
}

function formatDate(value: string | null) {
  if (!value) return "Lifetime";
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(value.includes("T") ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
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
  const [authorized, setAuthorized] = useState(true);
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
  const [duration, setDuration] = useState<Duration>("months:3");
  const [selectedPlan, setSelectedPlan] = useState(defaultPlans[0]);
  const [selectedClient, setSelectedClient] = useState("");
  const [assigningId, setAssigningId] = useState("");
  const [assignClient, setAssignClient] = useState("");
  const [modalError, setModalError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<LicenseRecord | null>(null);
  const [editTarget, setEditTarget] = useState<LicenseRecord | null>(null);
  const [editStartAt, setEditStartAt] = useState("");
  const [editEndAt, setEditEndAt] = useState("");
  const [revokeStartAt, setRevokeStartAt] = useState("");
  const [revokeEndAt, setRevokeEndAt] = useState("");
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [today, setToday] = useState("");

  useEffect(() => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setToday(toDateOnly(now));
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const [licensesResponse, clientsResponse, plansResponse] = await Promise.all([
          fetch("/api/licenses", { cache: "no-store" }),
          fetch("/api/clients", { cache: "no-store" }),
          fetch("/api/plans", { cache: "no-store" }),
        ]);
        let licenseLoadError = "";
        if (licensesResponse.ok) {
          const licenses: unknown = await licensesResponse.json();
          if (Array.isArray(licenses)) setRecords(licenses as LicenseRecord[]);
          else licenseLoadError = "License API returned an invalid response.";
        } else {
          const errorBody: unknown = await licensesResponse.json().catch(() => null);
          licenseLoadError = typeof errorBody === "object" && errorBody !== null && "error" in errorBody && typeof errorBody.error === "string"
            ? errorBody.error
            : `Could not load license keys (${licensesResponse.status}).`;
        }
        if (clientsResponse.ok) {
          const clientRows: unknown = await clientsResponse.json();
          const rows = Array.isArray(clientRows)
            ? clientRows
            : typeof clientRows === "object" && clientRows !== null && "data" in clientRows && Array.isArray(clientRows.data)
              ? clientRows.data
              : [];
          setClients(rows.map((client) => typeof client === "object" && client !== null && "company_name" in client && typeof client.company_name === "string" ? client.company_name : "").filter(Boolean));
        }
        if (plansResponse.ok) {
          const planRows: unknown = await plansResponse.json();
          const names = readPlanNames(planRows);
          if (names) setPlans(names);
        }
        setStorageReady(true);
        if (licenseLoadError) setNotice({ tone: "error", text: licenseLoadError });
      } catch (error) {
        setStorageReady(true);
        setNotice({ tone: "error", text: error instanceof Error ? error.message : "Could not load license data." });
      }
    }
    void loadData();
  }, []);

  useEffect(() => {
    if (notice?.tone !== "success") return;
    const timeout = window.setTimeout(() => setNotice(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesSearch = !query || record.code.toLowerCase().includes(query) || record.client.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "All statuses" || statusOf(record, today) === statusFilter;
      const matchesPlan = planFilter === "All plans" || record.plan === planFilter;
      const matchesExpiry = expiryFilter !== "Expiring soon" || isExpiringSoon(record, today);
      return matchesSearch && matchesStatus && matchesPlan && matchesExpiry;
    });
  }, [records, search, statusFilter, planFilter, expiryFilter, today]);

  const totalPages = Math.max(1, Math.ceil(visibleRecords.length / pageSize));
  const pageRecords = visibleRecords.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = records.filter((record) => statusOf(record, today) === "Active").length;
  const expiringCount = records.filter((record) => isExpiringSoon(record, today)).length;
  const revokedCount = records.filter((record) => statusOf(record, today) === "Revoked").length;

  function signOut() {
    router.replace("/auth/login");
  }

  async function refreshRecords() {
    const response = await fetch("/api/licenses", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not refresh license keys.");
    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error("License API returned an invalid response.");
    setRecords(body as LicenseRecord[]);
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
    setDuration("months:3");
    setModalError("");
    setModal("generate");
  }

  async function generateLicenses(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isGenerating) return;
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
      setIsGenerating(true);
      const response = await fetch("/api/licenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quantity: count, plan: selectedPlan, duration, client_name: selectedClient }) });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        throw new Error(typeof body === "object" && body !== null && "error" in body && typeof body.error === "string" ? body.error : "Could not generate license keys.");
      }
      await refreshRecords();
      setPage(1);
      setModal(null);
      setNotice({ tone: "success", text: `${count} license key${count === 1 ? "" : "s"} generated successfully.` });
    } catch (error) {
      setModalError(error instanceof Error ? error.message : "Could not generate license keys.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function activateRecord(record: LicenseRecord) {
    if (record.client === "Unassigned") {
      setNotice({ tone: "error", text: "Assign this key to a client before activating it." });
      return;
    }
    const response = await fetch(`/api/licenses/${encodeURIComponent(record.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "activate" }) });
    if (!response.ok) { setNotice({ tone: "error", text: "Could not activate license key." }); return; }
    await refreshRecords();
    setNotice({ tone: "success", text: "License key activated." });
  }

  async function deactivateRecord(record: LicenseRecord) {
    const response = await fetch(`/api/licenses/${encodeURIComponent(record.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "deactivate" }) });
    if (!response.ok) { setNotice({ tone: "error", text: "Could not deactivate license key." }); return; }
    await refreshRecords();
    setNotice({ tone: "success", text: "License key deactivated." });
  }

  function toDateTimeLocal(value: string | null | undefined): string {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function openEdit(record: LicenseRecord) {
    setEditTarget(record);
    setEditStartAt(toDateTimeLocal(record.issuedAt));
    setEditEndAt(toDateTimeLocal(record.expiresAt));
    setModalError("");
  }

  async function saveValidity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget || !editStartAt) { setModalError("Choose a start date and time."); return; }
    if (editEndAt && new Date(editEndAt).getTime() <= new Date(editStartAt).getTime()) { setModalError("Expiry must be after the start date."); return; }
    const response = await fetch(`/api/licenses/${encodeURIComponent(editTarget.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update-validity", issued_at: new Date(editStartAt).toISOString(), expires_at: editEndAt ? new Date(editEndAt).toISOString() : null }) });
    if (!response.ok) { setModalError("Could not update license validity."); return; }
    await refreshRecords();
    setEditTarget(null);
    setNotice({ tone: "success", text: "License validity updated." });
  }

  function revokeRecord(record: LicenseRecord) {
    setRevokeTarget(record);
    setRevokeStartAt(toDateTimeLocal(record.revokeStartAt ?? new Date().toISOString()));
    setRevokeEndAt(toDateTimeLocal(record.revokeEndAt ?? record.expiresAt));
    setModalError("");
  }

  async function confirmRevoke() {
    if (!revokeTarget) return;
    if (!revokeStartAt || !revokeEndAt) { setNotice({ tone: "error", text: "Choose revoke start and end date/time." }); return; }
    if (new Date(revokeEndAt).getTime() <= new Date(revokeStartAt).getTime()) { setNotice({ tone: "error", text: "Revoke end must be after revoke start." }); return; }
    const response = await fetch(`/api/licenses/${encodeURIComponent(revokeTarget.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "revoke", revoke_start_at: new Date(revokeStartAt).toISOString(), revoke_end_at: new Date(revokeEndAt).toISOString() }) });
    if (!response.ok) { setNotice({ tone: "error", text: "Could not revoke license key." }); return; }
    await refreshRecords();
    setNotice({ tone: "success", text: "License key revoked." });
    setRevokeTarget(null);
  }

  function openAssign(record: LicenseRecord) {
    setAssigningId(record.id);
    setAssignClient(record.client === "Unassigned" ? "" : record.client);
    setModalError("");
    setModal("assign");
  }

  async function assignRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch(`/api/licenses/${encodeURIComponent(assigningId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "assign", client_name: assignClient }) });
    if (!response.ok) { setModalError("Could not save the assignment."); return; }
    await refreshRecords();
    setModal(null);
    setNotice({ tone: "success", text: "License assignment updated." });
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
                    const status = statusOf(record, today);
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
                            {status !== "Revoked" && (
                              <button type="button" title="Edit validity" aria-label={`Edit ${record.code}`} onClick={() => openEdit(record)}>
                                <Icon name="edit" size={13} />
                              </button>
                            )}
                            <button type="button" title="Assign to client" aria-label={`Assign ${record.code}`} onClick={() => openAssign(record)} disabled={status === "Revoked"}>
                              <Icon name="user" size={13} />
                            </button>
                            {status === "Unused" && (
                              <button type="button" title="Activate key" aria-label={`Activate ${record.code}`} onClick={() => activateRecord(record)}>
                                <Icon name="check" size={14} />
                              </button>
                            )}
                            {status === "Active" && (
                              <button type="button" title="Deactivate key" aria-label={`Deactivate ${record.code}`} onClick={() => deactivateRecord(record)}>
                                <Icon name="close" size={14} />
                              </button>
                            )}
                            {status === "Expired" && (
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
          <footer className="dashboard-footer">© {currentYear ?? ""} Zakhira Business Management System</footer>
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
                  <option value="minutes:5">5 Minutes</option>
                  <option value="minutes:30">30 Minutes</option>
                  <option value="hours:1">1 Hour</option>
                  <option value="hours:6">6 Hours</option>
                  <option value="days:1">1 Day</option>
                  <option value="days:7">7 Days</option>
                  <option value="days:30">30 Days</option>
                  <option value="months:1">1 Month</option>
                  <option value="months:3">3 Months</option>
                  <option value="months:6">6 Months</option>
                  <option value="months:12">1 Year</option>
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
                <button className="clients-add-button" type="submit" disabled={isGenerating} aria-busy={isGenerating}><Icon name={isGenerating ? "clock" : "key"} size={14} /> {isGenerating ? "Generating..." : `Generate ${quantity === "1" ? "Key" : "Keys"}`}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {editTarget && (
        <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditTarget(null); }}>
          <section className={`client-modal ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="edit-validity-title">
            <div className="client-modal-heading"><div><h2 id="edit-validity-title">Edit License Validity</h2><p>Set the exact start and expiry date/time.</p></div><button type="button" aria-label="Close dialog" onClick={() => setEditTarget(null)}><Icon name="close" size={16} /></button></div>
            <form className={`client-form ${styles.form}`} onSubmit={saveValidity}>
              <label>Start date and time<input type="datetime-local" value={editStartAt} onChange={(event) => setEditStartAt(event.target.value)} required /></label>
              <label>Expiry date and time<input type="datetime-local" value={editEndAt} onChange={(event) => setEditEndAt(event.target.value)} /></label>
              {modalError && <p className={`client-form-error ${styles.formError}`} role="alert">{modalError}</p>}
              <div className="client-modal-actions"><button className="client-cancel-button" type="button" onClick={() => setEditTarget(null)}>Cancel</button><button className="clients-add-button" type="submit">Save Validity</button></div>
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
                <p id="revoke-license-description">Set the period for which this key should be revoked.</p>
                <div className={`client-form ${styles.form}`}>
                  <label>Revoke start date and time<input type="datetime-local" value={revokeStartAt} onChange={(event) => setRevokeStartAt(event.target.value)} /></label>
                  <label>Revoke end date and time<input type="datetime-local" value={revokeEndAt} onChange={(event) => setRevokeEndAt(event.target.value)} /></label>
                </div>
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
}import { NextResponse } from "next/server";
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
};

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

function validateBody(body: PlanBody) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const monthlyPrice = Number(body.monthlyPrice);
  const yearlyPrice = Number(body.yearlyPrice);
  const features = Array.isArray(body.features)
    ? body.features.filter((feature): feature is string => typeof feature === "string").map((feature) => feature.trim()).filter(Boolean)
    : [];
  const popular = body.popular === true;

  if (!name) return { error: "Plan name is required." } as const;
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) return { error: "Monthly price must be a non-negative number." } as const;
  if (!Number.isFinite(yearlyPrice) || yearlyPrice < 0) return { error: "Yearly price must be a non-negative number." } as const;
  if (features.length === 0) return { error: "Add at least one plan feature." } as const;

  return { name, monthlyPrice, yearlyPrice, features, popular } as const;
}

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("license_plans")
      .select("id, name, monthly_price, yearly_price, features, popular, is_active, created_at, updated_at")
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json((data as DatabasePlan[] | null ?? []).map(toPlan));
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][GET] Supabase error:", info);
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as PlanBody;
    const parsed = validateBody(body);
    if ("error" in parsed) return NextResponse.json(parsed, { status: 400 });

    if (parsed.popular) {
      const { error: clearPopularError } = await supabase
        .from("license_plans")
        .update({ popular: false })
        .eq("is_active", true);
      if (clearPopularError) throw clearPopularError;
    }

    const { data, error } = await supabase
      .from("license_plans")
      .insert({
        name: parsed.name,
        monthly_price: parsed.monthlyPrice,
        yearly_price: parsed.yearlyPrice,
        features: parsed.features,
        popular: parsed.popular,
        is_active: true,
      })
      .select("id, name, monthly_price, yearly_price, features, popular, is_active, created_at, updated_at")
      .single();

    if (error) throw error;
    return NextResponse.json(toPlan(data as DatabasePlan), { status: 201 });
  } catch (error) {
    const info = errorInfo(error);
    console.error("[api/plans][POST] Supabase error:", info);
    const status = info.message.toLowerCase().includes("duplicate") ? 409 : 500;
    return NextResponse.json({ error: info.message, details: info.details, hint: info.hint, code: info.code }, { status });
  }
}
