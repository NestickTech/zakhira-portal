"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState, type CSSProperties, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Phone,
  Save,
  UserRound,
  X,
} from "lucide-react";
import Sidebar from "../_components/Sidebar";
import DashboardProfileMenu from "../_components/DashboardProfileMenu";
import DashboardSearch from "../_components/DashboardSearch";
import {
  DEFAULT_ADMIN_PROFILE,
  readAdminProfile,
  saveAdminPassword,
  saveAdminProfile,
  verifyAdminPassword,
  type AdminProfile,
} from "../../auth/profile";
import { SESSION_STORAGE_KEY } from "../../auth/session";
import { THEME } from "../../theme/theme";
import styles from "./profile.module.css";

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

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "A";
}

export default function ProfilePage() {
  const router = useRouter();
  const fullNameInput = useRef<HTMLInputElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<AdminProfile>(DEFAULT_ADMIN_PROFILE);
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisibility, setPasswordVisibility] = useState({ current: false, next: false, confirm: false });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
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
      setProfile(readAdminProfile());
    } catch {
      setFeedback({ tone: "error", text: "Saved profile information could not be read. Saving a valid profile will replace it." });
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (isEditing) fullNameInput.current?.focus();
  }, [isEditing]);

  function signOut() {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } finally {
      router.replace("/auth/login");
    }
  }

  function toggleProfileEditing() {
    if (!isEditing) {
      setIsEditing(true);
      return;
    }

    try {
      setProfile(readAdminProfile());
    } catch {
      setProfile(DEFAULT_ADMIN_PROFILE);
    }
    setIsEditing(false);
    setFeedback(null);
  }

  function updateProfileField(field: "fullName" | "email" | "phone", value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFeedback({ tone: "error", text: "Choose a JPG, PNG, or WebP image." });
      event.target.value = "";
      return;
    }
    if (file.size > 400_000) {
      setFeedback({ tone: "error", text: "Profile images must be smaller than 400 KB." });
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const avatarDataUrl = reader.result;
      if (typeof avatarDataUrl === "string") {
        setProfile((current) => ({ ...current, avatarDataUrl }));
        setFeedback({ tone: "info", text: "Photo selected. Save your profile to keep this change." });
      } else {
        setFeedback({ tone: "error", text: "The selected photo could not be read." });
      }
    };
    reader.onerror = () => setFeedback({ tone: "error", text: "The selected photo could not be read." });
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      fullName: profile.fullName.trim(),
      email: profile.email.trim().toLowerCase(),
      phone: profile.phone.trim(),
    };
    if (!nextProfile.fullName) {
      setFeedback({ tone: "error", text: "Enter your full name." });
      fullNameInput.current?.focus();
      return;
    }
    if (!nextProfile.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextProfile.email)) {
      setFeedback({ tone: "error", text: "Enter a valid email address." });
      return;
    }

    try {
      saveAdminProfile(nextProfile);
      setProfile(nextProfile);
      setIsEditing(false);
      setFeedback({ tone: "success", text: "Profile information saved." });
    } catch {
      setFeedback({ tone: "error", text: "Profile could not be saved to this browser. Check local storage and try again." });
    }
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setFeedback({ tone: "error", text: "Complete all password fields." });
      return;
    }
    if (newPassword.length < 8) {
      setFeedback({ tone: "error", text: "Use at least 8 characters for the new password." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ tone: "error", text: "The new password and confirmation do not match." });
      return;
    }
    if (currentPassword === newPassword) {
      setFeedback({ tone: "error", text: "Choose a new password different from your current one." });
      return;
    }

    setBusy(true);
    try {
      if (!await verifyAdminPassword(currentPassword)) {
        setFeedback({ tone: "error", text: "Current password is incorrect." });
        return;
      }
      await saveAdminPassword(newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({ tone: "success", text: "Password updated. Use the new password next time you sign in." });
    } catch {
      setFeedback({ tone: "error", text: "Password could not be updated securely. Enable browser storage and secure crypto, then try again." });
    } finally {
      setBusy(false);
    }
  }

  if (!authorized || !loaded) {
    return (
      <main className="dashboard-loading" style={{ background: THEME.gradients.page, color: THEME.colors.deepForest, fontFamily: THEME.typography.fontFamily }}>
        Loading profile...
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
          <div className={`dashboard-title-row ${styles.titleRow}`}>
            <div>
              <h1>Profile</h1>
              <p>Manage your personal information and security.</p>
            </div>
          </div>

          {feedback && <p className={`${styles.feedback} ${styles[feedback.tone]}`} role={feedback.tone === "error" ? "alert" : "status"}>{feedback.text}</p>}

          <section className={styles.profileHero} aria-label="Admin profile">
            <div className={styles.avatarWrap}>
              {profile.avatarDataUrl
                ? <Image className={styles.heroAvatar} src={profile.avatarDataUrl} alt={`${profile.fullName} profile`} width={88} height={88} unoptimized />
                : <span className={styles.heroAvatar}>{getInitials(profile.fullName)}</span>}
              <button
                className={styles.avatarEdit}
                type="button"
                aria-label="Choose profile photo"
                title="Choose profile photo"
                onClick={() => avatarInput.current?.click()}
                disabled={!isEditing}
              >
                <Camera size={15} />
              </button>
              <input ref={avatarInput} className={styles.hiddenFile} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} disabled={!isEditing} />
            </div>
            <div className={styles.heroInfo}>
              <h2>{profile.fullName}</h2>
              <span className={styles.roleBadge}><Check size={12} /> CEO / Admin</span>
              <p><Mail size={14} />{profile.email}</p>
            </div>
            <button className={styles.editProfileButton} type="button" onClick={toggleProfileEditing}>
              {isEditing ? <X size={14} /> : <Pencil size={14} />}
              {isEditing ? "Cancel" : "Edit Profile"}
            </button>
          </section>

          <div className={styles.panelGrid}>
            <section className={`clients-card ${styles.panel}`} aria-labelledby="personal-title">
              <div className={styles.panelHeading}>
                <h2 id="personal-title"><UserRound size={17} /> Personal Information</h2>
                <p>Update your name and contact details.</p>
              </div>
              <form className={styles.profileForm} onSubmit={handleSaveProfile}>
                <label>
                  Full Name
                  <span className={styles.inputWrap}>
                    <UserRound size={15} />
                    <input ref={fullNameInput} value={profile.fullName} onChange={(event) => updateProfileField("fullName", event.target.value)} autoComplete="name" required disabled={!isEditing} />
                  </span>
                </label>
                <label>
                  Email
                  <span className={styles.inputWrap}>
                    <Mail size={15} />
                    <input type="email" value={profile.email} onChange={(event) => updateProfileField("email", event.target.value)} autoComplete="email" required disabled={!isEditing} />
                  </span>
                </label>
                <label>
                  Phone
                  <span className={styles.inputWrap}>
                    <Phone size={15} />
                    <input type="tel" value={profile.phone} onChange={(event) => updateProfileField("phone", event.target.value)} autoComplete="tel" disabled={!isEditing} />
                  </span>
                </label>
                {isEditing && <button className={styles.submitButton} type="submit"><Save size={14} /> Save Changes</button>}
              </form>
            </section>

            <section className={`clients-card ${styles.panel}`} aria-labelledby="password-title">
              <div className={styles.panelHeading}>
                <h2 id="password-title"><LockKeyhole size={17} /> Change Password</h2>
                <p>Choose a strong password to protect your account.</p>
              </div>
              <form className={styles.profileForm} onSubmit={handlePasswordChange}>
                {([
                  ["current", "Current Password", currentPassword, setCurrentPassword, "Enter current password"],
                  ["next", "New Password", newPassword, setNewPassword, "Enter new password"],
                  ["confirm", "Confirm New Password", confirmPassword, setConfirmPassword, "Confirm new password"],
                ] as const).map(([field, label, value, setValue, placeholder]) => (
                  <label key={field}>
                    {label}
                    <span className={styles.inputWrap}>
                      <KeyRound size={15} />
                      <input
                        type={passwordVisibility[field] ? "text" : "password"}
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder={placeholder}
                        autoComplete={field === "current" ? "current-password" : "new-password"}
                        required
                      />
                      <button
                        className={styles.showPassword}
                        type="button"
                        aria-label={passwordVisibility[field] ? "Hide password" : "Show password"}
                        onClick={() => setPasswordVisibility((current) => ({ ...current, [field]: !current[field] }))}
                      >
                        {passwordVisibility[field] ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </span>
                  </label>
                ))}
                <button className={styles.submitButton} type="submit" disabled={busy}>
                  <LockKeyhole size={14} /> {busy ? "Updating..." : "Update Password"}
                </button>
              </form>
            </section>
          </div>

        </div>
      </section>
    </main>
  );
}
