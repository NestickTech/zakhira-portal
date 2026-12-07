"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { SESSION_STORAGE_KEY } from "../../auth/session";

export type IconName =
  | "grid"
  | "users"
  | "receipt"
  | "transfer"
  | "categories"
  | "chart"
  | "wallet"
  | "crown"
  | "key"
  | "user"
  | "settings"
  | "help"
  | "search"
  | "bell"
  | "calendar"
  | "arrow"
  | "trend"
  | "clock"
  | "menu"
  | "logout"
  | "plus"
  | "eye"
  | "edit"
  | "trash"
  | "copy"
  | "close"
  | "chevronLeft"
  | "chevronRight"
  | "download"
  | "mail"
  | "more"
  | "check";

const iconContent: Record<IconName, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  receipt: <><path d="M4 3h16v18l-3-2-3 2-3-2-3 2-4-2V3Z" /><path d="M8 8h8M8 12h8M8 16h4" /></>,
  transfer: <><path d="M7 7h14M17 3l4 4-4 4M17 17H3m4-4-4 4 4 4" /></>,
  categories: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></>,
  chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M7 5V3h10v2M16 14h2" /></>,
  crown: <><path d="m3 8 5 4 4-7 4 7 5-4-2 12H5L3 8Z" /></>,
  key: <><circle cx="8" cy="15" r="5" /><path d="m11.5 11.5 9-9M16 7l2 2M19 4l2 2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.2 1.3-2 1.5-2 3.4M12 17.5h.01" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  trend: <><path d="m3 17 6-6 4 4 8-9" /><path d="M15 6h6v6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  chevronLeft: <><path d="m15 18-6-6 6-6" /></>,
  chevronRight: <><path d="m9 18 6-6-6-6" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 17v4h14v-4" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  check: <><path d="m5 12 4 4L19 6" /></>,
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconContent[name]}
    </svg>
  );
}

const navItems: { label: string; icon: IconName; href: string }[] = [
  { label: "Dashboard", icon: "grid", href: "/dashboard" },
  { label: "Clients", icon: "users", href: "/dashboard/clients" },
  { label: "Partners", icon: "users", href: "/dashboard/partners" },
  { label: "Invoices", icon: "receipt", href: "/dashboard/invoices" },
  { label: "Transactions", icon: "transfer", href: "/dashboard/transactions" },
  { label: "Categories", icon: "categories", href: "/dashboard/categories" },
  { label: "Reports", icon: "chart", href: "/dashboard/reports" },
  { label: "Budgets", icon: "wallet", href: "/dashboard/budgets" },
  { label: "Subscription Plans", icon: "crown", href: "/dashboard/subscription-plans" },
  { label: "License Keys", icon: "key", href: "/dashboard/license-keys" },
];

const navGroups: { label: string; icon: IconName; items: typeof navItems }[] = [
  { label: "Overview", icon: "grid", items: navItems.filter((item) => item.label === "Dashboard") },
  { label: "Relationships", icon: "users", items: navItems.filter((item) => ["Clients", "Partners"].includes(item.label)) },
  { label: "Finance", icon: "wallet", items: navItems.filter((item) => ["Invoices", "Transactions", "Categories", "Budgets"].includes(item.label)) },
  { label: "Services", icon: "crown", items: navItems.filter((item) => ["Subscription Plans", "License Keys"].includes(item.label)) },
  { label: "Insights", icon: "chart", items: navItems.filter((item) => item.label === "Reports") },
];

export const dashboardSearchItems = [
  ...navItems,
  { label: "Profile", icon: "user" as const, href: "/dashboard/profile" },
];

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const activeGroup = navGroups.find((group) => group.items.some((item) => item.href === pathname));
  const [groupState, setGroupState] = useState<{ pathname: string; expanded: string | null }>({
    pathname: "",
    expanded: null,
  });
  const expandedGroup = groupState.pathname === pathname
    ? groupState.expanded
    : activeGroup?.label ?? null;

  function signOut() {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } finally {
      onClose();
      router.replace("/auth/login");
    }
  }

  return (
    <aside className={`dashboard-sidebar${open ? " is-open" : ""}`}>
      <a className="dashboard-brand" href="/dashboard" onClick={onClose}>
        <span className="dashboard-brand-mark">Z</span>
        <span className="dashboard-brand-copy">
          <strong>Zakhira</strong>
          <small>Manage · Grow · Thrive</small>
        </span>
      </a>

      <nav className="dashboard-nav" aria-label="Main navigation">
        {navGroups.map((group) => {
          const expanded = expandedGroup === group.label;
          const groupActive = group.items.some((item) => item.href === pathname);
          const childrenId = `sidebar-group-${group.label.toLowerCase()}`;
          return (
            <section className="dashboard-nav-group" key={group.label}>
              <button
                className={`dashboard-nav-item dashboard-nav-group-trigger${groupActive ? " is-active" : ""}`}
                type="button"
                aria-expanded={expanded}
                aria-controls={childrenId}
                onClick={() => setGroupState({
                  pathname,
                  expanded: expanded ? null : group.label,
                })}
              >
                <Icon name={group.icon} size={17} />
                <span>{group.label}</span>
                <Icon name="chevronRight" size={14} />
              </button>
              <div
                className={`dashboard-nav-children${expanded ? " is-open" : ""}`}
                id={childrenId}
                aria-hidden={!expanded}
                inert={!expanded}
              >
                <div className="dashboard-nav-children-inner">
                  {group.items.map((item) => (
                    <Link
                      className={`dashboard-nav-item dashboard-nav-child${pathname === item.href ? " active" : ""}`}
                      key={item.label}
                      href={item.href}
                      aria-current={pathname === item.href ? "page" : undefined}
                      onClick={onClose}
                    >
                      <Icon name={item.icon} size={16} />
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </nav>

      <div className="dashboard-nav-secondary">
        <Link
          className={`dashboard-nav-item${pathname === "/dashboard/profile" ? " active" : ""}`}
          href="/dashboard/profile"
          aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
          onClick={onClose}
        >
          <Icon name="user" size={17} /><span>Profile</span>
        </Link>
        <button className="dashboard-signout" type="button" onClick={signOut}>
          <Icon name="logout" size={17} /><span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
