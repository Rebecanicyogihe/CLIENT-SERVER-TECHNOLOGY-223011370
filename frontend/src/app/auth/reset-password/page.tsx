"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage("");
    if (password.length < 6) { setError("Password must contain at least 6 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Password updated successfully.");
      await supabase.auth.signOut();
      setTimeout(() => router.replace("/login"), 800);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update password.");
    } finally { setLoading(false); }
  }

  return <main className="auth-page"><section className="auth-brand"><div className="auth-brand-logo"><span>SA</span></div><p className="eyebrow">Account security</p><h1>Reset your<br />password.</h1><p className="auth-brand-copy">Choose a strong password to secure your employee or HR workspace.</p></section><section className="auth-form-panel"><div className="login-shell"><p className="auth-kicker">Password recovery</p><h1>Create a new password</h1><p className="auth-subtitle">Enter and confirm your new password.</p>{error && <div className="auth-alert error"><b>Could not continue</b><span>{error}</span></div>}{message && <div className="auth-alert success"><b>Password updated</b><span>{message}</span></div>}<form onSubmit={submit}><label className="auth-field">New password<input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} /></label><label className="auth-field">Confirm password<input type="password" required minLength={6} value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label><button className="auth-submit" type="submit" disabled={loading}>{loading ? "Updating…" : "Update password"}</button></form></div></section></main>;
}
