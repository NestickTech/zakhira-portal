 "use client";
/* eslint-disable react-hooks/set-state-in-effect */
 import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { THEME } from "../../theme/theme";
 import { DEMO_CREDENTIALS, SESSION_STORAGE_KEY } from "../session";
 import {
   readAdminProfile,
   saveAdminProfile,
   verifyAdminCredentials,
 } from "../profile";

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {hidden ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a13.8 13.8 0 0 1-2.1 3.1M6.2 6.2C4.2 7.6 3 12 3 12s3.5 7 9 7a9.5 9.5 0 0 0 4-.9" />
        </>
      ) : (
        <>
          <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" />
          <circle cx="12" cy="12" r="2.5" />
        </>
      )}
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.8 3 8.3 7 10 4-1.7 7-5.2 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [email, setEmail] = useState<string>(DEMO_CREDENTIALS.email);
  const router = useRouter();

  useEffect(() => {
    try {
      setEmail(readAdminProfile().email);
    } catch {
      setError("Saved profile information could not be read.");
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const normalizedEmail = email.trim().toLowerCase();
    const password = String(formData.get("password") ?? "");

    try {
      if (!await verifyAdminCredentials(normalizedEmail, password)) {
        setError("Email or password is incorrect.");
        setIsSubmitting(false);
        return;
      }
      saveAdminProfile({ ...readAdminProfile(), email: normalizedEmail });
      window.localStorage.setItem(SESSION_STORAGE_KEY, "true");
      router.replace("/dashboard");
    } catch {
      setError("Sign-in verification failed. Enable browser storage and secure crypto, then try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <main
      className="login-page"
      style={{
        backgroundImage: `linear-gradient(90deg, ${THEME.colors.warmIvory}dd, ${THEME.colors.warmIvory}88), url("/login/back.png")`,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
        fontFamily: THEME.typography.fontFamily,
      }}
    >
      <section
        className="login-shell"
        style={{
          background: THEME.components.card.background,
          border: THEME.components.card.border,
          borderRadius: THEME.components.card.borderRadius,
          boxShadow: THEME.components.card.boxShadow,
        }}
      >
        <div
          className="login-form-side"
          style={{ background: THEME.components.card.background }}
        >
          <form className="login-form" autoComplete="off" onSubmit={handleSubmit}>
            <div className="form-icon">
              <span>Z</span>
            </div>
            <h2>Welcome Back</h2>
            <p className="subtitle">Sign in to access your CEO portal.</p>

            <label htmlFor="email">Email Address</label>
            <div
              className="input-wrap"
              style={{
                background: THEME.components.input.background,
                border: THEME.components.input.border,
                borderRadius: THEME.components.input.borderRadius,
                boxShadow: THEME.components.input.boxShadow,
              }}
            >
              <MailIcon />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div
              className="input-wrap"
              style={{
                background: THEME.components.input.background,
                border: THEME.components.input.border,
                borderRadius: THEME.components.input.borderRadius,
                boxShadow: THEME.components.input.boxShadow,
              }}
            >
              <LockIcon />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password..."
                required
              />
              <button
                className="eye-button"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
              >
                <EyeIcon hidden={showPassword} />
              </button>
            </div>

            {error && <p className="login-error" role="alert" style={{ color: THEME.colors.danger }}>{error}</p>}

            <div className="form-options">
              <label className="remember">
                <input type="checkbox" name="remember" />
                <span>Remember Me</span>
              </label>
              <a href="#">Forgot Password?</a>
            </div>

            <button
              className="login-button"
              type="submit"
              disabled={isSubmitting}
              style={{
                background: THEME.components.button.background,
                borderRadius: THEME.components.button.borderRadius,
                boxShadow: THEME.shadows.button,
              }}
            >
              {isSubmitting ? "Signing in..." : "Login"}
            </button>

            <p className="secure-note">
              <ShieldIcon />
              Your account is protected with secure authentication.
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}