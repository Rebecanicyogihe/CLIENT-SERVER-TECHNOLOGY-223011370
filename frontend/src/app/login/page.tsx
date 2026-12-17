"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import BrandLogo from "../../components/BrandLogo";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [name, setName] = useState("");
  const [role] = useState<"employee">("employee");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "signup") {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim(), role } },
        });
        if (signupError) throw signupError;

        await supabase.auth.signOut();
        setName("");
        setPassword("");
        setMode("login");
        setMessage(
          data.session
            ? "Account created successfully. Sign in with your new credentials."
            : "Account created. Confirm your email if required, then sign in."
        );
        return;
      }

      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/reset-password`,
          }
        );
        if (resetError) throw resetError;
        setMessage("Password reset instructions have been sent to your email.");
        setMode("login");
        return;
      }

      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (loginError) throw loginError;
      router.replace("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to complete authentication."
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode(nextMode: "login" | "signup" | "forgot") {
    setMode(nextMode);
    setError(null);
    setMessage(null);
    setPassword("");
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="auth-brand-bg" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1600&q=80"
            alt=""
          />
          <div className="auth-brand-overlay" />
        </div>
        <div className="auth-brand-logo">
          <BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" />
        </div>
        <p className="eyebrow">Staff workplace</p>
        <h1>
          Attendance,<br />timesheets and team.
        </h1>
        <p className="auth-brand-copy">
          Everything your team needs to track shifts and submit work, in one secure
          workspace.
        </p>
        <div className="auth-proof">
          <span>✓</span> Secure Supabase authentication
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="login-shell reveal-up">
          <div className="auth-mobile-logo">
            <BrandLogo tone="dark" showWordmark subtitle="Attendance & timesheets" />
          </div>
          <p className="auth-kicker">
            {mode === "login" ? "Welcome back" : "Join the workspace"}
          </p>
          <h1>
            {mode === "login"
              ? "Sign in to your account"
              : mode === "signup"
              ? "Create your account"
              : "Reset your password"}
          </h1>
          <p className="auth-subtitle">
            {mode === "login"
              ? "Enter your credentials to open your dashboard."
              : mode === "signup"
              ? "Set up your employee staff profile."
              : "Enter your email and we will send secure reset instructions."}
          </p>

          {error && (
            <div className="auth-alert error">
              <b>Could not continue</b>
              <span>{error}</span>
            </div>
          )}
          {message && (
            <div className="auth-alert success">
              <b>Account ready</b>
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={onSubmit}>
            {mode === "signup" && (
              <>
                <label className="auth-field">
                  Full name
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Alex Morgan"
                  />
                </label>
              </>
            )}

            <label className="auth-field">
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
              />
            </label>
            {mode !== "forgot" && (
              <label className="auth-field">
                Password
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                />
              </label>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait…"
                : mode === "login"
                ? "Sign in"
                : mode === "signup"
                ? "Create account"
                : "Send reset link"}
            </button>
          </form>

          <p className="auth-switch">
            {mode === "login"
              ? "New to the workspace?"
              : "Already have an account?"}
            {mode !== "forgot" ? (
              <button type="button" onClick={() => switchMode(mode === "login" ? "signup" : "login")}> 
                {mode === "login" ? "Create account" : "Sign in"}
              </button>
            ) : (
              <button type="button" onClick={() => switchMode("login")}>Return to sign in</button>
            )}
          </p>

          {mode === "login" && (
            <p className="forgot-link">
              <button type="button" onClick={() => switchMode("forgot")}>
                Forgot password?
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}