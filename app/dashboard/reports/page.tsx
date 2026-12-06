"use client";

import { startTransition, useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  LogOut,
  Menu,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  CLIENTS_STORAGE_KEY,
  INVOICES_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
} from "../../auth/session";
import { THEME } from "../../theme/theme";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import styles from "./reports.module.css";

type TransactionType = "Income" | "Expense";
type Period = "This Month" | "Last Month" | "This Quarter" | "This Year" | "Custom";

type Transaction = {
  id: string;
  date: string;
  description: string;
  category: string;
  client: string;
  type: TransactionType;
  amount: number;
};

type Invoice = {
  client: string;
  plan: string;
  invoiceDate: string;
  amount: number;
  amountPaid: number;
};

type Client = {
  company: string;
  expiryDate: string;
};

type DateRange = {
  from: Date;
  to: Date;
};

type TrendPoint = {
  label: string;
  income: number;
  expense: number;
};

const periods: Period[] = ["This Month", "Last Month", "This Quarter", "This Year", "Custom"];
const demoClients = ["TechNova Solutions", "Digital Mind", "Creative Studio", "NextGen Ltd", "BizBoard"];
const demoPlans = ["Basic", "Pro", "Enterprise", "Basic", "Pro"];
const demoRevenueTotals = [32000, 35000, 37000, 38500, 40000, 41500, 42000];
const demoRecurringShares = [0.56, 0.57, 0.58, 0.58, 0.58, 0.58, 0.59];
const demoExpenseCategories = [
  { name: "Server Cost", amount: 3250 },
  { name: "Marketing", amount: 2100 },
  { name: "Salaries", amount: 2000 },
  { name: "Software Tools", amount: 1200 },
  { name: "Office Supplies", amount: 550 },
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

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const trendGridY = [25, 64, 103, 142, 181];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readTransactions(value: unknown): Transaction[] | null {
  if (!Array.isArray(value)) return null;
  const parsed: Transaction[] = [];
  for (const entry of value) {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.date !== "string" ||
      typeof entry.description !== "string" ||
      typeof entry.category !== "string" ||
      typeof entry.client !== "string" ||
      (entry.type !== "Income" && entry.type !== "Expense") ||
      typeof entry.amount !== "number" ||
      !Number.isFinite(entry.amount)
    ) return null;

    parsed.push({
      id: entry.id,
      date: entry.date,
      description: entry.description,
      category: entry.category,
      client: entry.client,
      type: entry.type,
      amount: entry.amount,
    });
  }
  return parsed;
}

function readInvoices(value: unknown): Invoice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.client !== "string" ||
      typeof entry.plan !== "string" ||
      typeof entry.invoiceDate !== "string" ||
      typeof entry.amount !== "number" ||
      !Number.isFinite(entry.amount)
    ) return [];
    return [{
      client: entry.client,
      plan: entry.plan,
      invoiceDate: entry.invoiceDate,
      amount: entry.amount,
      amountPaid: typeof entry.amountPaid === "number" && Number.isFinite(entry.amountPaid)
        ? Math.max(0, entry.amountPaid)
        : entry.status === "Paid" ? entry.amount : 0,
    }];
  });
}

function readClients(value: unknown): Client[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) =>
    isRecord(entry) && typeof entry.company === "string" && typeof entry.expiryDate === "string"
      ? [{ company: entry.company, expiryDate: entry.expiryDate }]
      : [],
  );
}

function dateToISO(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildDemoTransactions(reference: Date): Transaction[] {
  const records: Transaction[] = [];
  const proportions = [0.298, 0.233, 0.181, 0.164, 0.124];

  for (let monthIndex = 0; monthIndex < 7; monthIndex += 1) {
    const offset = 6 - monthIndex;
    const monthStart = new Date(reference.getFullYear(), reference.getMonth() - offset, 1);
    const monthTotal = demoRevenueTotals[monthIndex];
    const recurringTotal = monthTotal * demoRecurringShares[monthIndex];

    demoClients.forEach((client, clientIndex) => {
      const amount = Math.round(monthTotal * proportions[clientIndex]);
      const recurringAmount = Math.round(recurringTotal * proportions[clientIndex]);
      const date = dateToISO(new Date(monthStart.getFullYear(), monthStart.getMonth(), Math.min(clientIndex + 3, 25)));
      const plan = demoPlans[clientIndex];

      records.push({
        id: `demo-income-${monthIndex}-${clientIndex}`,
        date,
        description: `${plan} plan subscription`,
        category: plan,
        client,
        type: "Income",
        amount: recurringAmount,
      });
      if (amount > recurringAmount) {
        records.push({
          id: `demo-sale-${monthIndex}-${clientIndex}`,
          date,
          description: "Additional license sale",
          category: plan,
          client,
          type: "Income",
          amount: amount - recurringAmount,
        });
      }
    });

    const expenseScale = monthTotal / demoRevenueTotals[6];
    demoExpenseCategories.forEach((category, categoryIndex) => {
      records.push({
        id: `demo-expense-${monthIndex}-${categoryIndex}`,
        date: dateToISO(new Date(monthStart.getFullYear(), monthStart.getMonth(), Math.min(categoryIndex + 5, 27))),
        description: category.name,
        category: category.name,
        client: "",
        type: "Expense",
        amount: Math.round(category.amount * expenseScale),
      });
    });
  }
  return records;
}

function buildDemoTransactionsForRange(range: DateRange): Transaction[] {
  const records = buildDemoTransactions(range.to);
  const start = new Date(range.from.getFullYear(), range.from.getMonth(), range.from.getDate());
  const end = new Date(range.to.getFullYear(), range.to.getMonth(), range.to.getDate());
  const duration = Math.max(0, end.getTime() - start.getTime());

  return records.map((transaction, index) => ({
    ...transaction,
    date: dateToISO(new Date(start.getTime() + (duration * index) / Math.max(records.length - 1, 1))),
  }));
}

function getRange(period: Period, customFrom: string, customTo: string, today: Date): DateRange {
  if (period === "Custom") {
    const from = customFrom ? new Date(`${customFrom}T00:00:00`) : new Date(today.getFullYear(), today.getMonth(), 1);
    const to = customTo ? new Date(`${customTo}T23:59:59`) : today;
    return from <= to ? { from, to } : { from: to, to: from };
  }
  if (period === "Last Month") {
    return {
      from: new Date(today.getFullYear(), today.getMonth() - 1, 1),
      to: new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59),
    };
  }
  if (period === "This Quarter") {
    const quarterStart = Math.floor(today.getMonth() / 3) * 3;
    return {
      from: new Date(today.getFullYear(), quarterStart, 1),
      to: new Date(today.getFullYear(), quarterStart + 3, 0, 23, 59, 59),
    };
  }
  if (period === "This Year") {
    return {
      from: new Date(today.getFullYear(), 0, 1),
      to: new Date(today.getFullYear(), 11, 31, 23, 59, 59),
    };
  }
  return {
    from: new Date(today.getFullYear(), today.getMonth(), 1),
    to: new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59),
  };
}

function inRange(dateValue: string, range: DateRange) {
  const date = new Date(`${dateValue}T00:00:00`);
  return !Number.isNaN(date.getTime()) && date >= range.from && date <= range.to;
}

function formatCurrency(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: compact ? 0 : 2,
    notation: compact ? "compact" : "standard",
  }).format(value);
}

function inferPlan(value: string) {
  const text = value.toLowerCase();
  if (text.includes("enterprise")) return "Enterprise";
  if (text.includes("pro") || text.includes("premium")) return "Pro";
  if (text.includes("basic")) return "Basic";
  return "Other";
}

function isRecurring(transaction: Transaction) {
  return /subscription|renewal|plan/i.test(`${transaction.description} ${transaction.category}`);
}

function getMonthlyTrend(transactions: Transaction[], today: Date): TrendPoint[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = new Date(today.getFullYear(), index, 1);
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
    const monthly = transactions.filter((transaction) => transaction.date.startsWith(prefix));
    return {
      label: monthNames[month.getMonth()],
      income: monthly.filter((transaction) => transaction.type === "Income").reduce((sum, item) => sum + item.amount, 0),
      expense: monthly.filter((transaction) => transaction.type === "Expense").reduce((sum, item) => sum + item.amount, 0),
    };
  });
}

function chartBars(values: number[], max: number, offset: number) {
  const left = 54;
  const right = 688;
  const bottom = 181;
  const top = 25;
  const width = 14;
  const depth = 3;
  return values.map((value, index) => ({
    x: left + (index * (right - left)) / Math.max(values.length - 1, 1) + offset - width / 2,
    y: bottom - (Math.max(value, 0) / Math.max(max, 1)) * (bottom - top),
    height: (Math.max(value, 0) / Math.max(max, 1)) * (bottom - top),
    width,
    depth,
    bottom,
  }));
}

function piePath(startAngle: number, endAngle: number) {
  const radius = 96;
  const center = 100;
  const start = ((startAngle - 90) * Math.PI) / 180;
  const end = ((endAngle - 90) * Math.PI) / 180;
  const startX = center + radius * Math.cos(start);
  const startY = center + radius * Math.sin(start);
  const endX = center + radius * Math.cos(end);
  const endY = center + radius * Math.sin(end);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M${center},${center} L${startX},${startY} A${radius},${radius} 0 ${largeArc} 1 ${endX},${endY} Z`;
}

function csvEscape(value: string | number) {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function ReportsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const [period, setPeriod] = useState<Period>("This Month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [trendHover, setTrendHover] = useState<{ series: "Income" | "Expense"; index?: number } | null>(null);
  const [today, setToday] = useState(() => new Date(0));

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SESSION_STORAGE_KEY) !== "true") {
        router.replace("/auth/login");
        return;
      }
    } catch {
      router.replace("/auth/login");
      return;
    }

    let nextTransactions: Transaction[] = [];
    let nextInvoices: Invoice[] = [];
    let nextClients: Client[] = [];
    let nextDemoMode = false;
    let nextError = "";
    const now = new Date();
    try {
      const savedTransactions = window.localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
      if (savedTransactions === null) {
        nextDemoMode = true;
        nextTransactions = buildDemoTransactions(now);
      } else {
        const parsed: unknown = JSON.parse(savedTransactions);
        const valid = readTransactions(parsed);
        if (!valid) throw new Error("Saved transactions are invalid.");
        const trendStart = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        const hasRecentActivity = valid.some((transaction) => {
          const date = new Date(`${transaction.date}T00:00:00`);
          return !Number.isNaN(date.getTime()) && date >= trendStart && date <= now;
        });
        if (hasRecentActivity) {
          nextTransactions = valid;
        } else {
          nextDemoMode = true;
          nextTransactions = buildDemoTransactions(now);
        }
      }

      const savedInvoices = window.localStorage.getItem(INVOICES_STORAGE_KEY);
      if (savedInvoices) nextInvoices = readInvoices(JSON.parse(savedInvoices));
      const savedClients = window.localStorage.getItem(CLIENTS_STORAGE_KEY);
      if (savedClients) nextClients = readClients(JSON.parse(savedClients));
    } catch {
      nextError = "Some saved data could not be read. Showing sample report data instead.";
      nextDemoMode = true;
      nextTransactions = buildDemoTransactions(now);
    }
    startTransition(() => {
      setAuthorized(true);
      setToday(now);
      setTransactions(nextTransactions);
      setInvoices(nextInvoices);
      setClients(nextClients);
      setDemoMode(nextDemoMode);
      setError(nextError);
      setLoaded(true);
    });
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const range = useMemo(() => getRange(period, customFrom, customTo, today), [period, customFrom, customTo, today]);

  const periodTransactions = useMemo(
    () => transactions.filter((transaction) => inRange(transaction.date, range)),
    [transactions, range],
  );
  const income = useMemo(
    () => periodTransactions.filter((transaction) => transaction.type === "Income"),
    [periodTransactions],
  );
  const expenses = useMemo(
    () => periodTransactions.filter((transaction) => transaction.type === "Expense"),
    [periodTransactions],
  );
  const graphSampleMode = !income.some((transaction) => transaction.amount > 0)
    || !expenses.some((transaction) => transaction.amount > 0);
  const graphTransactions = useMemo(
    () => graphSampleMode ? buildDemoTransactionsForRange(range) : periodTransactions,
    [graphSampleMode, periodTransactions, range],
  );
  const graphIncome = useMemo(
    () => graphTransactions.filter((transaction) => transaction.type === "Income"),
    [graphTransactions],
  );
  const graphExpenses = useMemo(
    () => graphTransactions.filter((transaction) => transaction.type === "Expense"),
    [graphTransactions],
  );
  const recurringRevenue = income.filter(isRecurring).reduce((sum, transaction) => sum + transaction.amount, 0);
  const revenue = income.reduce((sum, transaction) => sum + transaction.amount, 0);
  const uniqueClients = new Set(income.map((transaction) => transaction.client).filter(Boolean));
  const clientCount = demoMode ? 40 : Math.max(uniqueClients.size, clients.length);
  const averageRevenue = clientCount ? recurringRevenue / clientCount : 0;

  const monthlyTrend = useMemo(() => getMonthlyTrend(transactions, today), [transactions, today]);
  const maxTrendValue = Math.max(1, ...monthlyTrend.flatMap((point) => [point.income, point.expense]));
  const incomeBars = chartBars(monthlyTrend.map((point) => point.income), maxTrendValue, -8);
  const expenseBars = chartBars(monthlyTrend.map((point) => point.expense), maxTrendValue, 8);
  const monthXPositions = monthlyTrend.map((_, index) => 54 + (index * (688 - 54)) / (monthlyTrend.length - 1));

  const topClients = useMemo(() => {
    const totals = new Map<string, number>();
    income.forEach((transaction) => {
      if (transaction.client) totals.set(transaction.client, (totals.get(transaction.client) ?? 0) + transaction.amount);
    });
    return Array.from(totals, ([client, amount]) => ({ client, amount }))
      .sort((first, second) => second.amount - first.amount)
      .filter((item) => item.client.toLowerCase().includes(search.trim().toLowerCase()))
      .slice(0, 5);
  }, [income, search]);
  const graphTopClients = useMemo(() => {
    const totals = new Map<string, number>();
    graphIncome.forEach((transaction) => {
      if (transaction.client) totals.set(transaction.client, (totals.get(transaction.client) ?? 0) + transaction.amount);
    });
    return Array.from(totals, ([client, amount]) => ({ client, amount }))
      .sort((first, second) => second.amount - first.amount)
      .filter((item) => item.client.toLowerCase().includes(search.trim().toLowerCase()))
      .slice(0, 5);
  }, [graphIncome, search]);
  const maxGraphClientRevenue = Math.max(1, ...graphTopClients.map((item) => item.amount));

  const invoicePlans = useMemo(() => {
    const grouped = new Map<string, number>();
    invoices.filter((invoice) => inRange(invoice.invoiceDate, range)).forEach((invoice) => {
      const amount = invoice.amountPaid || invoice.amount;
      grouped.set(invoice.plan || "Other", (grouped.get(invoice.plan || "Other") ?? 0) + amount);
    });
    return grouped;
  }, [invoices, range]);
  const planBreakdown = useMemo(() => {
    const hasInvoicePlanRevenue = Array.from(invoicePlans.values()).some((amount) => amount > 0);
    const grouped = hasInvoicePlanRevenue ? new Map(invoicePlans) : new Map<string, number>();
    if (!hasInvoicePlanRevenue) {
      graphIncome.forEach((transaction) => {
        const plan = inferPlan(`${transaction.category} ${transaction.description}`);
        grouped.set(plan, (grouped.get(plan) ?? 0) + transaction.amount);
      });
    }
    const palette = [THEME.colors.success, THEME.colors.deepForest, THEME.colors.warmBrass, THEME.colors.mutedOlive];
    return Array.from(grouped, ([plan, amount], index) => ({ plan, amount, color: palette[index % palette.length] }))
      .sort((first, second) => second.amount - first.amount);
  }, [graphIncome, invoicePlans]);
  const totalPlanRevenue = planBreakdown.reduce((sum, item) => sum + item.amount, 0);

  const expenseBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    expenses.forEach((transaction) => {
      const category = transaction.category || "Other";
      totals.set(category, (totals.get(category) ?? 0) + transaction.amount);
    });
    return Array.from(totals, ([category, amount]) => ({ category, amount }))
      .sort((first, second) => second.amount - first.amount)
      .slice(0, 5);
  }, [expenses]);
  const graphExpenseBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    graphExpenses.forEach((transaction) => {
      const category = transaction.category || "Other";
      totals.set(category, (totals.get(category) ?? 0) + transaction.amount);
    });
    return Array.from(totals, ([category, amount]) => ({ category, amount }))
      .sort((first, second) => second.amount - first.amount)
      .slice(0, 5);
  }, [graphExpenses]);
  const graphTotalExpenses = graphExpenses.reduce((sum, transaction) => sum + transaction.amount, 0);
  const totalExpenses = expenses.reduce((sum, transaction) => sum + transaction.amount, 0);
  const churnRate = demoMode
    ? "2.8%"
    : clients.length
      ? `${((clients.filter((client) => client.expiryDate < dateToISO(today)).length / clients.length) * 100).toFixed(1)}%`
      : "—";

  function signOut() {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    router.replace("/auth/login");
  }

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["Report", "Reports & Analytics"],
      ["Period", period],
      ["From", dateToISO(range.from)],
      ["To", dateToISO(range.to)],
      [],
      ["Metric", "Value"],
      ["Monthly recurring revenue", recurringRevenue],
      ["Client churn rate", churnRate],
      ["Average revenue per client", averageRevenue],
      ["Revenue", revenue],
      ["Expenses", totalExpenses],
      ["Profit", revenue - totalExpenses],
      [],
      ["Top client", "Revenue"],
      ...topClients.map((item) => [item.client, item.amount]),
      [],
      ["Expense category", "Amount"],
      ...expenseBreakdown.map((item) => [item.category, item.amount]),
    ];
    const content = rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `zakhira-report-${dateToISO(today)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast("CSV report downloaded.");
  }

  function exportPdf() {
    setToast("Choose “Save as PDF” in the print dialog.");
    window.setTimeout(() => window.print(), 150);
  }

  if (!authorized || !loaded) {
    return (
      <main className="dashboard-loading" style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}>
        Loading reports...
      </main>
    );
  }

  const pieSlices = planBreakdown.map((item, index) => {
      const percentage = totalPlanRevenue ? (item.amount / totalPlanRevenue) * 100 : 0;
      const start = planBreakdown.slice(0, index).reduce(
        (sum, preceding) => sum + (totalPlanRevenue ? (preceding.amount / totalPlanRevenue) * 360 : 0),
        0,
      );
      const slice = { ...item, percentage, start, end: start + percentage * 3.6 };
      return slice;
  });

  return (
    <main className="dashboard-app" style={themeStyle}>
      {toast && <div className={styles.toast} role="status">{toast}</div>}
      {sidebarOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <section className="dashboard-workspace">
        <header className="dashboard-header">
          <button className="dashboard-header-menu" type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}>
            <Menu size={19} />
          </button>
          <DashboardSearch />
          <div className="dashboard-header-actions">
            <button className="dashboard-header-logout" type="button" onClick={signOut}>
              <LogOut size={15} aria-hidden="true" /><span>Logout</span>
            </button>
            <DashboardProfileMenu />
          </div>
        </header>

        <div className={`dashboard-content ${styles.content}`}>
          <div className={styles.pageHeading}>
            <div>
              <h1>Reports &amp; Analytics</h1>
              <p>Business insights and performance</p>
            </div>
            <div className={styles.headingActions}>
              <label className={styles.periodSelect}>
                <CalendarDays size={15} aria-hidden="true" />
                <select aria-label="Select report period" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
                  {periods.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
              <button className={styles.exportButton} type="button" onClick={exportPdf}><FileText size={15} /> Export PDF</button>
              <button className={styles.exportButton} type="button" onClick={exportCsv}><Download size={15} /> Export CSV</button>
            </div>
          </div>

          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          <div className={styles.periodRow} aria-label="Date range filters">
            <div className={styles.periodButtons}>
              {periods.map((item) => (
                <button className={period === item ? styles.activePeriod : ""} key={item} type="button" onClick={() => setPeriod(item)}>
                  {item === "Custom" && <CalendarDays size={13} aria-hidden="true" />}{item}
                </button>
              ))}
            </div>
            {period === "Custom" && (
              <div className={styles.customDates}>
                <input aria-label="Start date" type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
                <span>to</span>
                <input aria-label="End date" type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
              </div>
            )}
            <label className={styles.localSearch}>
              <Search size={15} aria-hidden="true" />
              <input
                aria-label="Filter top clients"
                placeholder="Search clients..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <section className={styles.metricGrid} aria-label="Key analytics">
            <article className={`${styles.metricCard} ${styles.revenueMetric}`}>
              <span className={`${styles.metricIcon} ${styles.moneyIcon}`}><Wallet size={19} aria-hidden="true" /></span>
              <div className={styles.metricCopy}>
                <p>Monthly Recurring Revenue (MRR)</p>
                <strong>{formatCurrency(recurringRevenue || 0, true)}</strong>
              </div>
              <div className={styles.sparkBars} aria-hidden="true">
                {[30, 43, 36, 57, 48, 69, 62, 79, 74, 95].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
              </div>
            </article>
            <article className={`${styles.metricCard} ${styles.churnMetric}`}>
              <span className={`${styles.metricIcon} ${styles.clientIcon}`}><Users size={19} aria-hidden="true" /></span>
              <div className={styles.metricCopy}>
                <p>Client Churn Rate</p>
                <strong>{churnRate}</strong>
              </div>
              <svg className={styles.sparkLine} viewBox="0 0 124 48" aria-hidden="true">
                <path d="M2 32 C12 30 12 15 23 18 S34 34 44 24 S57 7 67 15 S80 38 90 23 S104 13 112 19 S119 9 123 12" />
              </svg>
            </article>
            <article className={`${styles.metricCard} ${styles.averageMetric}`}>
              <span className={`${styles.metricIcon} ${styles.averageIcon}`}><TrendingUp size={19} aria-hidden="true" /></span>
              <div className={styles.metricCopy}>
                <p>Average Revenue Per Client</p>
                <strong>{formatCurrency(averageRevenue, true)}</strong>
              </div>
              <div className={`${styles.sparkBars} ${styles.brassBars}`} aria-hidden="true">
                {[25, 34, 47, 42, 57, 66, 61, 76, 82, 96].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
              </div>
            </article>
          </section>

          <section className={styles.chartGrid}>
            <article className={`${styles.panel} ${styles.revenuePanel}`}>
              <header className={styles.panelHeading}>
                <h2><Activity size={15} aria-hidden="true" /> Revenue Trend Over Time</h2>
                <div className={styles.legend}>
                  <span><i className={styles.incomeDot} />Income</span>
                  <span><i className={styles.expenseDot} />Expense</span>
                </div>
              </header>
              <div className={styles.lineChart}>
                {trendHover && (
                  <div
                    className={`${styles.chartTooltip} ${trendHover.series === "Income" ? styles.incomeTooltip : styles.expenseTooltip}`}
                    role="status"
                  >
                    <strong>{trendHover.series}</strong>
                    {trendHover.index !== undefined && (
                      <span>
                        {monthlyTrend[trendHover.index].label}:{" "}
                        {formatCurrency(
                          trendHover.series === "Income"
                            ? monthlyTrend[trendHover.index].income
                            : monthlyTrend[trendHover.index].expense,
                        )}
                      </span>
                    )}
                  </div>
                )}
                <svg
                  viewBox="0 0 710 225"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Monthly income and expense bar chart from January through December"
                  onMouseLeave={() => setTrendHover(null)}
                >
                  {trendGridY.map((y) => <line className={styles.gridLine} key={y} x1="54" x2="688" y1={y} y2={y} />)}
                  {trendGridY.map((y, index) => {
                    const fraction = 1 - index / (trendGridY.length - 1);
                    return (
                      <text className={styles.axisLabel} key={y} x="4" y={y + 4}>
                        {formatCurrency(maxTrendValue * fraction, true).replace("$", "")}
                      </text>
                    );
                  })}
                  {incomeBars.map((bar, index) => bar.height > 0 ? (
                    <g
                      className={styles.incomeBar}
                      key={`income-${index}`}
                      onMouseEnter={() => setTrendHover({ series: "Income", index })}
                    >
                      <path className={styles.incomeBarSide} d={`M${bar.x + bar.width},${bar.y} L${bar.x + bar.width + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width + bar.depth},${bar.bottom - bar.depth} L${bar.x + bar.width},${bar.bottom} Z`} />
                      <path className={styles.incomeBarTop} d={`M${bar.x},${bar.y} L${bar.x + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width},${bar.y} Z`} />
                      <rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx="2" />
                      <title>Income — {monthlyTrend[index].label}: {formatCurrency(monthlyTrend[index].income)}</title>
                    </g>
                  ) : null)}
                  {expenseBars.map((bar, index) => bar.height > 0 ? (
                    <g
                      className={styles.expenseBar}
                      key={`expense-${index}`}
                      onMouseEnter={() => setTrendHover({ series: "Expense", index })}
                    >
                      <path className={styles.expenseBarSide} d={`M${bar.x + bar.width},${bar.y} L${bar.x + bar.width + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width + bar.depth},${bar.bottom - bar.depth} L${bar.x + bar.width},${bar.bottom} Z`} />
                      <path className={styles.expenseBarTop} d={`M${bar.x},${bar.y} L${bar.x + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width + bar.depth},${bar.y - bar.depth} L${bar.x + bar.width},${bar.y} Z`} />
                      <rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx="2" />
                      <title>Expense — {monthlyTrend[index].label}: {formatCurrency(monthlyTrend[index].expense)}</title>
                    </g>
                  ) : null)}
                  {monthlyTrend.map((point, index) => <text className={styles.axisLabel} key={point.label} x={monthXPositions[index]} y="211" textAnchor="middle">{point.label}</text>)}
                </svg>
              </div>
            </article>

            <article className={`${styles.panel} ${styles.planPanel}`}>
              <header className={styles.panelHeading}><h2><span className={styles.pieMark}>◕</span> Revenue by Plan</h2></header>
              <div className={styles.planContent}>
                <div className={styles.pieWrap}>
                  <svg viewBox="0 0 200 200" role="img" aria-label="Revenue share by subscription plan">
                    {pieSlices.map((slice) => (
                      <g key={slice.plan}>
                        <path d={piePath(slice.start, slice.end)} fill={slice.color} stroke={THEME.colors.white} strokeWidth="1.5">
                          <title>{slice.plan}: {formatCurrency(slice.amount)} ({slice.percentage.toFixed(1)}%)</title>
                        </path>
                        {slice.percentage >= 9 && (() => {
                          const middle = ((slice.start + slice.end) / 2 - 90) * Math.PI / 180;
                          return <text className={styles.pieLabel} x={100 + Math.cos(middle) * 62} y={104 + Math.sin(middle) * 62}>{Math.round(slice.percentage)}%</text>;
                        })()}
                      </g>
                    ))}
                    {!pieSlices.length && <circle cx="100" cy="100" r="96" fill={THEME.colors.border} />}
                  </svg>
                </div>
                <ul className={styles.planLegend}>
                  {pieSlices.map((slice) => (
                    <li key={slice.plan}>
                      <span><i style={{ backgroundColor: slice.color }} />{slice.plan}</span>
                      <strong>{formatCurrency(slice.amount, true)}<small>{slice.percentage.toFixed(1)}%</small></strong>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </section>

          <section className={styles.detailGrid}>
            <article className={`${styles.panel} ${styles.clientPanel}`}>
              <header className={styles.panelHeading}><h2><Users size={15} aria-hidden="true" /> Top Clients by Revenue</h2></header>
              <div className={styles.clientBars}>
                {graphTopClients.length ? graphTopClients.map((client) => (
                  <div className={styles.clientBarRow} key={client.client}>
                    <span title={client.client}>{client.client}</span>
                    <div className={styles.barTrack}><i style={{ width: `${(client.amount / maxGraphClientRevenue) * 100}%` }} /></div>
                    <strong>{formatCurrency(client.amount, true)}</strong>
                  </div>
                )) : <p className={styles.noData}>No client revenue in this period.</p>}
              </div>
              <div className={styles.barScale}>
                <span className={styles.barScaleTicks}>
                  <span>$0</span>
                  <span>{formatCurrency(maxGraphClientRevenue * .25, true)}</span>
                  <span>{formatCurrency(maxGraphClientRevenue * .5, true)}</span>
                  <span>{formatCurrency(maxGraphClientRevenue * .75, true)}</span>
                  <span>{formatCurrency(maxGraphClientRevenue, true)}</span>
                </span>
              </div>
            </article>

            <article className={`${styles.panel} ${styles.expensePanel}`}>
              <header className={styles.panelHeading}><h2><Wallet size={15} aria-hidden="true" /> Expense Breakdown by Category</h2></header>
              <div className={styles.expenseTableWrap}>
                <table className={styles.expenseTable}>
                  <thead><tr><th>Category</th><th>Amount</th><th>Percentage</th></tr></thead>
                  <tbody>
                    {graphExpenseBreakdown.map((item, index) => (
                      <tr key={item.category}>
                        <td><span className={`${styles.categorySymbol} ${styles[`symbol${index % 5}`]}`}><Wallet size={10} aria-hidden="true" /></span>{item.category}</td>
                        <td>{formatCurrency(item.amount, true)}</td>
                        <td>{graphTotalExpenses ? ((item.amount / graphTotalExpenses) * 100).toFixed(1) : "0.0"}%</td>
                      </tr>
                    ))}
                    {!graphExpenseBreakdown.length && <tr><td colSpan={3} className={styles.noData}>No expenses in this period.</td></tr>}
                  </tbody>
                </table>
              </div>
            </article>
          </section>

          {demoMode && <p className={styles.demoNote}>Showing sample analytics. Add transactions to see your business data here.</p>}
          {!demoMode && graphSampleMode && <p className={styles.demoNote}>Showing sample graph data for categories with no transactions in this period.</p>}
          <footer className="dashboard-footer">© {today.getFullYear()} Zakhira Business Management System</footer>
        </div>
      </section>
    </main>
  );
}
