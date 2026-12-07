/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SESSION_STORAGE_KEY, PARTNERS_STORAGE_KEY } from "../../auth/session";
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

const initialPartners: Partner[] = [
  { id: "partner-1", name: "Ahmad Solutions", type: "Business Partner", contact: "Ahmad Khan", email: "ahmad@solutions.com", phone: "+92 300 1234567", company: "ABC Solutions Ltd.", commissionRate: 10, paymentTerms: "Monthly", revenue: 12500, commissionEarned: 1500, commissionPending: 450, status: "Active", since: "2024-12-01", notes: "Top-performing business partner.", clients: ["M. Tauheed Traders", "Skyline Enterprises", "Prime Distributors"] },
  { id: "partner-2", name: "Marketing Pro", type: "Sales Partner", contact: "Sara Malik", email: "marketing@pro.com", phone: "+92 301 7654321", company: "Marketing Pro", commissionRate: 8, paymentTerms: "Monthly", revenue: 9800, commissionEarned: 980, commissionPending: 320, status: "Active", since: "2025-01-14", notes: "", clients: ["Bright Future Co.", "City Mart"] },
  { id: "partner-3", name: "Tech Centers", type: "Business Partner", contact: "Usman Ali", email: "info@techcenters.com", phone: "+92 302 9876543", company: "Tech Centers Ltd.", commissionRate: 10, paymentTerms: "Quarterly", revenue: 8200, commissionEarned: 820, commissionPending: 280, status: "Inactive", since: "2025-03-08", notes: "", clients: ["Nova Retail"] },
  { id: "partner-4", name: "Digital Sales", type: "Sales Partner", contact: "Ayesha Noor", email: "sales@digitals.com", phone: "+92 303 1112222", company: "Digital Sales", commissionRate: 7, paymentTerms: "Monthly", revenue: 6900, commissionEarned: 690, commissionPending: 210, status: "Active", since: "2025-06-22", notes: "", clients: ["Next Step Ltd."] },
  { id: "partner-5", name: "Growth Partners", type: "Business Partner", contact: "Bilal Ahmed", email: "growth@partners.com", phone: "+92 304 3334444", company: "Growth Partners Ltd.", commissionRate: 10, paymentTerms: "Monthly", revenue: 5100, commissionEarned: 510, commissionPending: 180, status: "Active", since: "2025-09-10", notes: "", clients: ["Urban Living", "The Daily Store"] },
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

function isPartnerList(value: unknown): value is Partner[] {
  return Array.isArray(value) && value.every((item) =>
    typeof item === "object" && item !== null &&
    "id" in item && typeof item.id === "string" &&
    "name" in item && typeof item.name === "string" &&
    "type" in item && (item.type === "Business Partner" || item.type === "Sales Partner") &&
    "contact" in item && typeof item.contact === "string" &&
    "email" in item && typeof item.email === "string" &&
    "phone" in item && typeof item.phone === "string" &&
    "company" in item && typeof item.company === "string" &&
    "commissionRate" in item && typeof item.commissionRate === "number" &&
    "paymentTerms" in item && typeof item.paymentTerms === "string" &&
    "revenue" in item && typeof item.revenue === "number" &&
    "commissionEarned" in item && typeof item.commissionEarned === "number" &&
    "commissionPending" in item && typeof item.commissionPending === "number" &&
    "status" in item && (item.status === "Active" || item.status === "Inactive") &&
    "since" in item && typeof item.since === "string" &&
    "notes" in item && typeof item.notes === "string" &&
    "clients" in item && Array.isArray(item.clients) && item.clients.every((client: any) => typeof client === "string"),
  );
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

function formatCurrency(value: number) {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function PartnersPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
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

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);
      const saved = window.localStorage.getItem(PARTNERS_STORAGE_KEY);
      if (saved === null) {
        setPartners(initialPartners);
      } else {
        const parsed: unknown = JSON.parse(saved);
        if (!isPartnerList(parsed)) throw new Error("Saved partner records are invalid.");
        setPartners(parsed);
      }
    } catch {
      setError("Could not load saved partners. Sample partners are shown instead.");
      setPartners(initialPartners);
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!authorized || !loaded) return;
    try {
      window.localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(partners));
    } catch {
      setError("Partner changes could not be saved. Check your browser storage settings.");
    }
  }, [authorized, loaded, partners]);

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
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function addPartner(event: FormEvent<HTMLFormElement>) {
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
    const formStatus = values.get("status") === "Inactive" ? "Inactive" : "Active";
    if (editingPartner) {
      const updatedPartner: Partner = {
        ...editingPartner,
        name,
        type: values.get("type") === "Sales Partner" ? "Sales Partner" : "Business Partner",
        contact,
        email,
        phone,
        company,
        commissionRate: rate,
        paymentTerms: String(values.get("terms") ?? "Monthly"),
        status: formStatus,
        notes: String(values.get("notes") ?? "").trim(),
      };
      setPartners((current) => current.map((partner) => partner.id === editingPartner.id ? updatedPartner : partner));
      setSelectedId(editingPartner.id);
      setEditingId(null);
      setCreating(false);
      setToast("Partner details updated");
      return;
    }
    const partner: Partner = {
      id: `partner-${Date.now()}`,
      name,
      type: values.get("type") === "Sales Partner" ? "Sales Partner" : "Business Partner",
      contact,
      email,
      phone,
      company,
      commissionRate: rate,
      paymentTerms: String(values.get("terms") ?? "Monthly"),
      revenue: 0,
      commissionEarned: 0,
      commissionPending: 0,
      status: formStatus,
      since: new Date().toISOString().slice(0, 10),
      notes: String(values.get("notes") ?? "").trim(),
      clients: [],
    };
    setPartners((current) => [partner, ...current]);
    setSelectedId(partner.id);
    setPage(1);
    setQuery("");
    setTypeFilter("All");
    setStatusFilter("All");
    setPaymentTermsFilter("All");
    setCommissionFilter("All");
    setCreating(false);
    setToast("Partner added successfully");
  }

  function openEditPartner(partner: Partner) {
    setEditingId(partner.id);
    setFormError("");
    setCreating(true);
  }

  if (!authorized || !loaded) {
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
          <header className="client-modal-heading"><div><h2 id="partner-modal-title">{editingPartner ? "Edit Partner" : "Add Partner"}</h2><p>{editingPartner ? "Update partner information." : "Add a business or sales partner."}</p></div><button type="button" aria-label="Close dialog" onClick={() => { setCreating(false); setEditingId(null); }}><Icon name="close" size={18} /></button></header>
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
            <div className={styles.formActions}><button type="button" className={styles.cancelButton} onClick={() => { setCreating(false); setEditingId(null); }}>Cancel</button><button type="submit" className="clients-add-button"><Icon name="check" size={15} /> {editingPartner ? "Save Changes" : "Save Partner"}</button></div>
          </form>
        </section>
      </div>}
    </main>
  );
}
