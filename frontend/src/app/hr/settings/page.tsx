"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRSettingsPage() {
  const [token, setToken] = useState("");
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try {
        const response = await fetch(`${API_BASE}/settings/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (!response.ok) throw new Error("Unable to load settings.");
        setSettings(await response.json());
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load settings."); }
      finally { setLoading(false); }
    });
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    const response = await fetch(`${API_BASE}/settings/`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(settings) });
    if (!response.ok) { setError("Only HR may update system settings."); return; }
    setSettings(await response.json()); setMessage("System settings saved successfully.");
  }

  function change(field: string, value: any) { setSettings((current: any) => ({ ...current, [field]: value })); }

  return <main className="module-shell"><aside className="module-nav"><Link href="/hr/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/hr/dashboard">Dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link href="/hr/timesheets">Timesheets</Link><Link href="/hr/attendance">Attendance</Link><Link href="/hr/reports">Reports</Link><Link className="active" href="/hr/settings">Settings</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Administration</p><h1>System settings</h1></div><Link href="/hr/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}{message && <div className="alert success"><b>Saved</b><span>{message}</span></div>}<section className="panel settings-panel">{loading ? <div className="empty-state"><span className="spinner" /></div> : settings && <form className="module-form settings-form" onSubmit={save}><div className="settings-section"><h2>Organization</h2><label>Organization name<input value={settings.organization_name || ""} onChange={(event) => change("organization_name", event.target.value)} /></label><div className="form-row"><label>Organization email<input type="email" value={settings.organization_email || ""} onChange={(event) => change("organization_email", event.target.value)} /></label><label>Organization phone<input value={settings.organization_phone || ""} onChange={(event) => change("organization_phone", event.target.value)} /></label></div></div><div className="settings-section"><h2>Attendance rules</h2><div className="form-row"><label>Standard work hours<input type="number" step="0.25" value={settings.standard_work_hours || 8} onChange={(event) => change("standard_work_hours", event.target.value)} /></label><label>Overtime threshold<input type="number" step="0.25" value={settings.overtime_threshold || 8} onChange={(event) => change("overtime_threshold", event.target.value)} /></label></div><div className="form-row"><label>Attendance start<input type="time" value={settings.attendance_start_time || ""} onChange={(event) => change("attendance_start_time", event.target.value)} /></label><label>Attendance end<input type="time" value={settings.attendance_end_time || ""} onChange={(event) => change("attendance_end_time", event.target.value)} /></label></div><label className="toggle-label"><input type="checkbox" checked={settings.notifications_enabled} onChange={(event) => change("notifications_enabled", event.target.checked)} />Enable notifications</label></div><button className="primary-button" type="submit">Save settings</button></form>}</section></section></main>;
}
