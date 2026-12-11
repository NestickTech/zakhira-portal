/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { THEME } from "../../theme/theme";
import Sidebar, { Icon } from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import styles from "./partners.module.css";

type Partner = {
  id: string;
  name: string;
  type: "Business Partner" | "Sales Partner";
  contact: string;
  email: string;
  phone: string;
  company: string;
  commissionRate: number;
  paymentTerms: string;
  revenue: number;
  commissionEarned: number;
  commissionPending: number;
  status: "Active" | "Inactive";
  since: string;
  notes: string;
  clients: string[];
};

const pageSize = 5;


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
  "--dash-input-background": THEME.components.input.background,
  "--dash-input-border": THEME.components.input.border,
  "--dash-input-radius": THEME.components.input.borderRadius,
  "--dash-input-shadow": THEME.components.input.boxShadow,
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

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

function formatCurrency(value: number) {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function readApiError(response: Response) {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "message" in body && typeof body.message === "string") return body.message;
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // The API did not return JSON.
  }
  return `Request failed with status ${response.status}.`;
}

export default function PartnersPage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentTermsFilter, setPaymentTermsFilter] = useState("All");
  const [commissionFilter, setCommissionFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPartner, setViewingPartner] = useState<Partner | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function fetchPartners() {
    setLoading(true);
    try {
      const response = await fetch("/api/partners", { cache: "no-store" });
      if (!response.ok) throw new Error(await readApiError(response));
      const body: unknown = await response.json();
      if (!Array.isArray(body)) throw new Error("The partners API returned an invalid response.");
      setPartners(body as Partner[]);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load partners.");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }

  useEffect(() => {
    void fetchPartners();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredPartners = useMemo(() => partners.filter((partner) => {
    const search = query.trim().toLowerCase();
    return (!search || [partner.name, partner.contact, partner.email, partner.company].some((value) => value.toLowerCase().includes(search))) &&
      (typeFilter === "All" || partner.type === typeFilter) &&
      (statusFilter === "All" || partner.status === statusFilter) &&
      (paymentTermsFilter === "All" || partner.paymentTerms === paymentTermsFilter) &&
      (commissionFilter === "All" ||
        (commissionFilter === "Pending" ? partner.commissionPending > 0 : partner.commissionPending === 0));
  }), [commissionFilter, partners, paymentTermsFilter, query, statusFilter, typeFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredPartners.length / pageSize));
  const visiblePartners = filteredPartners.slice((page - 1) * pageSize, page * pageSize);
  const paymentTermsOptions = Array.from(new Set(partners.map((partner) => partner.paymentTerms)))
    .sort((first, second) => first.localeCompare(second));
  const selectedPartner = partners.find((partner) => partner.id === selectedId) ?? visiblePartners[0] ?? null;
  const editingPartner = partners.find((partner) => partner.id === editingId) ?? null;
  const activeCount = partners.filter((partner) => partner.status === "Active").length;
  const referredClients = partners.reduce((sum, partner) => sum + partner.clients.length, 0);
  const pendingCommission = partners.reduce((sum, partner) => sum + partner.commissionPending, 0);

  function signOut() {
    router.replace("/auth/login");
  }

  async function addPartner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    const contact = String(values.get("contact") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const phone = String(values.get("phone") ?? "").trim();
    const company = String(values.get("company") ?? "").trim();
    const rate = Number(values.get("rate"));

    if (!name || !contact || !email || !phone || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      setFormError("Enter all required details and a commission rate from 0 to 100.");
      return;
    }

    const payload = {
      name,
      type: values.get("type") === "Sales Partner" ? "Sales Partner" : "Business Partner",
      contact,
      email,
      phone,
      company,
      commissionRate: rate,
      paymentTerms: String(values.get("terms") ?? "Monthly"),
      status: values.get("status") === "Inactive" ? "Inactive" : "Active",
      notes: String(values.get("notes") ?? "").trim(),
    };

    setSaving(true);
    try {
      const response = await fetch(editingPartner ? `/api/partners/${encodeURIComponent(editingPartner.id)}` : "/api/partners", {
        method: editingPartner ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await readApiError(response));
      await fetchPartners();
      if (editingPartner) setSelectedId(editingPartner.id);
      setEditingId(null);
      setCreating(false);
      setToast(editingPartner ? "Partner details updated" : "Partner added successfully");
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not save partner.");
    } finally {
      setSaving(false);
    }
  }

  function openEditPartner(partner: Partner) {
    setEditingId(partner.id);
    setFormError("");
    setCreating(true);
  }

  if (!loaded) {
    return <main className="dashboard-loading" style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}>Loading partners...</main>;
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

        <div className={`dashboard-content invoice-content ${styles.content}`}>
          <div className={`dashboard-title-row invoice-title-row ${styles.titleRow}`}>
            <div><h1>Partners</h1><p>Manage business and sales partners.</p></div>
            <button className="clients-add-button" type="button" onClick={() => { setFormError(""); setCreating(true); }}><Icon name="plus" size={16} /> Add Partner</button>
          </div>
          {error && <p className="clients-message error" role="alert">{error}</p>}
          {loading && <p className="clients-message">Loading...</p>}

          <section className={`invoice-metrics ${styles.metrics}`} aria-label="Partner summary">
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon invoiced"><Icon name="users" size={19} /></span>
              <span><small>Total Partners</small><strong>{partners.length}</strong><em>All registered partners</em></span>
            </article>
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon paid"><Icon name="trend" size={19} /></span>
              <span><small>Total Clients Referred</small><strong>{referredClients}</strong><em>{activeCount} active partners</em></span>
            </article>
            <article className="invoice-metric-card">
              <span className="invoice-metric-icon overdue"><Icon name="wallet" size={19} /></span>
              <span><small>Total Commission Pending</small><strong>{formatCurrency(pendingCommission)}</strong><em>Pending commission across all partners</em></span>
            </article>
          </section>

          <section className={styles.partnerLayout}>
            <article className={`invoice-card ${styles.partnerCard}`}>
              <div className={`invoice-filters ${styles.filters}`}>
                <label className="invoice-search"><Icon name="search" size={16} /><input aria-label="Search partners" placeholder="Search by partner name or email..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); setSelectedId(null); }} /></label>
                <label className="invoice-select"><select aria-label="Filter by partner type" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); setSelectedId(null); }}><option value="All">All Types</option><option>Business Partner</option><option>Sales Partner</option></select></label>
                <label className="invoice-select"><select aria-label="Filter by partner status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); setSelectedId(null); }}><option value="All">All Status</option><option>Active</option><option>Inactive</option></select></label>
                <label className="invoice-select"><select aria-label="Filter by payment terms" value={paymentTermsFilter} onChange={(event) => { setPaymentTermsFilter(event.target.value); setPage(1); setSelectedId(null); }}><option value="All">All Payment Terms</option>{paymentTermsOptions.map((terms) => <option key={terms}>{terms}</option>)}</select></label>
                <label className="invoice-select"><select aria-label="Filter by commission status" value={commissionFilter} onChange={(event) => { setCommissionFilter(event.target.value); setPage(1); setSelectedId(null); }}><option value="All">All Commissions</option><option value="Pending">Pending Commission</option><option value="Clear">No Pending Commission</option></select></label>
              </div>
              <div className={`invoice-table-scroll ${styles.tableScroll}`}>
                <table className={`invoice-table ${styles.table}`}>
                  <thead><tr><th>Partner Name</th><th>Type</th><th>Contact</th><th>Total Clients</th><th>Commission</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>{visiblePartners.map((partner) => (
                    <tr className={selectedPartner?.id === partner.id ? styles.selectedRow : ""} key={partner.id}>
                      <td><button className={styles.partnerName} type="button" onClick={() => setSelectedId(partner.id)}><span className={styles.avatar}>{initials(partner.name)}</span><strong>{partner.name}</strong></button></td>
                      <td><span className={`${styles.typeBadge} ${partner.type === "Business Partner" ? styles.business : styles.sales}`}>{partner.type === "Business Partner" ? "Business" : "Sales"}</span></td>
                      <td><a className={styles.email} href={`mailto:${partner.email}`}>{partner.email}</a><small className={styles.phone}>{partner.phone}</small></td>
                      <td>{partner.clients.length}</td>
                      <td>{formatCurrency(partner.commissionEarned)}</td>
                      <td><span className={`${styles.status} ${partner.status === "Active" ? styles.active : styles.inactive}`}>{partner.status}</span></td>
                      <td><div className="invoice-actions"><button type="button" aria-label={`View ${partner.name}`} title="View partner" onClick={() => { setSelectedId(partner.id); setViewingPartner(partner); }}><Icon name="eye" size={15} /></button><button type="button" aria-label={`Edit ${partner.name}`} title="Edit partner" onClick={() => openEditPartner(partner)}><Icon name="edit" size={15} /></button></div></td>
                    </tr>
                  ))}</tbody>
                </table>
                {visiblePartners.length === 0 && <p className="clients-empty">No partners match these filters.</p>}
              </div>
              <div className="clients-table-footer">
                <span>Showing {filteredPartners.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredPartners.length)} of {filteredPartners.length} partners</span>
                <nav className="clients-pagination" aria-label="Partner pages">
                  <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><Icon name="chevronLeft" size={15} /></button>
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => <button className={page === pageNumber ? "active" : ""} key={pageNumber} type="button" aria-current={page === pageNumber ? "page" : undefined} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}
                  <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><Icon name="chevronRight" size={15} /></button>
                </nav>
              </div>
            </article>

          </section>
          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>

      {viewingPartner && <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingPartner(null); }}>
        <section className={`invoice-modal ${styles.viewModal}`} role="dialog" aria-modal="true" aria-labelledby="partner-view-title">
          <header className="client-modal-heading">
            <div className={styles.viewTitle}><span className={styles.avatarLarge}>{initials(viewingPartner.name)}</span><div><h2 id="partner-view-title">{viewingPartner.name}</h2><span className={`${styles.typeBadge} ${viewingPartner.type === "Business Partner" ? styles.business : styles.sales}`}>{viewingPartner.type}</span></div></div>
            <button type="button" aria-label="Close partner details" onClick={() => setViewingPartner(null)}><Icon name="close" size={18} /></button>
          </header>
          <div className={styles.viewBody}>
            <div className={styles.contactDetails}>
              <a href={`mailto:${viewingPartner.email}`}><Icon name="mail" size={14} />{viewingPartner.email}</a>
              <a href={`tel:${viewingPartner.phone}`}><Icon name="user" size={14} />{viewingPartner.phone}</a>
              <p><Icon name="grid" size={14} />{viewingPartner.company || "Company not provided"}</p>
            </div>
            <div className={styles.detailStats}>
              <div><small>Clients Referred</small><strong>{viewingPartner.clients.length}</strong></div>
              <div><small>Revenue Generated</small><strong>{formatCurrency(viewingPartner.revenue)}</strong></div>
              <div><small>Commission Earned</small><strong>{formatCurrency(viewingPartner.commissionEarned)}</strong></div>
              <div><small>Commission Pending</small><strong>{formatCurrency(viewingPartner.commissionPending)}</strong></div>
            </div>
            <div className={styles.commissionInfo}>
              <p><span>Commission rate</span><strong>{viewingPartner.commissionRate}%</strong></p>
              <p><span>Payment terms</span><strong>{viewingPartner.paymentTerms}</strong></p>
              <p><span>Status</span><strong>{viewingPartner.status}</strong></p>
            </div>
            <section className={styles.viewClients}>
              <h3>Referred Clients</h3>
              {viewingPartner.clients.length ? <ul className={styles.clientList}>{viewingPartner.clients.map((client) => <li key={client}><span className={styles.clientAvatar}>{initials(client)}</span><span>{client}<small>Referred client</small></span><i className={styles.clientStatus}>Active</i></li>)}</ul> : <p className={styles.emptyDetail}>No referred clients yet.</p>}
            </section>
            <p className={styles.notes}><strong>Notes: </strong>{viewingPartner.notes || "No notes added for this partner."}</p>
            <div className={styles.formActions}><button type="button" className={styles.cancelButton} onClick={() => setViewingPartner(null)}>Close</button><button type="button" className="clients-add-button" onClick={() => { setViewingPartner(null); openEditPartner(viewingPartner); }}><Icon name="edit" size={14} /> Edit Partner</button></div>
          </div>
        </section>
      </div>}

      {creating && <div className="client-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setCreating(false); setEditingId(null); } }}>
        <section className={`invoice-modal ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="partner-modal-title">
          <header className="client-modal-heading"><div><h2 id="partner-modal-title">{editingPartner ? "Edit Partner" : "Add Partner"}</h2><p>{editingPartner ? "Update partner information." : "Add a business or sales partner."}</p></div><button type="button" aria-label="Close dialog" disabled={saving} onClick={() => { setCreating(false); setEditingId(null); }}><Icon name="close" size={18} /></button></header>
          <form className={`invoice-form ${styles.form}`} onSubmit={addPartner}>
            <div className={styles.formFields}>
              <label><span>Partner Name <i>*</i></span><input name="name" placeholder="Enter partner name" defaultValue={editingPartner?.name} required /></label>
              <label><span>Partner Type <i>*</i></span><select name="type" defaultValue={editingPartner?.type ?? "Business Partner"}><option>Business Partner</option><option>Sales Partner</option></select></label>
              <label className={styles.formWide}><span>Contact Person <i>*</i></span><input name="contact" placeholder="Enter contact person" defaultValue={editingPartner?.contact} required /></label>
              <label className={styles.formWide}><span>Email Address <i>*</i></span><input name="email" type="email" placeholder="Enter email address" defaultValue={editingPartner?.email} required /></label>
              <label><span>Phone Number <i>*</i></span><input name="phone" type="tel" placeholder="Enter phone number" defaultValue={editingPartner?.phone} required /></label>
              <label><span>Company</span><input name="company" placeholder="Enter company name" defaultValue={editingPartner?.company} /></label>
              <label><span>Commission Percentage <i>*</i></span><input name="rate" type="number" min="0" max="100" step="0.1" placeholder="e.g. 10" defaultValue={editingPartner?.commissionRate} required /></label>
              <label><span>Payment Terms</span><select name="terms" defaultValue={editingPartner?.paymentTerms ?? "Monthly"}><option>Monthly</option><option>Quarterly</option><option>Annually</option></select></label>
              {editingPartner && <label><span>Status</span><select name="status" defaultValue={editingPartner.status}><option>Active</option><option>Inactive</option></select></label>}
              <label className={styles.formWide}><span>Notes</span><textarea name="notes" placeholder="Add any notes..." rows={3} defaultValue={editingPartner?.notes} /></label>
            </div>
            {formError && <p className="clients-message error" role="alert">{formError}</p>}
            <div className={styles.formActions}><button type="button" className={styles.cancelButton} disabled={saving} onClick={() => { setCreating(false); setEditingId(null); }}>Cancel</button><button type="submit" className="clients-add-button" disabled={saving}><Icon name="check" size={15} /> {saving ? "Saving..." : editingPartner ? "Save Changes" : "Save Partner"}</button></div>
          </form>
        </section>
      </div>}
    </main>
  );
}
