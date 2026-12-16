"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function EmployeeProfilePage() {
  const [token, setToken] = useState("");
  const [profile, setProfile] = useState<any>(null);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try {
        const response = await fetch(`${API_BASE}/employees/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (!response.ok) throw new Error("Unable to load profile.");
        const payload = await response.json();
        const list = Array.isArray(payload) ? payload : payload.results || [];
        const me = list.find((item: any) => item.email?.toLowerCase() === data.session.user.email?.toLowerCase()) || list[0];
        setProfile(me); setPhone(me?.phone || "");
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load profile."); }
      finally { setLoading(false); }
    });
  }, []);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    try {
      const response = await fetch(`${API_BASE}/employees/${profile.id}/`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
      if (!response.ok) throw new Error("Only permitted profile information can be updated.");
      setProfile(await response.json()); setMessage("Profile updated successfully.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to update profile."); }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    if (password.length < 6) { setError("Password must contain at least 6 characters."); return; }
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) { setError(updateError.message); return; }
    setPassword(""); setMessage("Password changed successfully.");
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/dashboard">Dashboard</Link><Link href="/employee/attendance">Attendance</Link><Link href="/employee/timesheets">Timesheets</Link><Link href="/employee/leaves">Leave requests</Link><Link className="active" href="/employee/profile">My profile</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Account information</p><h1>My profile</h1></div><Link href="/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}{message && <div className="alert success"><b>Success</b><span>{message}</span></div>}<div className="module-grid">{loading ? <section className="panel"><div className="empty-state"><span className="spinner" /></div></section> : profile && <><section className="panel"><div className="panel-heading"><div><p>Staff details</p><h2>{profile.full_name || profile.name}</h2></div><span className="avatar">{(profile.full_name || "S")[0]}</span></div><div className="profile-details"><div><small>Employee ID</small><b>{profile.employee_id || `EMP-${String(profile.id).padStart(4,"0")}`}</b></div><div><small>Email</small><b>{profile.email}</b></div><div><small>Department</small><b>{profile.department}</b></div><div><small>Position</small><b>{profile.position}</b></div></div><form className="module-form" onSubmit={saveProfile}><label>Phone number<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone number" /></label><button className="primary-button" type="submit">Save profile</button></form></section><section className="panel"><div className="panel-heading"><div><p>Security</p><h2>Change password</h2></div></div><form className="module-form" onSubmit={changePassword}><label>New password<input type="password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" /></label><button className="primary-button" type="submit">Update password</button></form></section></>}</div></section></main>;
}
