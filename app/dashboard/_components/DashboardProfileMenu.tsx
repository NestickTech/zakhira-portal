"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import {
  DEFAULT_ADMIN_PROFILE,
  PROFILE_UPDATED_EVENT,
  readAdminProfile,
  type AdminProfile,
} from "../../auth/profile";
import { Icon } from "./Sidebar";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "A";
}

export default function DashboardProfileMenu() {
  const [profile, setProfile] = useState<AdminProfile>(DEFAULT_ADMIN_PROFILE);
  const [open, setOpen] = useState(false);
  const [loadError, setLoadError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function refreshProfile() {
      try {
        setProfile(readAdminProfile());
        setLoadError("");
      } catch {
        setLoadError("Profile information could not be loaded.");
      }
    }

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    refreshProfile();
    window.addEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <div className="dashboard-profile-wrap" ref={menuRef}>
      <button
        className="dashboard-profile"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        title="Open profile menu"
        onClick={() => setOpen((value) => !value)}
      >
        {profile.avatarDataUrl
          ? <Image className="profile-avatar profile-avatar-image" src={profile.avatarDataUrl} alt="" width={36} height={36} unoptimized />
          : <span className="profile-avatar">{initials(profile.fullName)}</span>}
        <span className="dashboard-profile-copy">
            <strong>Profile</strong>
            <small>{profile.fullName}</small>
        </span>
        <ChevronDown className={`dashboard-profile-chevron${open ? " is-open" : ""}`} size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="dashboard-profile-dropdown" role="menu" aria-label="Account menu">
          <div className="dashboard-profile-details">
            <strong>{profile.fullName}</strong>
            <span>{profile.email}</span>
            {profile.phone && <span>{profile.phone}</span>}
            <small>CEO / Admin</small>
          </div>
          {loadError && <p className="dashboard-profile-error" role="alert">{loadError}</p>}
          <Link className="dashboard-profile-link" href="/dashboard/profile" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="user" size={15} />
            <span>My Profile</span>
            <Icon name="arrow" size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
