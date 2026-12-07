"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PARTNERS_STORAGE_KEY, SESSION_STORAGE_KEY } from "../auth/session";
import { THEME } from "../theme/theme";
import Sidebar, { Icon, type IconName } from "./_components/Sidebar";
import DashboardProfileMenu from "./_components/DashboardProfileMenu";
import DashboardSearch from "./_components/DashboardSearch";

const payments = [
  { client: "TechNova Solutions", plan: "Pro", amount: "$149.00", status: "Paid", date: "Nov 27, 2025", monthIndex: 10 },
  { client: "Digital Mind", plan: "Basic", amount: "$79.00", status: "Paid", date: "Oct 26, 2025", monthIndex: 9 },
  { client: "Alpha Corp", plan: "Enterprise", amount: "$299.00", status: "Paid", date: "Sep 25, 2025", monthIndex: 8 },
  { client: "NextGen Ltd", plan: "Pro", amount: "$149.00", status: "Paid", date: "Aug 24, 2025", monthIndex: 7 },
  { client: "Creative Studio", plan: "Basic", amount: "$79.00", status: "Paid", date: "Jul 23, 2025", monthIndex: 6 },
];

const monthlyRevenue = [
  { month: "Jan", revenue: 1500, previousYear: 1000 },
  { month: "Feb", revenue: 1600, previousYear: 1100 },
  { month: "Mar", revenue: 1700, previousYear: 1200 },
  { month: "Apr", revenue: 1800, previousYear: 1250 },
  { month: "May", revenue: 1900, previousYear: 1350 },
  { month: "Jun", revenue: 2000, previousYear: 1450 },
  { month: "Jul", revenue: 2100, previousYear: 1550 },
  { month: "Aug", revenue: 2200, previousYear: 1650 },
  { month: "Sep", revenue: 2300, previousYear: 1750 },
  { month: "Oct", revenue: 2400, previousYear: 1850 },
  { month: "Nov", revenue: 2500, previousYear: 1950 },
  { month: "Dec", revenue: 2780, previousYear: 2100 },
];

const planRevenue = [
  { name: "Basic", amount: 9120, barClass: "plan-bar-basic" },
  { name: "Pro", amount: 8910, barClass: "plan-bar-pro" },
  { name: "Enterprise", amount: 6750, barClass: "plan-bar-enterprise" },
];
const annualRevenue = monthlyRevenue.reduce((total, item) => total + item.revenue, 0);
const maxPlanRevenue = Math.max(...planRevenue.map((plan) => plan.amount));

const expiringLicenses = [
  { client: "Global Tech", plan: "Pro", expires: "3 days" },
  { client: "Creative Minds", plan: "Enterprise", expires: "7 days" },
  { client: "Web Solutions", plan: "Pro", expires: "10 days" },
  { client: "Digital Agency", plan: "Basic", expires: "12 days" },
];

const activityItems: { icon: IconName; title: string; detail: string; time: string; tone: string }[] = [
  { icon: "wallet", title: "Payment received from", detail: "TechNova Solutions", time: "2 minutes ago", tone: "success" },
  { icon: "users", title: "New client registered", detail: "Digital Mind", time: "12 minutes ago", tone: "forest" },
  { icon: "key", title: "License key generated for", detail: "Alpha Corp", time: "1 hour ago", tone: "olive" },
  { icon: "trend", title: "Subscription upgraded", detail: "NextGen Ltd (Basic → Pro)", time: "2 hours ago", tone: "brass" },
];

type PartnerRevenueRecord = {
  id: string;
  name: string;
  revenue: number;
};

function readPartnerRevenueRecords(value: unknown): PartnerRevenueRecord[] | null {
  if (!Array.isArray(value)) return null;
  const records: PartnerRevenueRecord[] = [];

  for (const entry of value) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      !("id" in entry) ||
      typeof entry.id !== "string" ||
      !("name" in entry) ||
      typeof entry.name !== "string" ||
      !("revenue" in entry) ||
      typeof entry.revenue !== "number" ||
      !Number.isFinite(entry.revenue) ||
      entry.revenue < 0
    ) {
      return null;
    }
    records.push({ id: entry.id, name: entry.name, revenue: entry.revenue });
  }

  return records;
}

const dashboardTheme = {
  background: THEME.gradients.page,
  color: THEME.colors.charcoal,
  fontFamily: THEME.typography.fontFamily,
  "--dash-page": THEME.gradients.page,
  "--dash-sidebar": THEME.gradients.primary,
  "--dash-card": THEME.components.card.background,
  "--dash-card-border": THEME.components.card.border,
  "--dash-card-shadow": THEME.components.card.boxShadow,
  "--dash-card-shadow-hover": THEME.shadows.cardHover,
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

function formatCurrency(amount: number) {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

function formatCompactCurrency(amount: number) {
  return amount >= 1000
    ? `$${(amount / 1000).toFixed(1)}K`
    : `$${Math.round(amount)}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [rangeMonths, setRangeMonths] = useState(12);
  const [planTooltip, setPlanTooltip] = useState<{ name: string; amount: string; x: number; y: number } | null>(null);
  const [partnerRevenueRecords, setPartnerRevenueRecords] = useState<PartnerRevenueRecord[]>([]);
  const [partnerRevenueError, setPartnerRevenueError] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
      setAuthorized(true);
      try {
        const savedPartners = window.localStorage.getItem(PARTNERS_STORAGE_KEY);
        if (savedPartners !== null) {
          const parsed: unknown = JSON.parse(savedPartners);
          const records = readPartnerRevenueRecords(parsed);
          if (!records) {
            throw new Error("Saved partner revenue data is invalid.");
          }
          setPartnerRevenueRecords(records);
        }
      } catch {
        setPartnerRevenueError("Partner revenue data could not be loaded.");
      }
    } catch {
      router.replace("/auth/login");
    }
  }, [router]);

  const selectedMonths = monthlyRevenue.slice(-rangeMonths);
  const totalRevenue = selectedMonths.reduce((total, item) => total + item.revenue, 0);
  const maxDisplayedPlanRevenue = (totalRevenue * maxPlanRevenue) / annualRevenue;
  const chartMaximum = Math.ceil(
    Math.max(...selectedMonths.flatMap((item) => [item.revenue, item.previousYear])) / 1000,
  ) * 1000;
  const chartPoints = selectedMonths.map((item, index) => {
    const x = 52 + (index * 608) / (selectedMonths.length - 1);
    return {
      x,
      revenueY: 184 - (item.revenue / chartMaximum) * 160,
      previousY: 184 - (item.previousYear / chartMaximum) * 160,
    };
  });
  const linePath = (value: "revenueY" | "previousY") =>
    chartPoints.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point[value]}`).join(" ");
  const revenueLine = linePath("revenueY");
  const previousLine = linePath("previousY");
  const firstPoint = chartPoints[0];
  const lastPoint = chartPoints[chartPoints.length - 1];
  const revenueArea = `${revenueLine} L${lastPoint.x} 184 L${firstPoint.x} 184Z`;
  const previousArea = `${previousLine} L${lastPoint.x} 184 L${firstPoint.x} 184Z`;
  const totalPartnerRevenue = partnerRevenueRecords.reduce((sum, partner) => sum + partner.revenue, 0);
  const topPartnerRevenue = [...partnerRevenueRecords]
    .sort((first, second) => second.revenue - first.revenue)
    .slice(0, 3);
  const topPartnerRevenueTotal = topPartnerRevenue.reduce((sum, partner) => sum + partner.revenue, 0);
  const maxTopPartnerRevenue = Math.max(1, ...topPartnerRevenue.map((partner) => partner.revenue));
  const firstVisibleMonth = 12 - rangeMonths;
  const visiblePayments = payments
    .filter((payment) => payment.monthIndex >= firstVisibleMonth)
    .filter((payment) => payment.client.toLowerCase().includes(paymentSearch.trim().toLowerCase()));

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  if (!authorized) {
    return (
      <main
        className="dashboard-loading"
        style={{
          background: THEME.gradients.page,
          color: THEME.colors.deepForest,
          fontFamily: THEME.typography.fontFamily,
        }}
      >
        Loading dashboard...
      </main>
    );
  }

  return (
    <main className="dashboard-app" style={dashboardTheme}>
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}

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

        <div className="dashboard-content">
          <div className="dashboard-title-row">
            <div>
              <h1>Dashboard</h1>
              <p>Welcome back, CEO! Here&apos;s what&apos;s happening with your business today.</p>
            </div>
            <label className="date-filter">
              <Icon name="calendar" size={16} />
              <select
                aria-label="Filter dashboard by date range"
                value={rangeMonths}
                onChange={(event) => setRangeMonths(Number(event.target.value))}
              >
                <option value={3}>Last 3 Months</option>
                <option value={6}>Last 6 Months</option>
                <option value={12}>Last 12 Months</option>
              </select>
              <span>⌄</span>
            </label>
          </div>

          <section className="metric-grid dashboard-metric-grid" aria-label="Business summary">
            <article className="metric-card">
              <span className="metric-icon success"><Icon name="wallet" size={19} /></span>
              <div><p>Total Revenue</p><strong>{formatCurrency(totalRevenue)}</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon forest"><Icon name="users" size={19} /></span>
              <div><p>Active Clients</p><strong>247</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon warning"><Icon name="receipt" size={19} /></span>
              <div><p>Pending Payments</p><strong>$3,240</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon olive"><Icon name="key" size={19} /></span>
              <div><p>Active License Keys</p><strong>892</strong></div>
            </article>
            <article className="metric-card">
              <span className="metric-icon success"><Icon name="chart" size={19} /></span>
              <div><p>Partner Revenue</p><strong>{partnerRevenueError ? "Unavailable" : formatCurrency(totalPartnerRevenue)}</strong></div>
            </article>
          </section>

          <section className="chart-grid">
            <article className="dashboard-card revenue-card">
              <div className="section-heading">
                <h2><Icon name="chart" size={17} /> Monthly Revenue Trend</h2>
                <div className="chart-legend"><span><i className="legend-dot revenue-dot" />Revenue</span><span><i className="legend-dot previous-dot" />Last Year</span></div>
              </div>
              <div className="revenue-chart">
                <svg viewBox="0 0 680 220" role="img" aria-label={`Revenue trend for the last ${rangeMonths} months`}>
                  <g className="chart-grid-lines">
                    {[0, 1, 2, 3, 4].map((step) => <line key={step} x1="52" y1={24 + step * 40} x2="660" y2={24 + step * 40} />)}
                    <line className="chart-y-axis" x1="52" y1="24" x2="52" y2="184" />
                  </g>
                  <g className="chart-y-labels">
                    {[0, 1, 2, 3, 4].map((step) => {
                      const value = (chartMaximum * (4 - step)) / 4;
                      const label = value === 0
                        ? "0"
                        : value >= 1000
                          ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}K`
                          : String(Math.round(value));
                      return <text key={step} x="4" y={28 + step * 40}>{label}</text>;
                    })}
                  </g>
                  <path className="chart-last-year-area" d={previousArea} />
                  <path className="chart-last-year-line" d={previousLine} />
                  <path className="chart-revenue-area" d={revenueArea} />
                  <path className="chart-revenue-line" d={revenueLine} />
                  {chartPoints.map((point, index) => <circle className="chart-point" key={selectedMonths[index].month} cx={point.x} cy={point.revenueY} r="4" />)}
                  <g className="chart-x-labels">
                    {selectedMonths.map((item, index) => <text key={item.month} x={chartPoints[index].x} y="207" textAnchor="middle">{item.month}</text>)}
                  </g>
                </svg>
              </div>
            </article>

            <article className="dashboard-card distribution-card">
              <div className="section-heading">
                <h2><Icon name="chart" size={16} /> Plan-wise Revenue Distribution</h2>
                <span className="distribution-total">{formatCurrency(totalRevenue)} total</span>
              </div>
              <div className="plan-bar-chart" role="group" aria-label="Revenue by subscription plan in US dollars">
                <div className="plan-chart-axis" aria-hidden="true">
                  {[1, 0.75, 0.5, 0.25, 0].map((fraction, index, ticks) => (
                    <span
                      className={`plan-axis-tick${index === 0 ? " top" : index === ticks.length - 1 ? " bottom" : ""}`}
                      key={fraction}
                      style={{ top: `${(1 - fraction) * 100}%` }}
                    >
                      {formatCompactCurrency(maxDisplayedPlanRevenue * fraction)}
                    </span>
                  ))}
                  <span className="plan-axis-line" />
                </div>
                <div className="plan-bar-data">
                  <div className="plan-bar-plot">
                    {planRevenue.map((plan) => {
                      const amount = (totalRevenue * plan.amount) / annualRevenue;
                      const share = (plan.amount / annualRevenue) * 100;
                      return (
                        <div
                          className="plan-bar-column"
                          key={plan.name}
                          role="group"
                          aria-label={`${plan.name}: ${formatCurrency(amount)}, ${share.toFixed(1)}%`}
                          onMouseMove={(event) => {
                            const tooltipWidth = 150;
                            setPlanTooltip({
                              name: plan.name,
                              amount: formatCurrency(amount),
                              x: Math.max(8, Math.min(event.clientX + 14, window.innerWidth - tooltipWidth - 8)),
                              y: Math.max(8, event.clientY - 42),
                            });
                          }}
                          onMouseLeave={() => setPlanTooltip(null)}
                        >
                          <div
                            className={`plan-bar-3d ${plan.barClass}`}
                            style={{ height: `${(plan.amount / maxPlanRevenue) * 100}%` }}
                          >
                            <span className="plan-bar-value">{formatCurrency(amount)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="plan-bar-labels">
                    {planRevenue.map((plan) => (
                      <div className="plan-bar-caption" key={plan.name}>
                        <span className="plan-bar-name">{plan.name}</span>
                        <small className="plan-bar-share">
                          {((plan.amount / annualRevenue) * 100).toFixed(1)}%
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
                {planTooltip && (
                  <div
                    className="plan-bar-tooltip"
                    role="tooltip"
                    style={{ left: planTooltip.x, top: planTooltip.y }}
                  >
                    <strong>{planTooltip.name}</strong>
                    <span>{planTooltip.amount}</span>
                  </div>
                )}
              </div>
            </article>
          </section>

          <section className="dashboard-card partner-revenue-card" aria-labelledby="top-partners-heading">
            <div className="partner-revenue-heading">
              <div>
                <h2 id="top-partners-heading"><Icon name="chart" size={17} /> Top Partners by Revenue</h2>
                <p>Top three partners ranked by revenue generated.</p>
              </div>
              <div className="partner-revenue-heading-actions">
                {!partnerRevenueError && <strong>{formatCurrency(topPartnerRevenueTotal)}</strong>}
                <Link href="/dashboard/partners">View Partners <Icon name="arrow" size={13} /></Link>
              </div>
            </div>
            {partnerRevenueError ? (
              <p className="partner-revenue-empty" role="alert">{partnerRevenueError}</p>
            ) : topPartnerRevenue.length > 0 ? (
              <div className="partner-revenue-groups" role="group" aria-label="Top three partners by revenue">
                {topPartnerRevenue.map((partner, index) => (
                  <article className="partner-revenue-group" key={partner.id} aria-label={`${index + 1}. ${partner.name}: ${formatCurrency(partner.revenue)}`}>
                    <div className="partner-revenue-label">
                      <span><i>{index + 1}</i><strong>{partner.name}</strong></span>
                      <strong>{formatCurrency(partner.revenue)}</strong>
                    </div>
                    <div className="partner-revenue-track"><span style={{ width: `${(partner.revenue / maxTopPartnerRevenue) * 100}%` }} /></div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="partner-revenue-empty">No partner revenue data yet. Add partners to see the rankings.</p>
            )}
          </section>

          <section className="table-grid">
            <article className="dashboard-card table-card">
              <div className="section-heading">
                <h2><Icon name="receipt" size={17} /> Recent Subscription Payments</h2>
                <Link href="/dashboard/invoices">View All <Icon name="arrow" size={13} /></Link>
              </div>
              <label className="dashboard-search dashboard-table-search">
                <Icon name="search" size={15} />
                <input
                  aria-label="Filter recent payments"
                  placeholder="Search payments..."
                  value={paymentSearch}
                  onChange={(event) => setPaymentSearch(event.target.value)}
                />
              </label>
              <div className="table-scroll">
                <table id="payments">
                  <thead><tr><th>Client Name</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>{visiblePayments.map((payment) => (
                    <tr key={payment.client}><td>{payment.client}</td><td>{payment.plan}</td><td>{payment.amount}</td><td><span className="status-paid">{payment.status}</span></td><td>{payment.date}</td></tr>
                  ))}</tbody>
                </table>
                {visiblePayments.length === 0 && <p className="empty-search">No payments match your search.</p>}
              </div>
            </article>

            <article className="dashboard-card table-card license-card">
              <div className="section-heading">
                <h2><Icon name="clock" size={17} /> License Expiring Soon</h2>
                <Link href="/dashboard/license-keys">View All <Icon name="arrow" size={13} /></Link>
              </div>
              <div className="table-scroll">
                <table id="licenses">
                  <thead><tr><th>Client Name</th><th>Plan</th><th>Expires In</th></tr></thead>
                  <tbody>{expiringLicenses.map((license) => (
                    <tr key={license.client}><td><span className="table-client-icon"><Icon name="receipt" size={12} /></span>{license.client}</td><td>{license.plan}</td><td><span className="expiry-badge">{license.expires}</span></td></tr>
                  ))}</tbody>
                </table>
              </div>
            </article>
          </section>

          <section className="dashboard-card activity-card">
            <div className="section-heading">
              <h2><Icon name="trend" size={17} /> Recent Activity</h2>
              <Link href="/dashboard/transactions">View All <Icon name="arrow" size={13} /></Link>
            </div>
            <div className="activity-list" id="activity">
              {activityItems.map((activity) => (
                <article className="activity-item" key={activity.title}>
                  <span className={`activity-icon ${activity.tone}`}><Icon name={activity.icon} size={17} /></span>
                  <span className="activity-copy"><small>{activity.title}</small><strong>{activity.detail}</strong><em>{activity.time}</em></span>
                </article>
              ))}
            </div>
          </section>

          <footer className="dashboard-footer">© {new Date().getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>
    </main>
  );
}
